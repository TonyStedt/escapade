import { KEY_RAMP, PAD } from './config';

/** On/off controls. Steering and pedals are analog, see Input.steer etc. */
export type Action = 'gear' | 'auto' | 'start' | 'pause' | 'mute';
type Key = Action | 'left' | 'right' | 'accel' | 'brake';

/** Keyboard bindings, by KeyboardEvent.code. */
const KEYMAP: Record<string, Key> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'accel',
  KeyW: 'accel',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'gear',
  KeyG: 'auto',
  Enter: 'start',
  KeyP: 'pause',
  Escape: 'pause',
  KeyM: 'mute',
};

/** Standard-mapping gamepad buttons. */
const PAD_BUTTONS: Partial<Record<number, Key>> = {
  0: 'gear', // A / Cross
  3: 'auto', // Y / Triangle
  9: 'start',
  8: 'pause',
  14: 'left',
  15: 'right',
};
const PAD_BRAKE = 6; // left trigger
const PAD_ACCEL = 7; // right trigger

/** What the game reads each frame. The Autopilot of the attract mode implements this too. */
export interface Controls {
  /** -1 (full left) to 1 (full right). */
  readonly steer: number;
  /** 0 to 1. */
  readonly accel: number;
  readonly brake: number;
  /** Went from released to held this frame. */
  pressed(action: Action): boolean;
}

/** For menus: also the wheel and pedals as they are held, without the ramps of the keys, so that every tap counts. */
export interface MenuControls extends Controls {
  readonly raw: { readonly steer: number; readonly accel: number; readonly brake: number };
}

/** Collects keyboard and gamepad state. Call poll() once per simulation frame. */
export class Input implements MenuControls {
  steer = 0;
  accel = 0;
  brake = 0;
  raw = { steer: 0, accel: 0, brake: 0 };

  private readonly keys = new Set<Key>();
  /** Pressed since the last poll, so taps shorter than a frame still count. */
  private readonly taps = new Set<Key>();
  private current = new Set<Key>();
  private previous = new Set<Key>();

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => {
      const key = KEYMAP[e.code];
      if (!key || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat) return;
      this.keys.add(key);
      this.taps.add(key);
    });
    target.addEventListener('keyup', (e) => {
      const key = KEYMAP[e.code];
      if (key) this.keys.delete(key);
    });
    target.addEventListener('blur', () => this.keys.clear());
  }

  poll(): void {
    const next = new Set([...this.keys, ...this.taps]);
    this.taps.clear();
    const pad = readPad(next);
    this.previous = this.current;
    this.current = next;

    const dir = (next.has('right') ? 1 : 0) - (next.has('left') ? 1 : 0);
    if (pad.steer !== 0 && dir === 0) {
      this.steer = pad.steer;
    } else {
      // Steering the other way first passes quickly through centre.
      const returning = dir === 0 || dir * this.steer < 0;
      this.steer = approach(this.steer, dir, returning ? KEY_RAMP.steerOut : KEY_RAMP.steerIn);
    }
    this.raw = {
      steer: dir || pad.steer,
      accel: next.has('accel') ? 1 : pad.accel,
      brake: next.has('brake') ? 1 : pad.brake,
    };
    this.accel = pedal(this.accel, next.has('accel'), pad.accel);
    this.brake = pedal(this.brake, next.has('brake'), pad.brake);
  }

  pressed(action: Action): boolean {
    return this.current.has(action) && !this.previous.has(action);
  }
}

/** Move `value` towards `target` by at most `step`. */
export function approach(value: number, target: number, step: number): number {
  return value < target ? Math.min(value + step, target) : Math.max(value - step, target);
}

function pedal(value: number, held: boolean, analog: number): number {
  if (!held && analog > 0) return analog;
  return approach(value, held ? 1 : 0, held ? KEY_RAMP.pedalIn : KEY_RAMP.pedalOut);
}

function readPad(into: Set<Key>): { steer: number; accel: number; brake: number } {
  const result = { steer: 0, accel: 0, brake: 0 };
  for (const pad of navigator.getGamepads?.() ?? []) {
    if (!pad) continue;
    pad.buttons.forEach((b, i) => {
      const key = PAD_BUTTONS[i];
      if (key && b.pressed) into.add(key);
    });
    const x = pad.axes[0] ?? 0;
    if (Math.abs(x) > PAD.deadzone) {
      result.steer = (Math.sign(x) * (Math.abs(x) - PAD.deadzone)) / (1 - PAD.deadzone);
    }
    result.accel = Math.max(result.accel, pad.buttons[PAD_ACCEL]?.value ?? 0);
    result.brake = Math.max(result.brake, pad.buttons[PAD_BRAKE]?.value ?? 0);
  }
  return result;
}
