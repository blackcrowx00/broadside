// For the browser tests: Set sail on the title, and Three Legs if the choice of voyage comes up (OSEA-1); on the Open Sea (`sailopen`) the strength too (OSEA-20).
// A test run from the address skips both choices, and a run that is waiting comes before them.
import { DATA } from '../web/data/index.js';
export async function setSail(page, { how = 'tap', voyage = 'saillegs', strength = Object.keys(DATA.openSea.strengths)[0] } = {}) {
  await page[how]('#title [data-leg="1"]');
  if (await page.evaluate(() => window.__game.flow.mode) !== 'sail') return;
  await page.waitForSelector('#sail:not([hidden])');
  await page[how](`#${voyage}`);
  if (voyage === 'sailopen') await pickStrength(page, strength, how);
}
// The first tap after the question comes up is ignored for levelUp.inputLockSec, so that a double tap picks nothing.
export async function pickStrength(page, strength, how = 'tap') {
  await page.waitForSelector('#strength:not([hidden])'); await page.waitForTimeout(DATA.levelUp.inputLockSec * 1000 + 50);
  await page[how](`#strength [data-strength="${strength}"]`);
}
