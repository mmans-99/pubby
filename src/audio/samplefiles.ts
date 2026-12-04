/**
 * The recorded sound files (CODE.md 9bj.A, 3.11.0), bundled into the page by build.mjs.
 * Only src/main.ts imports this (it hands the bytes to registerSamples). sfx.ts and
 * engine.ts must never import an .mp3, because the unit tests load them under tsx.
 */
import type { SampleName } from './engine.ts';
import cardDown from './samples/card-down.mp3';
import cardPickup from './samples/card-pickup.mp3';
import cardPullDown from './samples/card-pull-down.mp3';
import cardPullUp from './samples/card-pull-up.mp3';
import shuffle from './samples/shuffle.mp3';
import slap from './samples/slap.mp3';
import sfHadouken from './samples/sf-hadouken.mp3';
import sfShoryuken from './samples/sf-shoryuken.mp3';
import sfYogaFire from './samples/sf-yoga-fire.mp3';
import sfTiger from './samples/sf-tiger.mp3';
import sfSonicBoom from './samples/sf-sonic-boom.mp3';
import sfPerfect from './samples/sf-perfect.mp3';
import sfYouLose from './samples/sf-you-lose.mp3';

export const SAMPLE_FILES: Record<SampleName, Uint8Array> = {
  'sf-perfect': sfPerfect,
  'sf-you-lose': sfYouLose,
  'card-down': cardDown,
  'card-pickup': cardPickup,
  'card-pull-down': cardPullDown,
  'card-pull-up': cardPullUp,
  shuffle,
  slap,
  'sf-hadouken': sfHadouken,
  'sf-shoryuken': sfShoryuken,
  'sf-yoga-fire': sfYogaFire,
  'sf-tiger': sfTiger,
  'sf-sonic-boom': sfSonicBoom,
};
