import * as parseMod from './parse.ts';
import * as formatMod from './format.ts';
import * as timezoneMod from './timezone.ts';
import * as manipulateMod from './manipulate.ts';
import * as compareMod from './compare.ts';
import * as rangeMod from './range.ts';
import * as chainMod from './chain.ts';

export const VERSION = '1.2.0';

export * from './parse.ts';
export * from './format.ts';
export * from './timezone.ts';
export * from './manipulate.ts';
export * from './compare.ts';
export * from './range.ts';
export * from './chain.ts';

const fastDateKit = {
  VERSION,
  ...parseMod,
  ...formatMod,
  ...timezoneMod,
  ...manipulateMod,
  ...compareMod,
  ...rangeMod,
  ...chainMod,
};

export default fastDateKit;
