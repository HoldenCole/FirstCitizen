// Round 544: the scenes a long life meets most often each have other words for the second time, and the words fit the scene.
import { expect, it } from 'vitest';
import { RETOLD } from '../src/data/retold';
import { retoldText } from '../src/engine/retold';

const OWN: Record<string, string[]> = {
  polling_day: ['Dawn on the Campus Martius. The urn is shaken, and the lot falls on the juniors of the tribe Aemilia, the prerogative century, to vote first. They vote against you. The crowd murmurs that the gods have spoken, and the others usually follow the first. Your chance now: 26%.',
    'Dawn on the Campus Martius. The urn is shaken, and the lot falls on the tribe Fabia to vote first. They vote for you. The crowd murmurs that the gods have spoken, and the others usually follow the first. Your chance now: 99%.'],
  election_won: ['The returning officer reads out the tally of the tribes, and your name is among the victors — placed 2 of 7. Your clients carry you on their shoulders across the Forum.\n\nYou will take office in January.',
    'The presiding consul reads out the Senate\'s vote, and your name is among the victors — at the head of the poll. Your clients, waiting outside the Curia, carry you home on their shoulders.'],
  captatio_offer: ['C. Tettius Mus is old and rich, with no son and no nephew, and a cough the doctors shake their heads at. His fortune is said to be 27,000 denarii. Every morning his atrium is full of men who have suddenly discovered his genius for verse.'],
  dynast_offer: ['Cn. Pompeius Magnus is the greatest man in Rome, and his freedman has come to say that his master would be glad to count you among his friends. Everyone knows what it means: his men canvass for you and his favour opens doors, and when he calls, you come.'],
  operae: ['Felix, the freedman of your house, comes to the atrium at the new year to ask how you want the days he swore to you when he was freed. He owes you some weeks of work.',
    'The 2 freedmen of your house come to the atrium at the new year to ask how you want the days they swore to you when they were freed: Felix, Hermes. Each owes you some weeks of work.'],
  kin_stands_result: ['The tribes have spoken, and among the names the herald reads is Q. Marcius Figulus\'s. He will be Consul next year: another man of your house in the Fasti.',
    'The herald reads the names, and Q. Marcius Figulus\'s is not among them. He took it well in the Forum, and badly at home.'],
  kin_stands: ['Your brother M\'. Sulpicius Rufus has made up his mind: this winter he stands for Consul. He has the age and the right, and he has been canvassing quietly since the summer. Now he asks for what only you can give him: your name, your clients in the Forum each morning, and your purse.'],
  birth: ['The midwife washes the child and lays her on the floor before the household gods, where by old custom a father takes up the children he means to raise: Hostilia Tertia, to be purified and named on the eighth day.'],
  season_end: ['The leaves are turning and the legion goes into winter quarters. A quiet season: marching, digging and waiting.\n\nThe spoils of the season are being shared out.'],
};
it.each(Object.keys(OWN))('%s', (id) => {
  for (const own of OWN[id]) {
    const told = RETOLD[id].ways.map((_w, i) => retoldText(id, own, i + 1));
    expect(new Set([own, ...told]).size).toBe(told.length + 1);
    for (const t of told) {
      expect(t).not.toMatch(/\$\d|^\w{1,3}'?\. (The|They|\$)/);
      for (const name of own.match(/Pompeius Magnus|Tettius Mus|27,000|Aemilia|Fabia|Felix|Figulus|Sulpicius Rufus|Hostilia Tertia|placed 2 of 7/g) ?? []) expect(t, name).toContain(name);
    }
  }
});
