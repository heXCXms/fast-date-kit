import * as parseMod from './parse.ts';
import * as formatMod from './format.ts';
import * as timezoneMod from './timezone.ts';
import * as manipulateMod from './manipulate.ts';
import * as compareMod from './compare.ts';
import * as rangeMod from './range.ts';

export const VERSION = '1.0.0';

export * from './parse.ts';
export * from './format.ts';
export * from './timezone.ts';
export * from './manipulate.ts';
export * from './compare.ts';
export * from './range.ts';

const fastDateKit = {
  VERSION,
  ...parseMod,
  ...formatMod,
  ...timezoneMod,
  ...manipulateMod,
  ...compareMod,
  ...rangeMod,
};

export default fastDateKit;
