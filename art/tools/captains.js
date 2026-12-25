// The captains' portraits (CAPN rules), 16 x 16 icons: one face, with each captain's own hat, hair and coat.
import { fromRows, rows, outline } from './pix.js';

const HATS = {
  tricorn: (a, b, c) => ['................', `......${a}${a}${a}.......`, `....${a}${a}${a}${a}${a}${a}${a}.....`, `.${a}..${a}${a}${b}${b}${b}${a}${a}..${a}..`, `.${a}${a}${a}${a}${a}${a}${a}${a}${a}${a}${a}${a}..`, `..${c}${c}${c}${c}${c}${c}${c}${c}${c}${c}${c}...`],
  bandana: (a, b, c) => ['................', '................', `....${a}${a}${a}${a}${a}${a}......`, `...${a}${b}${a}${a}${b}${a}${a}${a}.....`, `..${a}${a}${a}${b}${a}${a}${b}${a}${a}${c}...`, `..${c}${c}${c}${c}${c}${c}${c}${c}${c}${a}${c}..`],
  tall: (a, b, c) => ['.....EE.........', `....EE${a}${a}${a}${a}......`, `....E${a}${a}${a}${a}${a}${a}.....`, `...${a}${a}${a}${b}${b}${a}${a}${a}....`, `..${a}${a}${a}${a}${a}${a}${a}${a}${a}${a}...`, `.${c}${c}${c}${c}${c}${c}${c}${c}${c}${c}${c}${c}..`],
};
const FACE = ['..HKKKKKKKKH....', '..HKoKKKoKKH....', '..HKoKKKoKKH....', '..HKKKkKKKkH....', '...KKKrrKKk.....', '....KKKKkk......'];
const BEARD = ['..HKKKKKKKKH....', '..HKoKKKoKKH....', '..HKoKKKoKKH....', '..HHHKkKHHHH....', '...HHHrrHHH.....', '....HHHHHH......'];
const coat = (a, b) => [`...${a}${a}EEEE${a}${a}.....`, `..${a}${a}${a}${b}EE${b}${a}${a}${a}....`, `..${a}${a}${a}${a}${b}${b}${a}${a}${a}${a}....`, '................'];
const face = (hat, hair, body, beard = false) => {
  const g = [...hat, ...(beard ? BEARD : FACE).map(r => r.replaceAll('H', hair)), ...coat(...body)].map(r => r.padEnd(16, '.').replace(/^(.{16})\.+$/, '$1'));
  if (g.length !== 16 || g.some(r => r.length !== 16)) throw new Error('a portrait must be 16 x 16');
  return rows(outline(fromRows(g), 'O'));
};
const bottle = () => rows(outline(fromRows([
  '................', '..........iTh...', '.........ciiT...', '........cCc.....', '......cCCc......', '....cCCEEEc.....', '...cCEEEEhEc....', '..cCEEhEEEEc....', '..cCEEEhEEhc....', '..cCEhEEhEcc....', '..ccCEEhEcc.....', '...ccCEcc.......', '....cccc........', '................', '................', '................',
]), 'O'));
export const CAPTAIN_ICONS = [
  ['bottle', bottle, 'Message in a Bottle: a letter in a corked bottle (KEEP-1)'],
  ['pip', () => face(HATS.tricorn('P', 'Y', 'p'), 'h', ['P', 'Y']), 'Captain Pip: a blue three-cornered hat'],
  ['polly', () => face(HATS.bandana('G', 'E', 'g'), 'R', ['G', 'Y']), 'Captain Polly: a green bandana, red hair'],
  ['nell', () => face(HATS.bandana('E', 'P', 'P'), 'm', ['P', 'E']), 'Captain Nell: a white bandana, dark hair'],
  ['gus', () => face(HATS.tricorn('m', 'E', 'M'), 'm', ['i', 'Y'], true), 'Captain Gus: a dark hat and a dark beard'],
  ['penny', () => face(HATS.tall('Y', 'R', 'y'), 'h', ['R', 'Y']), 'Captain Penny: a tall golden hat'],
  ['jo', () => face(HATS.tricorn('R', 'E', 'r'), 'Y', ['R', 'E']), 'Captain Jo: a red hat, fair hair'],
  ['ironbeard', () => face(HATS.tall('n', 'Y', 'M'), 'N', ['n', 'Y'], true), 'Captain Ironbeard: a grey hat and a long grey beard'],
];
