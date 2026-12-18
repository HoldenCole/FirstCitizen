// Save compression. A save is the whole GameState as JSON: some 0.4 MB at the start and over 1 MB after seventy years
// (people, annals, log), and the browser gives a site only about five million characters of localStorage for every
// slot together. So the stored string is packed with an LZW dictionary coder in the manner of the well-known lz-string,
// written here from scratch, which shrinks a save several times over.
//
// The packed stream is a run of bit fields, packed most significant bit first into symbols of 15 bits (the UTF-16 form,
// for localStorage) or 6 bits (the base64 form, for the export code):
//   - codes, each `width` bits wide: 2 bits for the first, then the bit length of the next dictionary code the decoder
//     will assign (so the newest entry, which the decoder is still completing, can already be sent);
//   - code 0 or 1: a character not seen before follows in 8 or 16 bits, and becomes the next dictionary entry;
//   - code 2: the end; a 32-bit FNV-1a checksum of the text follows, then zero bits to fill the last symbol;
//   - code 3 and up: a dictionary entry. After every code but the first the decoder adds (previous phrase + first
//     character of this phrase) as the next entry: the classic LZW rule, including a code for that very entry.
// The UTF-16 form writes a 15-bit symbol v as the character 32 + v (U+0020..U+801F: no control characters and no
// surrogates, so the string survives localStorage as it is); the base64 form uses the standard alphabet, unpadded.
// Decoding checks everything (code range, end marker, checksum, padding) and returns null rather than wrong text.

const LITERAL_8 = 0;
const LITERAL_16 = 1;
const END = 2;
const FIRST_CODE = 3;

/** Decoding refuses to produce more text than this: a real save is a few million characters, so only a damaged or
 *  crafted code could ask for more, and it must not be allowed to exhaust memory. */
const MAX_TEXT = 1 << 26;

const UTF16_OFFSET = 32;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_CHAR = Uint16Array.from(B64, (ch) => ch.charCodeAt(0));
/** 6-bit value of each base64 character (-1: not one); the URL-safe '-' and '_' are read as '+' and '/'. */
const B64_VALUE = (() => {
  const t = new Int8Array(128).fill(-1);
  for (let i = 0; i < 64; i++) t[B64_CHAR[i]] = i;
  t[45] = 62;
  t[95] = 63;
  return t;
})();

const FNV_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

const bitLength = (n: number): number => 32 - Math.clz32(n);

/** Packs bit fields, most significant bit first, into symbols of `size` bits. */
class BitWriter {
  private buf: Uint16Array;
  private len = 0;
  private acc = 0;
  private bits = 0;
  private readonly size: number;

  constructor(size: number, capacity: number) {
    this.size = size;
    this.buf = new Uint16Array(Math.max(64, capacity));
  }

  /** Appends the low `width` bits of `value` (width at most 31). */
  write(value: number, width: number): void {
    const size = this.size;
    let acc = this.acc;
    let bits = this.bits;
    while (width > 0) {
      const take = width < size - bits ? width : size - bits;
      width -= take;
      acc = (acc << take) | ((value >>> width) & ((1 << take) - 1));
      bits += take;
      if (bits === size) {
        if (this.len === this.buf.length) {
          const bigger = new Uint16Array(this.buf.length * 2);
          bigger.set(this.buf);
          this.buf = bigger;
        }
        this.buf[this.len++] = acc;
        acc = 0;
        bits = 0;
      }
    }
    this.acc = acc;
    this.bits = bits;
  }

  /** Fills the last symbol with zero bits and returns every symbol written. */
  finish(): Uint16Array {
    if (this.bits > 0) this.write(0, this.size - this.bits);
    return this.buf.subarray(0, this.len);
  }
}

/** Reads bit fields back out of symbols of `size` bits. */
class BitReader {
  private pos = 0;
  private acc = 0;
  private bits = 0;
  private readonly syms: Uint16Array;
  private readonly size: number;

  constructor(syms: Uint16Array, size: number) {
    this.syms = syms;
    this.size = size;
  }

