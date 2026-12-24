// The words of the court (engine/causa.ts, ui/causa.tsx): labels and single lines, twelve words at the most.
import type { Proof, ProofAct, ProofKind, ProofStuff } from '../engine/types';

export const STUFF: Record<ProofStuff, string> = { oath: 'witness', paper: 'writing', tears: 'tears', quiet: 'a quiet word' };
/** what a bench goes by */
export const GOES_BY: Record<ProofStuff, string> = { oath: 'go by witnesses', paper: 'go by writings', tears: 'go by the heart', quiet: '' };
export const BREAKS_WORD: Record<ProofStuff, string> = { paper: 'breaks a witness', oath: 'breaks tears', tears: 'breaks a writing', quiet: 'cannot be broken' };
export const HELP = ['Lay a proof, or break one of his.', 'What stands two turns is believed.'];
type Side = 'defendant' | 'prosecutor';
const two = (a: string, b = a): Record<Side, string> => ({ defendant: a, prosecutor: b });
/** What each proof is called; what goes wrong when it does. */
export const PROOF: Record<ProofKind, { name: Record<Side, string>; short: string; fails?: string }> = {
  law: { name: two('The law itself'), short: 'The law' },
  plea: { name: two('Your own appeal', 'The people he wronged'), short: 'Appeal', fails: 'Your voice cracks, and somebody coughs' },
  neighbour: { name: two('A neighbour’s oath'), short: 'Neighbour', fails: 'The neighbour cannot remember the year' },
  witness: { name: two('Your witness'), short: 'Witness', fails: 'Your witness forgets his story' },
  accounts: { name: two('Your account books', 'His account books'), short: 'Accounts' },
  alibi: { name: two('The man you dined with', 'His steward’s letter'), short: 'Proof of the day', fails: 'He says that it was another evening' },
  letters: { name: two('His own letters'), short: 'His letters' },
  friend: { name: two('Your friend’s oath'), short: 'Friend', fails: 'Your friend speaks too long' },
  family: { name: two('Your children'), short: 'Children', fails: 'The boy waves to somebody and laughs' },
  scars: { name: two('Your scars'), short: 'Scars', fails: 'Somebody asks to see the front' },
  mask: { name: two('Your father’s mask'), short: 'Father’s mask', fails: 'They liked your father better' },
  purse: { name: two('A purse'), short: 'A purse' },
  calls: { name: two('Friends whisper'), short: 'A whisper' },
  advocate: { name: two('An advocate'), short: 'Advocate' },
  his_oath: { name: two('His witness'), short: 'Witness' },
  his_paper: { name: two('His writing'), short: 'Writing' },
  his_tears: { name: two('The weeping family', 'His weeping family'), short: 'Tears' },
  sprung: { name: two('The man nobody announced'), short: 'A stranger' },
};
/** the same inside a sentence, after "your" */
const NOUN: Partial<Record<ProofKind, string>> = { law: 'reading of the law', neighbour: 'neighbour', accounts: 'account books', alibi: 'proof of the day', letters: 'letters of his', plea: 'appeal', mask: 'father’s mask', calls: 'friends', family: 'children' };
const noun = (y: Proof | undefined): string => (y ? NOUN[y.k] ?? PROOF[y.k].short.toLowerCase() : 'case');
const SPRUNG: Record<string, string> = { word: 'A freedman repeats what you said at dinner', purse: 'A banker reads out a page of accounts', augur: 'A priest speaks of bad signs', liar: 'An old doorkeeper weeps, and knows terrible things', man: 'An old soldier says he was there' };
/** What he is about to do. `y` is the proof of yours he goes for. */
export function willDo(a: ProofAct, x: Proof | undefined, y: Proof | undefined): string {
  if (a.do === 'lay') return x?.k === 'sprung' ? 'Somebody nobody announced is pushing through the crowd' : x?.of === 'paper' ? 'He is unrolling a writing' : x?.of === 'tears' ? 'He beckons to a weeping woman and her children' : 'He is calling a witness';
  const mine = noun(y);
  if (a.do === 'answer') return x?.of === 'paper' ? `He has a writing against your ${mine}` : x?.of === 'oath' ? `He has a witness against your ${mine}` : `He will weep over your ${mine}`;
  return a.do === 'question' ? `He is going to question your ${mine}` : 'He is looking through his notes';
}
/** What he did. */
export function didDo(a: ProofAct, ok: boolean | undefined, x: Proof | undefined, y: Proof | undefined, stopped: boolean): string {
  if (stopped) return 'The praetor tells him to sit down';
  const mine = noun(y);
  if (a.do === 'listen') return 'He finds nothing to say';
  if (a.do === 'lay') return x?.k === 'sprung' ? SPRUNG[x.tale ?? 'man'] ?? SPRUNG.man : x?.of === 'paper' ? 'He reads out a writing' : x?.of === 'tears' ? 'A woman in black weeps before the benches' : 'His witness is heard';
  if (y?.st !== 'broken') return ok ? 'He finds nothing left to break' : `It stands: your ${mine}`;
  return `He breaks your ${mine}`;
}
/** What you did, and how it went. */
export function youDid(a: ProofAct, ok: boolean, c: Proof | undefined, y: Proof | undefined, side: Side): string {
  const his = y ? (y.k === 'sprung' ? 'stranger' : STUFF[y.of]) : '';
  switch (a.do) {
    case 'lay': return !ok ? PROOF[c!.k].fails ?? 'It goes badly' : c!.k === 'purse' ? 'Something changes hands behind the benches' : c!.k === 'calls' ? 'Your friends go round the benches' : c!.k === 'advocate' ? 'Your advocate gets up' : c!.k === 'scars' ? 'You open your tunic, and they go quiet' : c!.k === 'family' ? 'They look at your children, and at the floor' : `They have heard it: ${PROOF[c!.k].name[side].toLowerCase()}`;
    case 'answer': return y?.of === 'tears' ? 'His tears dry up' : y?.of === 'paper' ? 'Nobody is listening to his writing now' : `His ${his} is caught in a lie`;
    case 'question': return ok ? (y?.of === 'tears' ? 'You ask when they last saw him, and she stops' : y?.of === 'paper' ? 'You find another hand in his writing' : `His ${his} contradicts himself`) : `His ${his} stands up to you, and is believed`;
    case 'object': return ok ? 'You are up before he has begun' : 'The praetor waves you down';
    case 'listen': return 'You sit and watch what he has under his hand';
  }
}
export const DEED = { question: 'Question it', object: 'Object', listen: 'Sit and listen' } as const;
export const DEED_FOR = { question: 'breaks it, or proves it', object: 'stops what he is about to do', listen: 'voice back; see a proof of his' } as const;
export const MIND: Record<'yours' | 'even' | 'his', string> = { yours: 'with you', even: 'not decided', his: 'against you' };
