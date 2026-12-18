export const W = 480;
export const H = 640;
/** 지상(섬, 수박 포대)이 흐르는 속도 px/s */
export const SCROLL = 55;
export const MAX_POWER = 5;
export const MAX_BOMB = 3;

export type EnemyKind = "cherry" | "apple" | "banana" | "grape" | "melon" | "pineapple";
export type ItemKind = "P" | "B" | "S" | "star";

export interface Player {
  x: number;
  y: number;
  power: number;
  bombLv: number;
  shield: boolean;
  lives: number;
  invuln: number;
  shotCd: number;
  podCd: number;
  bombCd: number;
  dead: number; // >0 이면 사망 후 재등장 대기
  bank: number; // 좌우 기울기 -1..1
}

export interface Enemy {
  kind: EnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  r: number;
  t: number;
  ground: boolean;
  fireCd: number;
  flash: number;
  baseX: number;
  baseY: number;
  dir: number;
  phase: number;
  angle: number;
  score: number;
  group?: number;
  dead?: boolean;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  kind: "shot" | "laser" | "homing";
  life: number;
}

export interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export interface Bomb {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
}

export interface Item {
  kind: ItemKind;
  x: number;
  y: number;
  t: number;
  baseX: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

export interface Ring {
  x: number;
  y: number;
  t: number;
  max: number;
  r: number;
  color: string;
}

export interface Popup {
  x: number;
  y: number;
  text: string;
  t: number;
  color: string;
}

export interface Island {
  x: number;
  y: number;
  r: number;
  seed: number;
  kind: "island" | "forest";
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  bomb: boolean;
  /** 터치 드래그 이동량 (게임 좌표) — 엔진이 매 프레임 소비 */
  dragX: number;
  dragY: number;
  touching: boolean;
}

export interface HudData {
  score: number;
  lives: number;
  power: number;
  bombLv: number;
  shield: boolean;
  loop: number;
  bossHp: number | null;
  over: boolean;
}
