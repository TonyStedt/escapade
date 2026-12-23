import type { MenuControls } from '../core/input';
import { CONFIRM } from './screen';

/** Steering past the first value is one step; it must come back to the second before the next. */
const STEER = { on: 0.4, off: 0.25 } as const;
const PEDAL = { on: 0.3, off: 0.1 } as const;
/** Frames before a held wheel starts to repeat. */
const DELAY = 24;

/** The driving controls as menu controls: steering steps, the accelerator confirms, the brake goes back. */
export class MenuInput {
  /** What happened this frame. */
  step: -1 | 0 | 1 = 0;
  confirm = false;
  back = false;
  private direction = 0;
  private held = 0;
  /** Pedals only count once they have been released, as the last screen may have ended with one pressed. */
  private accelReady = false;
  private brakeReady = false;

  /** @param every frames between steps while the wheel is held */
  constructor(
    private readonly controls: MenuControls,
    private readonly every: number,
  ) {}

  update(): void {
    const { steer, accel, brake } = this.controls.raw;
    this.step = 0;
    const size = Math.abs(steer);
    const direction = size > STEER.on ? Math.sign(steer) : size < STEER.off ? 0 : this.direction;
    if (direction !== this.direction) this.held = 0;
    this.direction = direction;
    if (direction !== 0) {
      const repeat = this.held >= DELAY && (this.held - DELAY) % this.every === 0;
      if (this.held === 0 || repeat) this.step = direction > 0 ? 1 : -1;
      this.held++;
    }

    this.confirm = CONFIRM.some((action) => this.controls.pressed(action)) || (this.accelReady && accel > PEDAL.on);
    this.back = this.brakeReady && brake > PEDAL.on;
    this.accelReady = accel < PEDAL.off || (this.accelReady && accel <= PEDAL.on);
    this.brakeReady = brake < PEDAL.off || (this.brakeReady && brake <= PEDAL.on);
  }
}