  /** The next `width` bits (width at most 31), or -1 if the data runs out first. */
  read(width: number): number {
    let v = 0;
    while (width > 0) {
      if (this.bits === 0) {
        if (this.pos >= this.syms.length) return -1;
        this.acc = this.syms[this.pos++];
        this.bits = this.size;
      }
      const take = width < this.bits ? width : this.bits;
      this.bits -= take;
      width -= take;
      v = (v << take) | ((this.acc >>> this.bits) & ((1 << take) - 1));
    }
    return v;
  }

  /** True once every symbol is used and the bits left in the last one are the zero padding. */
  atCleanEnd(): boolean {
    return this.pos === this.syms.length && (this.acc & ((1 << this.bits) - 1)) === 0;
  }
}

/** The text as a stream of `size`-bit symbols (see the format at the top of the file). */
function pack(text: string, size: number): Uint16Array {
  const n = text.length;
  const out = new BitWriter(size, Math.ceil((n * 2) / size) + 64); // a save packs to under two bits a character
  let sum = FNV_BASIS;
  if (n === 0) {
    out.write(END, 2);
  } else {
    // codes of the single characters met so far (0: not yet); longer phrases live in an open-addressing hash table
    // keyed by (code of the phrase, next character)
    const single = new Int32Array(65536);
    let cap = 1 << 12;
    while (cap < n >>> 2) cap <<= 1;
    let shift = 32 - bitLength(cap - 1);
    let mask = cap - 1;
    let keyCode = new Int32Array(cap); // 0: empty slot (real codes start at 3)
    let keyChar = new Uint16Array(cap);
    let value = new Int32Array(cap);
    let used = 0;

    let next = FIRST_CODE; // the next code assigned on this side
    let known = FIRST_CODE; // the next code the decoder will assign, as it stands when it reads the code being written
    let started = false;
    const emit = (code: number, fresh: boolean, ch: number): void => {
      const width = started ? bitLength(known) : 2;
      if (fresh) {
        if (ch < 256) {
          out.write(LITERAL_8, width);
          out.write(ch, 8);
        } else {
          out.write(LITERAL_16, width);
          out.write(ch, 16);
        }
        known++;
      } else {
        out.write(code, width);
      }
      if (started) known++; // after every code but the first the decoder adds an entry
      started = true;
    };

    let c = text.charCodeAt(0);
    sum = Math.imul(sum ^ c, FNV_PRIME);
    single[c] = next++;
    let w = single[c]; // the phrase being extended
    let wChar = c; // its character, while it is a single one
    let wFresh = true; // a character the decoder has not met yet: it goes out as a literal
    for (let i = 1; i < n; i++) {
      c = text.charCodeAt(i);
      sum = Math.imul(sum ^ c, FNV_PRIME);
      let h = Math.imul(Math.imul(w, FNV_PRIME) ^ c, 0x9e3779b1) >>> shift;
      let found = 0;
      for (;;) {
        const k = keyCode[h];
        if (k === 0) break;
        if (k === w && keyChar[h] === c) {
          found = value[h];
          break;
        }
        h = (h + 1) & mask;
      }
      if (found !== 0) {
        w = found; // (a fresh character has no longer phrases yet, so it is never extended)
        continue;
      }
      // c starts the next phrase. A character never met gets its code now: the decoder makes that entry when it reads
      // the literal, just before it adds (w + c), so both sides number the entries alike.
      let cCode = single[c];
      const cFresh = cCode === 0;
      if (cFresh) cCode = single[c] = next++;
      emit(w, wFresh, wChar);
      if (++used > cap >>> 1) {
        const oldCode = keyCode, oldChar = keyChar, oldValue = value;
        cap <<= 1;
        shift--;
        mask = cap - 1;
        keyCode = new Int32Array(cap);
        keyChar = new Uint16Array(cap);
        value = new Int32Array(cap);
        for (let j = 0; j < oldCode.length; j++) {
          const k = oldCode[j];
          if (k === 0) continue;
          let g = Math.imul(Math.imul(k, FNV_PRIME) ^ oldChar[j], 0x9e3779b1) >>> shift;
          while (keyCode[g] !== 0) g = (g + 1) & mask;
          keyCode[g] = k;
          keyChar[g] = oldChar[j];
          value[g] = oldValue[j];
        }
        h = Math.imul(Math.imul(w, FNV_PRIME) ^ c, 0x9e3779b1) >>> shift;
        while (keyCode[h] !== 0) h = (h + 1) & mask;
      }
      keyCode[h] = w;
      keyChar[h] = c;
      value[h] = next++;
      w = cCode;
      wChar = c;
      wFresh = cFresh;
    }
    emit(w, wFresh, wChar);
    out.write(END, bitLength(known));
  }
  sum >>>= 0;
  out.write(sum >>> 16, 16);
  out.write(sum & 0xffff, 16);
  return out.finish();
}

