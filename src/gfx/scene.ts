import type { Placed } from '../road/road';
import type { Sprite } from './bitmap';
import type { Framebuffer } from './framebuffer';

/** A sprite standing on or beside the road. */
export interface SceneSprite {
  /** Distance along the road, which decides what covers what. */
  z: number;
  sprite: Sprite;
  at: Placed;
  /** u per sprite pixel. */
  size: number;
  flip: boolean;
  /** Sprite pixels below the ground point, for things drawn around their middle. */
  drop?: number;
}

/** Sprites on screen at once, like the original hardware. The nearest ones win. */
const MAX_SPRITES = 128;

export function byDistance(sprites: SceneSprite[]): SceneSprite[] {
  return sprites.sort((a, b) => a.z - b.z).slice(0, MAX_SPRITES);
}

/** Draw sprites that are sorted near to far, starting with the farthest. */
export function drawScene(fb: Framebuffer, sprites: readonly SceneSprite[]): void {
  for (let i = sprites.length - 1; i >= 0; i--) {
    const { sprite, at, size, flip, drop = 0 } = sprites[i];
    const scale = at.scale * size;
    fb.sprite(sprite, at.x, at.y + drop * scale, scale, flip, at.clip);
  }
}
