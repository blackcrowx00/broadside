// The recipe bot (node tools/playtest.js --bot recipe): a player who goes for one
// evolution. It sails like the plain bot (web/engine/bot.js) and picks like it until
// level 5, then draws one target, seeded, from the recipes whose weapon is aboard
// (never the Swivel Gun's). The target is kept here, never in the run state.
//   Cards: the target weapon, then its partner crew; if neither shows, reroll while
//   rerolls last, then pick as the plain bot.
//   Port: repair as the plain bot, buy in the same order, then as the plain bot.
//   The last free crew slot is kept for the partner.
//   Once the recipe is ready (EVO-1) or evolved, it picks as the plain bot.
import { botInput, botPick, botPort } from '../web/engine/bot.js';
import { offerInfo } from '../web/engine/sim.js';
import { makeRng, streamSeed, rand } from '../web/engine/rng.js';

const FROM_LEVEL = 5, NEVER = ['swivelGun'];

export function createRecipeBot() {
  const bot = { target: null };
  const aboard = (s, r) => s.crew.some(c => c.id === r.crew);

  // Has the target still to be made ready?
  bot.seeking = s => {
    if (!bot.target && s.ship.level >= FROM_LEVEL) {
      const can = s.data.evo.recipes.filter(r => !NEVER.includes(r.weapon) && s.weapons.some(w => w.id === r.weapon));
      if (can.length) bot.target = can[Math.floor(rand(makeRng(streamSeed(s.seed, 'recipeBot'))) * can.length)];
    }
    const r = bot.target, w = r && s.weapons.find(x => x.id === r.weapon); // evolved: another id
    return !!w && !(w.level >= s.data.evo.weaponLevel && aboard(s, r));
  };
  // Which of these cards or offers (null: not to be had) is wanted most? -1: none.
  const wanted = items => {
    const at = id => items.findIndex(c => c && c.id === id);
    const k = at(bot.target.weapon);
    return k >= 0 ? k : at(bot.target.crew);
  };
  // Would it fill the last crew slot with someone else?
  const blocks = (s, c) => !!c && c.kind === 'newCrew' && c.id !== bot.target.crew && !aboard(s, bot.target) && s.crew.length >= s.data.slots.crew - 1;

  const pick = s => {
    const cards = s.picker.cards, k = wanted(cards);
    if (k >= 0) return { cmd: 'pick', arg: k };
    if (s.rerolls > 0) return { cmd: 'reroll' };
    const ok = cards.filter(c => !blocks(s, c));
    if (!ok.length) return { cmd: 'skip' };
    const p = botPick({ mode: s.mode, seed: s.seed, ship: s.ship, picker: { id: s.picker.id, cards: ok } });
    return { cmd: 'pick', arg: cards.indexOf(ok[p.arg]) };
  };
  const port = s => {
    const offers = s.shop.offers.map(o => (blocks(s, o) ? null : o));
    const plain = botPort({ ...s, shop: { ...s.shop, offers } });
    if (plain.cmd === 'repair') return plain;
    const k = wanted(offers.map((o, j) => (o && offerInfo(s, j).canBuy ? o : null)));
    return k >= 0 ? { cmd: 'buy', arg: k } : plain;
  };

  bot.input = s => {
    const out = botInput(s);
    if ((s.mode !== 'levelUp' && s.mode !== 'port') || !bot.seeking(s)) return out;
    const { mx, my } = out;
    return { mx, my, ...(s.mode === 'port' ? port(s) : pick(s)) };
  };
  return bot;
}