/** The text back out of a stream of `size`-bit symbols, or null if the stream is not one pack() wrote. */
function unpack(syms: Uint16Array, size: number): string | null {
  const input = new BitReader(syms, size);
  // the dictionary: entry k is entry prefix[k] (-1: none) followed by the character last[k]
  // first guesses (about one entry per code of 12 to 20 bits, under a character per bit), kept modest since a foreign
  // stream fails within a few codes; the tables double whenever they fall short
  let cap = 1 << 12;
  while (cap < (syms.length * size) / 12 && cap < 1 << 17) cap <<= 1;
  let prefix = new Int32Array(cap);
  let last = new Uint16Array(cap);
  let first = new Uint16Array(cap);
  let length = new Int32Array(cap);
  let next = FIRST_CODE;
  let out = new Uint16Array(Math.min(1 << 20, Math.max(1024, syms.length * size)));
  let outLen = 0;
  let w = -1; // the previous phrase
  for (;;) {
    let code = input.read(w < 0 ? 2 : bitLength(next));
    if (code === END) break;
    if (code < 0) return null; // the data stops before the end marker
    if (next + 2 > cap) {
      cap <<= 1;
      const grow32 = (a: Int32Array) => { const b = new Int32Array(cap); b.set(a); return b; };
      const grow16 = (a: Uint16Array) => { const b = new Uint16Array(cap); b.set(a); return b; };
      prefix = grow32(prefix);
      length = grow32(length);
      last = grow16(last);
      first = grow16(first);
    }
    if (code === LITERAL_8 || code === LITERAL_16) {
      const ch = input.read(code === LITERAL_8 ? 8 : 16);
      if (ch < 0) return null;
      prefix[next] = -1;
      last[next] = first[next] = ch;
      length[next] = 1;
      code = next++;
    } else if (w < 0 || code > next) {
      return null; // the first code must be a literal, and no code can run ahead of the dictionary
    }
    if (w >= 0) {
      // previous phrase + first character of this one (when the code is this very entry, that character is w's own)
      prefix[next] = w;
      last[next] = code === next ? first[w] : first[code];
      first[next] = first[w];
      length[next] = length[w] + 1;
      next++;
    }
    const len = length[code];
    if (outLen + len > out.length) {
      if (outLen + len > MAX_TEXT) return null;
      const bigger = new Uint16Array(Math.min(MAX_TEXT, Math.max(out.length * 2, outLen + len)));
      bigger.set(out.subarray(0, outLen));
      out = bigger;
    }
    for (let j = outLen + len - 1, k = code; j >= outLen; j--, k = prefix[k]) out[j] = last[k];
    outLen += len;
    w = code;
  }
  const hi = input.read(16);
  const lo = input.read(16);
  if (hi < 0 || lo < 0 || !input.atCleanEnd()) return null;
  let sum = FNV_BASIS;
  for (let i = 0; i < outLen; i++) sum = Math.imul(sum ^ out[i], FNV_PRIME);
  if (sum >>> 0 !== ((hi << 16) | lo) >>> 0) return null;
  return fromCodes(out, outLen);
}

/** A string from the first `n` UTF-16 code units of `codes`, built in chunks (fromCharCode takes only so many arguments). */
function fromCodes(codes: Uint16Array, n: number): string {
  const CHUNK = 8192;
  const parts: string[] = [];
  for (let i = 0; i < n; i += CHUNK) {
    parts.push(String.fromCharCode.apply(null, codes.subarray(i, Math.min(n, i + CHUNK)) as unknown as number[]));
  }
  return parts.join('');
}

