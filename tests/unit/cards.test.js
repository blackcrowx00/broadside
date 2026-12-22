// The words and icons on the cards (picker, Shipwright, chest and Wheel all use
// cardText and iconFor): GUN-2, CREW-1, LVL-1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { cardText } from '../../web/js/picker.js';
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
      assert.equal(tag, `Level ${level}`);
      assert.match(body, /^[+−]\d+(%| s|°\/s)? ?[a-z][a-z ]*$/, `${id} level ${level}: "${body}"`);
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
  assert.deepEqual(all('swivelGun'), ['+1 damage', '−15% cooldown', '+1 shot', '+1 damage', '+1 pierce', '−15% cooldown', '+1 shot']);
  assert.deepEqual(all('grapeshot'), ['+1 pellet', '+2 damage', '+15 range', '−15% cooldown', '+2 pellets', '+2 damage', '+1 pierce']);
  assert.deepEqual(all('chainShot'), ['+4 damage', '+2 pierce', '−15% cooldown', '+1 chain', '+2 pierce', '+6 damage', '+1 chain']);
});

test('GUN-15 GUN-16 GUN-17 what each level adds, in words', () => {
  const all = id => W[id].levels.map((_, k) => cardText(DATA, { kind: 'weaponLevel', id, level: k + 2 }).body);
  assert.deepEqual(all('harpoonLine'), ['+10 damage', '+20 pull', '+1 hook', '−15% cooldown', '+8 drag damage', '+20 damage', '+1 hook']);
  assert.deepEqual(all('boardingCrew'), ['+1 damage', '+1 boarder', '+20 leap reach', '+2 s aboard', '+1 boarder', '+2 damage', '−20% cooldown']);
  assert.deepEqual(all('signalFlares'), ['+2 damage', '+1 flare', '+4 patch size', '−10% cooldown', '+1 s burning', '+3 damage', '+1 flare']);
});
