import type {TONE, CHAR} from '../assets/remotion-starter/src/videos/bridge/shade';

// User-selected sample A, 22 November 2026. Pair with the retained daylight sky/grade.
export const BRIGHT_NEUTRAL = {bloom: .3, bloomThreshold: 1, grade: 'day' as const};
export function applyBrightNeutral(tone: typeof TONE, character: typeof CHAR) {
  tone.uShadeCol.value.set(.60, .64, .72);
  tone.uShadeLift.value.set(.05, .06, .08);
  character.uCharTint.value.set(1, 1, 1);
  character.uCharShade.value = .94;
  character.uGrad.value = .03;
  character.uBodyGrad.value = .1;
  character.uSideTint.value.set(.97, .97, 1);
}
