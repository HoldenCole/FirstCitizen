// the trailer's score, for the game's own lyre, horn and drum; every section starts on its cut. 120 to the minute.
window.score = (r, T) => { const V = SND.VOICES, d = V.to(r), hz = (m) => 440 * 2 ** ((m - 69) / 12), L = (t, m, v, b = 0.5, p = 0) => V.lyre(r, d, t, m, { vel: v, bright: b, pan: p }), H = (t, m, len, v, b = 0.5, p = 0) => V.horn(r, d, t, hz(m), len, { vel: v, swell: 0.08, bright: b, pan: p }), D = (t, p, v, dec = 0.4, s = 0.4, pan = 0) => V.drum(r, d, t, { pitch: p, vel: v, decay: dec, slap: s, pan });
  const C = { d: [50, 57, 62, 65, 69, 74], c: [48, 55, 60, 64, 67, 72], g: [43, 55, 59, 62, 67, 71], f: [41, 53, 60, 65, 69, 72], a: [45, 52, 57, 60, 64, 69] };
  const bars = (a, b, seq, fn) => { for (let i = 0, t = a; t < b - 0.15; i++, t += 2) fn(t, C[seq[i % seq.length]], i, Math.min(2, b - t)); };
  const arp = (t, c, n, v, up, end) => { const o = up; for (let i = 0; i < n; i++) { const at = t + (2 * i) / n; if (at < end - 0.05) L(at, c[o[i % o.length]], v * (i % 4 ? 0.78 : 1), 0.55, i % 2 ? 0.22 : -0.22); } };
  const pound = (t, n, v, end) => { const w = [1, 0, 0.45, 0.35, 0.8, 0, 0.55, 0.5]; for (let i = 0; i < n; i++) { const at = t + (2 * i) / n, k = w[i % 8]; if (k && at < end - 0.05) D(at, k > 0.7 ? 58 : 96, v * k, k > 0.7 ? 0.5 : 0.22, 0.4, k > 0.7 ? 0 : 0.2); } };
  const tune = (t, x, ns, v, b, end) => { for (const [m, at, len] of ns) if (t + at < end - 0.2) { H(t + at, m + x, Math.min(len, end - t - at), v, b, -0.15); } };
  const HERO = [[62, 0, 0.9], [69, 1, 0.9], [67, 2, 0.45], [69, 2.5, 0.45], [72, 3, 0.95], [74, 4, 1.4], [72, 5.5, 0.45], [69, 6, 1.7]], CALM = [[74, 0, 0], [72, 0.75, 0], [69, 1, 0], [67, 2, 0], [69, 2.75, 0], [65, 3, 0], [64, 4, 0], [67, 5, 0], [69, 6, 0]];
  // the battle
  bars(0, T.card1, ['d', 'd', 'c', 'd', 'd'], (t, c, i, n) => { pound(t, 8, 0.42, T.card1); H(t, c[0], n * 0.95, 0.1, 0.35); arp(t, c, 8, 0.16, [0, 2, 1, 2, 3, 2, 1, 2], T.card1); }); tune(0.2, -12, HERO, 0.13, 0.6, T.card1); D(T.card1, 50, 0.6, 1.1, 0.3);
  // a life
  bars(T.card1, T.card2, ['d', 'f', 'c', 'g', 'd', 'f', 'c', 'a'], (t, c, i) => { arp(t, c, 8, 0.32, [0, 1, 2, 3, 4, 3, 2, 1], T.card2); L(t, c[0] - 0, 0.3, 0.3); if (t >= T.triumph - 1.5) { H(t, c[0], 1.9, 0.12, 0.4); pound(t, 4, 0.3, T.card2); } });
  for (const [m, at] of CALM) L(T.overview + at, m, 0.42, 0.6, 0.1); for (const [m, at] of CALM.slice(0, 5)) L(T.city + 1 + at, m + 2 * 0, 0.4, 0.6, 0.1);
  // the forum
  bars(T.card2, T.card3, ['d', 'c', 'g', 'd', 'd', 'f', 'c', 'a', 'd'], (t, c, i) => { const k = 0.6 + i * 0.05; arp(t, c, 8, 0.3 * k + 0.06, [0, 2, 1, 3, 2, 4, 3, 2], T.card3); pound(t, i > 4 ? 8 : 4, 0.16 + i * 0.022, T.card3); H(t, c[0], 1.9, 0.045 + i * 0.008, 0.3); }); tune(T.senate, -12, HERO, 0.1, 0.45, T.card3); D(T.card3, 50, 0.55, 1, 0.3);
  // the Circus and the works
  bars(T.card3, T.card4, ['d', 'g', 'c', 'd', 'a'], (t, c, i) => { arp(t, c, 16, 0.24, [0, 2, 3, 2, 4, 2, 3, 2], T.card4); pound(t, 8, 0.36, T.card4); H(t, c[0], 1.9, 0.07, 0.35); }); tune(T.race, 0, HERO.map(([m, a, l]) => [m, a / 2, l / 2]), 0.09, 0.5, T.g_work);
  // war
  D(T.card4, 46, 0.7, 1.2, 0.4); bars(T.card4, T.end, ['d', 'd', 'c', 'd', 'f', 'g', 'a', 'a', 'a'], (t, c, i, n) => { pound(t, 8, 0.5, T.end); for (const x of [0.25, 1.25, 1.75]) if (t + x < T.end) D(t + x, 120, 0.13, 0.15, 0.8, -0.3); H(t, c[0], n * 0.97, 0.13, 0.45, -0.2); H(t, c[1], n * 0.97, 0.07, 0.4, 0.2); arp(t, c, 16, 0.2, [0, 1, 2, 3, 2, 1, 2, 3], T.end); });
  tune(T.front - 0.8, -12, HERO, 0.17, 0.7, T.end); tune(T.sea - 0.2, 0, HERO, 0.14, 0.7, T.end); tune(T.sea - 0.2, -12, HERO, 0.13, 0.6, T.end); for (let i = 0; i < 14; i++) D(T.end - 1.4 + i * 0.1, i % 2 ? 74 : 62, 0.1 + i * 0.028, 0.2, 0.4);
  // the name
  D(T.end, 44, 0.9, 1.6, 0.4); for (const [m, v] of [[38, 0.16], [50, 0.15], [57, 0.12], [62, 0.12], [69, 0.09]]) H(T.end, m, 3.2, v, 0.6); [50, 57, 62, 66, 69, 74].forEach((m, i) => L(T.end + 0.12 * i, m, 0.4, 0.55)); L(T.end + 1.5, 74, 0.35, 0.6); L(T.end + 2, 81, 0.3, 0.6); };
