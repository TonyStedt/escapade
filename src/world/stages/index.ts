import { STAGE_1_1 } from './stage1-1';
import { STAGE_2_1 } from './stage2-1';
import { STAGE_2_2 } from './stage2-2';
import { STAGE_3_1 } from './stage3-1';
import { STAGE_3_2 } from './stage3-2';
import { STAGE_3_3 } from './stage3-3';
import { STAGE_4_1 } from './stage4-1';
import { STAGE_4_2 } from './stage4-2';
import { STAGE_4_3 } from './stage4-3';
import { STAGE_4_4 } from './stage4-4';
import { STAGE_5_1 } from './stage5-1';
import { STAGE_5_2 } from './stage5-2';
import { STAGE_5_3 } from './stage5-3';
import { STAGE_5_4 } from './stage5-4';
import { STAGE_5_5 } from './stage5-5';
import type { StageDef } from './types';

const ALL: readonly StageDef[] = [
  STAGE_1_1,
  STAGE_2_1,
  STAGE_2_2,
  STAGE_3_1,
  STAGE_3_2,
  STAGE_3_3,
  STAGE_4_1,
  STAGE_4_2,
  STAGE_4_3,
  STAGE_4_4,
  STAGE_5_1,
  STAGE_5_2,
  STAGE_5_3,
  STAGE_5_4,
  STAGE_5_5,
];

export const FIRST_STAGE: StageDef = STAGE_1_1;

export function findStage(id: string): StageDef | undefined {
  return ALL.find((stage) => stage.id === id);
}

/** The stage so many places further on in the list from 1-1 to 5-5, which goes round. */
export function stageFrom(stage: StageDef, step: number): StageDef {
  return ALL[(ALL.indexOf(stage) + step + ALL.length) % ALL.length];
}

/** The stage after a fork: from N-k, left leads to (N+1)-k and right to (N+1)-(k+1). */
export function nextStage(id: string, side: -1 | 1): StageDef | undefined {
  const [level, branch] = id.split('-').map(Number);
  return findStage(`${level + 1}-${side < 0 ? branch : branch + 1}`);
}
