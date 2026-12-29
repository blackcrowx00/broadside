// LOOK-15: the game's font.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const web = f => new URL(`../../web/${f}`, import.meta.url), css = readFileSync(web('styles.css'), 'utf8');

test('LOOK-15 every word is in the game\'s font, bundled with its licence; what is read letter by letter is plain', () => {
  const face = /@font-face \{[^}]*url\(\.\/([^)]+)\)/.exec(css); assert.ok(existsSync(web(face[1])));
  assert.match(readFileSync(web('fonts/letters-OFL.txt'), 'utf8'), /Copyright \(c\) 2012[\s\S]*SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(css, /--font: Letters, var\(--plain\)/); assert.match(css, /\nbody \{ font-family: var\(--font\)/);
  assert.doesNotMatch(css, /(?<!text-)size-adjust|-override/, 'its size is in the font file: not every iPhone knows the CSS for it');
  assert.match(css, /#account input \{[^}]*var\(--plain\)/); assert.match(css, /#movecode \{[^}]*monospace/);
  assert.equal(css.split('system-ui').length, 3, 'named only where it is set, and in the note above it');
  assert.ok(readFileSync(web('index.html'), 'utf8').includes(`href="./${face[1]}"`), 'fetched early, so the title doesn\'t wait for it');
});
