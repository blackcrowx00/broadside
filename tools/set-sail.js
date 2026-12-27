// For the browser tests: Set sail on the title, and Three Legs if the choice of voyage comes up (OSEA-1).
// A test run from the address skips that choice, and a run that is waiting comes before it.
export async function setSail(page, { how = 'tap', voyage = 'saillegs' } = {}) {
  await page[how]('#title [data-leg="1"]');
  if (await page.evaluate(() => window.__game.flow.mode) !== 'sail') return;
  await page.waitForSelector('#sail:not([hidden])');
  await page[how](`#${voyage}`);
}