/** The text packed into a string of UTF-16 code units from U+0020 to U+801F (15 bits each): fit for localStorage. */
export function compressToUTF16(text: string): string {
  const syms = pack(text, 15);
  for (let i = 0; i < syms.length; i++) syms[i] += UTF16_OFFSET;
  return fromCodes(syms, syms.length);
}

/** The text compressToUTF16 packed, or null if `packed` is not something it wrote (damaged, cut short, foreign). */
export function decompressFromUTF16(packed: string): string | null {
  const syms = new Uint16Array(packed.length);
  for (let i = 0; i < packed.length; i++) {
    const v = packed.charCodeAt(i) - UTF16_OFFSET;
    if (v < 0 || v > 0x7fff) return null;
    syms[i] = v;
  }
  return unpack(syms, 15);
}

/** The text packed into the standard base64 alphabet (A-Z a-z 0-9 + /; no '=' padding, which the stream does not need):
 *  safe to copy, paste and mail as a code. */
export function compressToBase64(text: string): string {
  const syms = pack(text, 6);
  for (let i = 0; i < syms.length; i++) syms[i] = B64_CHAR[syms[i]];
  return fromCodes(syms, syms.length);
}

/** The text compressToBase64 packed, or null if `code` is not one it wrote. Whitespace (a code broken over lines) and
 *  trailing '=' are ignored, and the URL-safe alphabet ('-' and '_') is read as well. */
export function decompressFromBase64(code: string): string | null {
  const s = code.replace(/\s+/g, '').replace(/=+$/, '');
  const syms = new Uint16Array(s.length);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const v = c < 128 ? B64_VALUE[c] : -1;
    if (v < 0) return null;
    syms[i] = v;
  }
  return unpack(syms, 6);
}

/** Leads every compressed save in storage; the number after "FC" is the format version. */
export const SAVE_MARKER = '\u0001FC1';

/** The string to store for a save's JSON: the marker, then the JSON compressed (several times shorter). */
export function encodeSave(json: string): string {
  return SAVE_MARKER + compressToUTF16(json);
}

/** The JSON of a stored save: a compressed one (encodeSave), or a plain-JSON one written before compression.
 *  Throws an Error that says what is wrong with anything else. */
export function decodeSave(stored: string): string {
  if (stored.startsWith(SAVE_MARKER)) {
    const json = decompressFromUTF16(stored.slice(SAVE_MARKER.length));
    if (json === null) throw new Error('This First Citizen save is damaged: its compressed data cannot be read.');
    return json;
  }
  if (stored.startsWith(SAVE_MARKER.slice(0, 3))) throw new Error('This save was written by a newer version of First Citizen.');
  if (stored.startsWith('{')) return stored;
  throw new Error('Not a First Citizen save.');
}

/** The JSON inside an export code: a compressed one (compressToBase64), or one from before compression (base64 of the
 *  JSON's UTF-8 bytes, as btoa(unescape(encodeURIComponent(json))) made it). Throws on anything else. */
export function decodeExport(code: string): string {
  const json = decompressFromBase64(code);
  if (json !== null) return json;
  const legacy = legacyExport(code);
  if (legacy !== null) return legacy;
  throw new Error('Not a First Citizen save code.');
}

/** The JSON of an export code from before compression, or null if `code` is not one. */
function legacyExport(code: string): string | null {
  const s = code.replace(/\s+/g, '').replace(/={1,2}$/, '');
  if (s.length % 4 === 1) return null;
  const bytes = new Uint16Array((s.length * 3) >>> 2);
  let n = 0;
  let acc = 0;
  let bits = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const v = c < 128 ? B64_VALUE[c] : -1;
    if (v < 0) return null;
    acc = ((acc << 6) | v) & 0xffffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[n++] = (acc >>> bits) & 0xff;
    }
  }
  try {
    // the bytes are UTF-8: percent-encode them and let decodeURIComponent read them (it throws on a malformed sequence)
    const json = decodeURIComponent(escape(fromCodes(bytes, n)));
    return json.startsWith('{') ? json : null;
  } catch {
    return null;
  }
}
