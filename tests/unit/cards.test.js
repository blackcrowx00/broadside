// The words and icons on the cards (picker, Shipwright, chest and Wheel all use
// cardText and iconFor): GUN-2, CREW-1, LVL-1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { cardText } from '../../web/js/picker.js';
import { cardForm, weaponList } from '../../web/js/forms.js';
import { iconFor } from '../../web/js/icons.js';
import * as ICONS from '../../web/art/sprites/icons.js';

const W = DATA.weapons, C = DATA.crew;
const idsOf = o => Object.keys(o).filter(k => typeof o[k] === 'object');

test('GUN-2 every weapon has an icon and plain words on its card at every level: no data keys, no gaps', () => {
  for (const id of idsOf(W)) {
    assert.ok(ICONS[id] && iconFor({ kind: 'newWeapon', id }) === id, `${id} has its icon`);
    const t = cardText(DATA, { kind: 'newWeapon', id, level: 1 });
    assert.equal(t.title, W[id].name);
    assert.ok(t.body.length > 15 && t.body.length <= 60, `${id}: "${t.body}"`);
    for (let level = 2; level <= W.maxLevel; level++) {
      const { tag, body } = cardText(DATA, { kind: 'weaponLevel', id, level });
      assert.equal(tag, `Level ${level} of 6`);
      assert.match(body, /^[+−]\d+(%| s|°\/s)? ?[a-z][a-z ]*(, [+−]\d+(%| s|°\/s)? ?[a-z][a-z ]*)?$/, `${id} level ${level}: "${body}"`);
      assert.doesNotMatch(body, /[A-Z]|Px|Sec|Deg|undefined/, `${id} level ${level}: "${body}"`);
    }
  }
});

test('CREW-1 every crew member has an icon and plain words with its number', () => {
  for (const id of idsOf(C)) {
    assert.ok(ICONS[id] && iconFor({ kind: 'newCrew', id }) === id, `${id} has its icon`);
    const t = cardText(DATA, { kind: 'newCrew', id, level: 1 });
    assert.match(t.body, /\d/, `${id}: "${t.body}"`);
    assert.doesNotMatch(t.body, /undefined|Pct/);
  }
  const say = id => cardText(DATA, { kind: 'crewLevel', id, level: 2 }).body;
  assert.equal(say('spyglass'), '+8% weapon range and shot speed');
  assert.equal(say('ironFigurehead'), '−6% damage from hits');
  assert.equal(say('quartermaster'), '+8% gold from coins');
  assert.equal(say('shipsCat'), '+8% XP from gems');
});

test('GUN-12 GUN-13 GUN-14 what each level adds, in words', () => {
  const all = id => W[id].levels.map((_, k) => cardText(DATA, { kind: 'weaponLevel', id, level: k + 2 }).body);
  assert.deepEqual(all('swivelGun'), ['+2 damage', '+1 shot', '+2 damage, −15% cooldown', '+1 pierce', '+1 shot, −15% cooldown']);
  assert.deepEqual(all('grapeshot'), ['+1 pellet', '+2 damage', '+15 range, −15% cooldown', '+2 pellets', '+2 damage, +1 pierce']);
  assert.deepEqual(all('chainShot'), ['+4 damage', '+2 pierce, −15% cooldown', '+1 chain', '+2 pierce, +6 damage', '+1 chain']);
});

test('GUN-15 GUN-16 GUN-17 what each level adds, in words', () => {
  const all = id => W[id].levels.map((_, k) => cardText(DATA, { kind: 'weaponLevel', id, level: k + 2 }).body);
  assert.deepEqual(all('harpoonLine'), ['+10 damage', '+1 hook', '+20 pull, −15% cooldown', '+8 drag damage, +20 damage', '+1 hook']);
  assert.deepEqual(all('boardingCrew'), ['+1 damage', '+1 boarder', '+20 leap reach, +2 s aboard', '+1 boarder', '+2 damage, −20% cooldown']);
  assert.deepEqual(all('signalFlares'), ['+2 damage', '+1 flare', '+4 patch size, −10% cooldown', '+1 s burning, +3 damage', '+1 flare']);
});

test('EVO-16 a card says what the weapon becomes and what is still missing, and a new crew member which final form they are for', () => {
  const run = (o = {}) => ({ leg: 1, crew: [], weapons: [{ id: 'deckCannons', level: 4 }], banished: [], ...o }), gunner = { crew: [{ id: 'masterGunner', level: 1 }] };
  const say = (o, item) => cardForm(DATA, run(o), item), up = level => ({ kind: 'weaponLevel', id: 'deckCannons', level });
  assert.equal(say({}, up(5)), 'Thunder Battery: needs level 6 and Master Gunner');
  assert.equal(say(gunner, up(5)), 'Thunder Battery: needs level 6'); assert.equal(say({}, up(6)), 'Thunder Battery: needs Master Gunner');
  assert.equal(say(gunner, up(6)), 'Thunder Battery: in a chest from leg 2'); assert.equal(say({ ...gunner, leg: 2 }, up(6)), 'Thunder Battery: open a chest');
  assert.equal(say({}, { kind: 'newWeapon', id: 'mortar' }), 'Earthshaker: needs level 6 and Carpenter');
  assert.equal(say({}, { kind: 'newCrew', id: 'masterGunner' }), 'For Thunder Battery, with Deck Cannons');
  for (const id of idsOf(W)) assert.match(say({}, { kind: 'newWeapon', id }), /^[A-Z].*: needs level 6 and /, `${id} has a final form`);
  // Nothing on other cards, or once it can't come any more.
  for (const item of [{ kind: 'crewLevel', id: 'masterGunner', level: 2 }, { kind: 'patchHull' }, { kind: 'cursed', id: 'x' }, { kind: 'newCrew', id: 'shipsCat' }]) assert.equal(say({}, item), '');
  assert.equal(say({ banished: ['masterGunner'] }, up(5)), ''); assert.equal(say({ banished: ['deckCannons'] }, { kind: 'newCrew', id: 'masterGunner' }), '');
  const full = idsOf(DATA.crew).filter(id => id !== 'masterGunner').slice(0, DATA.slots.crew).map(id => ({ id, level: 1 }));
  assert.equal(full.length, DATA.slots.crew); assert.equal(say({ crew: full }, up(5)), '', 'no place left for them'); assert.match(say({ crew: full.slice(1) }, up(5)), /Master Gunner/);
  assert.equal(say({ weapons: [{ id: 'thunderBattery', from: 'deckCannons' }] }, { kind: 'newCrew', id: 'masterGunner' }), '');
});

test('EVO-17 the pause screen lists every weapon with its level and what it becomes', () => {
  const s = { leg: 2, crew: [{ id: 'carpenter', level: 1 }], banished: [], weapons: [{ id: 'mortar', level: 6 }, { id: 'scrapStorm', from: 'grapeshot', level: 6 }, { id: 'firebird', from: 'parrot', also: 'signalFlares' }] };
  assert.deepEqual(weaponList(DATA, s).map(w => [w.name, w.level, w.line]), [['Mortar', '6/6', 'Earthshaker: open a chest'], ['Scrap Storm', 'Final form', 'was Grapeshot'], ['Firebird', 'Final form', 'Parrot Familiar + Signal Flares']]);
});
