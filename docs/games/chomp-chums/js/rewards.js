/* Stars, tears, chests, the wardrobe and badges (saved as `deeds`). */
(function () {
'use strict';
const CC = window.CC, S = () => CC.Save.data;
// price 0: not for sale, it comes out of a chest
const ITEMS = [
  { id: 'c_steel', type: 'c', name: 'Father’s cleaver', price: 0, steel: '#dfe7ee', wood: '#8a4418' },
  { id: 'c_cream', type: 'c', name: 'Butterwick enamel', price: 60, steel: '#fff1cf', wood: '#d9594c' },
  { id: 'c_rose', type: 'c', name: 'Sweetheart', price: 120, steel: '#ff9fc0', wood: '#7a2a50' },
  { id: 'c_night', type: 'c', name: 'Widow’s edge', price: 200, steel: '#4a4458', wood: '#c9a24a' },
  { id: 'c_gold', type: 'c', name: 'Feast day gold', price: 320, steel: '#f2c14e', wood: '#4a1c2c' },
  { id: 'c_ice', type: 'c', name: 'Mournfrost glass', price: 0, steel: '#9fe6ff', wood: '#2f5f7f' },
  { id: 'c_bone', type: 'c', name: 'Gorran’s rib', price: 0, steel: '#efdcb4', wood: '#6b1626' },
  { id: 'c_heart', type: 'c', name: 'Heartsplitter', price: 0, steel: '#e01b3c', wood: '#2a0610' },
  { id: 'h_bow', type: 'h', name: 'Mama’s ribbon', price: 0, hat: 'bow' },
  { id: 'h_flower', type: 'h', name: 'Daisy', price: 40, hat: 'flower' },
  { id: 'h_beanie', type: 'h', name: 'Bobble hat', price: 80, hat: 'beanie' },
  { id: 'h_tophat', type: 'h', name: 'Funeral best', price: 130, hat: 'tophat' },
  { id: 'h_halo', type: 'h', name: 'Not yet', price: 240, hat: 'halo' },
  { id: 'h_cap', type: 'h', name: 'Papa’s cap', price: 0, hat: 'cap' },
  { id: 'h_helm', type: 'h', name: 'Miner’s horns', price: 0, hat: 'helm' },
  { id: 'h_crown', type: 'h', name: 'Paper crown', price: 0, hat: 'crown' },
  { id: 'h_bones', type: 'h', name: 'Crown of the eaten', price: 0, hat: 'bones' },
  { id: 's_white', type: 's', name: 'Plain souls', price: 0 },
  { id: 's_candle', type: 's', name: 'Candle souls', price: 90 },
  { id: 's_flower', type: 's', name: 'Garland souls', price: 160 },
  { id: 's_gold', type: 's', name: 'Winged souls', price: 0 },
  // given with a badge
  { id: 'c_slip', type: 'c', name: 'The forger’s blade', price: 0, badge: 'walks', steel: '#e9dcbc', wood: '#8c1f30' },
  { id: 'c_bell', type: 'c', name: 'Bell bronze', price: 0, badge: 'justice', steel: '#b58a3c', wood: '#2d2829' },
  { id: 'h_alderman', type: 'h', name: 'The stolen hat', price: 0, badge: 'hat', hat: 'alderman' },
  { id: 'h_lull', type: 'h', name: 'Lull’s ribbon', price: 0, badge: 'straight', hat: 'lull' },
  { id: 's_lantern', type: 's', name: 'Lantern souls', price: 0, badge: 'witness' },
];
const CHESTS = [['h_crown', 20], ['h_cap', 25], ['c_ice', 40], ['h_helm', 30], ['s_gold', 30], ['h_bones', 50], ['c_bone', 40], [null, 120], ['c_heart', 100]];
const spared = () => CC.Save.count('spare');
const sparedOf = who => Object.keys(window.TWISTS).filter(n => window.TWISTS[n].who === who && CC.Save.level(+n).spare).length;
const island = i => Array.from({ length: 12 }, (_, k) => CC.Save.level(i * 12 + k)).filter(l => l.wish).length;
// metal: bronze, silver, gold, heart (the rarest)
const DEEDS = [
  { id: 'first', name: 'The first meal', what: 'Feed the Maw once', tears: 10, goal: 1, value: () => CC.Save.count('won') },
  { id: 'hands', name: 'Hand in hand', what: 'Grant 5 last wishes', tears: 25, goal: 5, value: () => CC.Save.count('wish') },
  { id: 'listen', name: 'Somebody listened', what: 'Comfort chums 25 times', tears: 25, goal: 25, value: () => S().stats.comfort },
  { id: 'butter', name: 'Goodbye, Butterwick', what: 'Finish the first island', tears: 30, goal: 1, value: () => +CC.Save.level(11).won },
  { id: 'butcher', name: 'Steady hands', what: 'Make 25 chops', tears: 25, goal: 25, value: () => S().stats.chops },
  { id: 'alone', name: 'No one to ask', what: 'Win 12 levels without a hint', tears: 40, goal: 12, value: () => CC.Save.count('clean') },
  { id: 'frost', name: 'It grows', what: 'Finish the second island', tears: 40, goal: 1, value: () => +CC.Save.level(23).won },
  { id: 'regret', name: 'If only', what: 'Undo 30 times', tears: 15, goal: 30, value: () => S().stats.undos },
  { id: 'promise', name: 'Promise keeper', what: 'Grant 28 last wishes', tears: 60, goal: 28, value: () => CC.Save.count('wish') },
  { id: 'names', name: 'Say the names', what: 'Collect all 36 keepsakes', tears: 60, goal: 36, value: () => CC.Save.count('won') },
  { id: 'ways', name: 'Every goodbye', what: 'See all four endings', tears: 80, goal: 4, value: () => S().endings.length },
  { id: 'perfect', name: 'The perfect Packer', what: 'Earn all 108 stars', tears: 100, goal: 108, value: () => CC.Save.totalStars() },
  { id: 'walk', name: 'Someone walks', what: 'Spare a neighbour by packing a villain', tears: 20, goal: 1, value: spared },
  { id: 'hat', name: 'Out of the hat', what: 'Pack Grist instead, 4 times', tears: 30, goal: 4, value: () => sparedOf('grist') },
  { id: 'walks', name: 'No longer no one’s decision', what: 'Spare 8 lives', tears: 40, goal: 8, value: spared },
  { id: 'justice', name: 'Cut the rope', what: 'Pack the Bellwether instead, 6 times', tears: 50, goal: 6, value: () => sparedOf('bell') },
  { id: 'crowd', name: 'A crowd of the living', what: 'Spare all 13 lives', tears: 90, goal: 13, value: spared },
  { id: 'meadow', name: 'Butterwick holds hands', what: 'Grant all 12 last wishes on Butterwick', tears: 30, goal: 12, value: () => island(0) },
  { id: 'warm', name: 'Body heat', what: 'Grant all 12 last wishes on Mournfrost', tears: 40, goal: 12, value: () => island(1) },
  { id: 'inside', name: 'Love, undigested', what: 'Grant all 12 last wishes in the Gullet', tears: 50, goal: 12, value: () => island(2) },
  { id: 'reader', name: 'Kept, not just held', what: 'Read 12 backstories', tears: 20, goal: 12, value: () => S().read.filter(k => /^k\d/.test(k)).length },
  { id: 'whisper', name: 'What they never said', what: 'Read 10 hidden last lines', tears: 30, goal: 10, value: () => S().read.filter(k => /^w\d/.test(k)).length },
  { id: 'witness', name: 'The whole truth', what: 'Read every origin to the end', tears: 50, goal: 9, value: () => window.Lore.ORIGINS.filter(o => S().read.includes(o.id)).length },
  { id: 'straight', name: 'Straight back', what: 'See the ending of Hesper and Lull', tears: 60, goal: 1, value: () => +S().endings.includes('endBell') },
];
const METAL = {
  first: 'bronze', hands: 'bronze', listen: 'bronze', regret: 'bronze', walk: 'bronze', reader: 'bronze',
  butter: 'silver', butcher: 'silver', frost: 'silver', alone: 'silver', hat: 'silver', meadow: 'silver', warm: 'silver', whisper: 'silver',
  promise: 'gold', names: 'gold', walks: 'gold', justice: 'gold', inside: 'gold', witness: 'gold',
  ways: 'heart', perfect: 'heart', crowd: 'heart', straight: 'heart',
};
for (const d of DEEDS) { d.metal = METAL[d.id]; d.item = ITEMS.find(i => i.badge === d.id) || null; }
const RANKS = [[0, 'Reluctant hand'], [12, 'Apprentice Packer'], [27, 'Village Packer'], [45, 'Keeper of names'], [63, 'The one who stays'], [84, 'Heartbreaker'], [100, 'The last Packer']];

function deeds() {
  const got = [];
  for (const d of DEEDS) {
    if (S().deeds.includes(d.id) || d.value() < d.goal) continue;
    S().deeds.push(d.id); S().tears += d.tears; got.push(d);
    if (d.item && !S().owned.includes(d.item.id)) S().owned.push(d.item.id);
  }
  if (got.length) CC.Save.write();
  return got;
}
/* Banked the moment the board is full, before any animation plays. */
function award(n, clean, wish, spare = false) {
  const was = CC.Save.level(n), now = { won: true, clean: was.clean || clean, wish: was.wish || wish, spare: !!was.spare || spare };
  const out = { n, clean, wish, spare, first: !was.won, tears: 0, chest: null, deeds: [] };
  if (spare && !was.spare) out.tears += 15;
  if (!was.won) out.tears += 15;
  if (now.clean && !was.clean) out.tears += 5;
  if (now.wish && !was.wish) out.tears += 10;
  S().levels[n] = now; S().tears += out.tears; S().last = Math.min(35, n + 1);
  if ((n + 1) % 4 === 0) {
    const i = Math.floor(n / 4);
    if (!S().chests.includes(i)) {
      const [id, tears] = CHESTS[i];
      S().chests.push(i); S().tears += tears;
      if (id && !S().owned.includes(id)) S().owned.push(id);
      out.chest = { i, tears, item: id ? item(id) : null };
    }
  }
  out.deeds = deeds();
  CC.Save.write();
  return out;
}
const item = id => ITEMS.find(i => i.id === id);
function buy(id) {
  const it = item(id);
  if (!it) return false;
  if (!S().owned.includes(id)) {
    if (!it.price || S().tears < it.price) return false;
    S().tears -= it.price; S().owned.push(id);
  }
  S().wear[it.type] = id;
  CC.Save.write();
  return true;
}
const rank = () => RANKS.filter(r => CC.Save.totalStars() >= r[0]).pop()[1];
/* The unearned badge nearest to being earned. */
function nearest() {
  let best = null;
  for (const d of DEEDS) {
    if (S().deeds.includes(d.id)) continue;
    const v = d.value(), share = v / d.goal;
    if (v && (!best || share > best.share)) best = { d, v, share };
  }
  return best;
}
CC.rewards = { ITEMS, DEEDS, award, deeds, nearest, buy, item, rank, WISHES_FOR_ALL: 28, SPARED_FOR_BELL: 8 };
})();
