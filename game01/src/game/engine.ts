import { drawScene } from "./draw";
import {
  H,
  MAX_BOMB,
  MAX_POWER,
  SCROLL,
  W,
  type Bomb,
  type Enemy,
  type EnemyBullet,
  type EnemyKind,
  type HudData,
  type InputState,
  type Island,
  type Item,
  type ItemKind,
  type Particle,
  type Player,
  type Popup,
  type Ring,
  type Shot,
} from "./types";

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export const FRUIT_COLORS: Record<EnemyKind, string[]> = {
  cherry: ["#ef233c", "#ff6b81", "#7c0a1e"],
  apple: ["#e11d48", "#fb7185", "#65a30d"],
  banana: ["#facc15", "#fde68a", "#a16207"],
  grape: ["#7e22ce", "#c084fc", "#4c1d95"],
  melon: ["#16a34a", "#ef4444", "#14532d"],
  pineapple: ["#f59e0b", "#fde047", "#15803d"],
};

const STATS: Record<EnemyKind, { hp: number; r: number; score: number; ground?: boolean }> = {
  cherry: { hp: 1, r: 15, score: 100 },
  apple: { hp: 2, r: 16, score: 150 },
  banana: { hp: 2, r: 17, score: 200 },
  grape: { hp: 4, r: 20, score: 300 },
  melon: { hp: 3, r: 18, score: 400, ground: true },
  pineapple: { hp: 120, r: 52, score: 5000 },
};

interface Group {
  alive: number;
  failed: boolean;
}

export class Game {
  player!: Player;
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  bullets: EnemyBullet[] = [];
  bombs: Bomb[] = [];
  items: Item[] = [];
  particles: Particle[] = [];
  rings: Ring[] = [];
  popups: Popup[] = [];
  islands: Island[] = [];
  groups = new Map<number, Group>();
  nextGroup = 1;

  score = 0;
  time = 0;
  loop = 0;
  scroll = 0;
  shake = 0;
  spawnTimer = 2;
  islandTimer = 0;
  nextBossAt = 75;
  boss: Enemy | null = null;
  over = false;
  overTimer = 0;
  /** 조준점 아래 지상 적이 있는지 (렌더링용) */
  sightLock = false;

  constructor() {
    this.reset();
  }

  reset() {
    this.player = {
      x: W / 2,
      y: H - 90,
      power: 1,
      bombLv: 1,
      shield: false,
      lives: 3,
      invuln: 2,
      shotCd: 0,
      podCd: 0,
      bombCd: 0,
      dead: 0,
      bank: 0,
    };
    this.enemies = [];
    this.shots = [];
    this.bullets = [];
    this.bombs = [];
    this.items = [];
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.islands = [];
    this.groups.clear();
    this.score = 0;
    this.time = 0;
    this.loop = 0;
    this.scroll = 0;
    this.shake = 0;
    this.spawnTimer = 2;
    this.islandTimer = 0;
    this.nextBossAt = 75;
    this.boss = null;
    this.over = false;
    this.overTimer = 0;
    // 시작 화면에 섬 몇 개 미리 배치
    for (let i = 0; i < 3; i++) this.spawnIsland(rand(60, H - 200), false);
  }

  get difficulty() {
    return 1 + this.time / 70 + this.loop * 0.6;
  }

  get sight() {
    return { x: this.player.x, y: this.player.y - 140 };
  }

  hud(): HudData {
    return {
      score: this.score,
      lives: this.player.lives,
      power: this.player.power,
      bombLv: this.player.bombLv,
      shield: this.player.shield,
      loop: this.loop,
      bossHp: this.boss ? this.boss.hp / this.boss.maxHp : null,
      over: this.over,
    };
  }

  // ───────────────────────── update ─────────────────────────
  update(dt: number, input: InputState) {
    this.time += dt;
    this.scroll += SCROLL * dt;
    this.shake = Math.max(0, this.shake - dt * 20);

    this.updatePlayer(dt, input);
    this.updateSpawns(dt);
    this.updateIslands(dt);
    this.updateEnemies(dt);
    this.updateShots(dt);
    this.updateBullets(dt);
    this.updateBombs(dt);
    this.updateItems(dt);
    this.updateFx(dt);
    this.collide();

    if (this.over) this.overTimer += dt;
  }

  private updatePlayer(dt: number, input: InputState) {
    const p = this.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.shotCd -= dt;
    p.podCd -= dt;
    p.bombCd -= dt;

    if (p.dead > 0) {
      p.dead -= dt;
      input.dragX = input.dragY = 0;
      if (p.dead <= 0) {
        if (p.lives <= 0) {
          this.over = true;
        } else {
          p.x = W / 2;
          p.y = H - 90;
          p.invuln = 2.5;
        }
      }
      return;
    }
    if (this.over) return;

    const speed = 260;
    let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (dx && dy) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }
    const oldX = p.x;
    p.x += dx * speed * dt + input.dragX;
    p.y += dy * speed * dt + input.dragY;
    input.dragX = input.dragY = 0;
    p.x = Math.max(22, Math.min(W - 22, p.x));
    p.y = Math.max(40, Math.min(H - 28, p.y));
    const moved = (p.x - oldX) / Math.max(dt, 0.001) / speed;
    p.bank += (Math.max(-1, Math.min(1, moved)) - p.bank) * Math.min(1, dt * 10);

    if ((input.fire || input.touching) && p.shotCd <= 0) this.fire();
    if ((input.bomb || input.touching) && p.bombCd <= 0 && this.bombs.length === 0) {
      const s = this.sight;
      // 터치 시에는 조준점 아래 지상 적이 있을 때만 자동 투하
      if (input.bomb || this.sightLock) {
        this.bombs.push({ sx: p.x, sy: p.y - 10, tx: s.x, ty: s.y, t: 0, dur: 0.42 });
        p.bombCd = 0.55;
      }
    }
  }

  private fire() {
    const p = this.player;
    const v = 720;
    const add = (ox: number, ang: number, dmg = 1, r = 4) =>
      this.shots.push({
        x: p.x + ox,
        y: p.y - 22,
        vx: Math.sin(ang) * v,
        vy: -Math.cos(ang) * v,
        r,
        dmg,
        kind: "shot",
        life: 2,
      });

    switch (p.power) {
      case 1:
        add(0, 0, 1.2, 4);
        break;
      case 2:
        add(-7, 0);
        add(7, 0);
        break;
      case 3:
        add(0, 0, 1.2, 5);
        add(-6, -0.14);
        add(6, 0.14);
        break;
      case 4:
        add(-6, 0);
        add(6, 0);
        add(-8, -0.18);
        add(8, 0.18);
        break;
      default:
        add(0, 0, 1.4, 5);
        add(-7, -0.1);
        add(7, 0.1);
        add(-9, -0.24);
        add(9, 0.24);
    }
    p.shotCd = p.power >= 3 ? 0.1 : 0.12;

    // 레벨 4+: 날개 포드 레이저 / 레벨 5: 포드 유도탄
    if (p.power >= 4 && p.podCd <= 0) {
      for (const side of [-1, 1]) {
        this.shots.push({ x: p.x + side * 27, y: p.y - 4, vx: 0, vy: -980, r: 3, dmg: 0.8, kind: "laser", life: 1 });
        if (p.power >= 5) {
          this.shots.push({
            x: p.x + side * 27,
            y: p.y,
            vx: side * 220,
            vy: -200,
            r: 5,
            dmg: 1.5,
            kind: "homing",
            life: 2.2,
          });
        }
      }
      p.podCd = p.power >= 5 ? 0.32 : 0.16;
    }
  }

  private updateSpawns(dt: number) {
    if (this.over) return;
    if (!this.boss && this.time >= this.nextBossAt) {
      this.spawnEnemy("pineapple", W / 2, -70);
      this.boss = this.enemies[this.enemies.length - 1];
      this.popups.push({ x: W / 2, y: H / 2 - 40, text: "WARNING! GIANT PINEAPPLE", t: 0, color: "#fbbf24" });
      return;
    }
    if (this.boss) {
      // 보스전 중에는 체리만 가끔
      this.spawnTimer -= dt * 0.35;
      if (this.spawnTimer <= 0) {
        this.formationCherry();
        this.spawnTimer = 3;
      }
      return;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const d = this.difficulty;
      const options: (() => void)[] = [() => this.formationCherry(), () => this.formationApple()];
      if (this.time > 12 || this.loop > 0) options.push(() => this.formationBanana());
      if (this.time > 25 || this.loop > 0) options.push(() => this.formationGrape());
      pick(options)();
      this.spawnTimer = rand(1.3, 2.3) / Math.sqrt(d);
    }
  }

  private formationCherry() {
    const g = this.newGroup(4);
    const x = rand(70, W - 70);
    const phase = rand(0, Math.PI * 2);
    for (let i = 0; i < 4; i++) {
      const e = this.spawnEnemy("cherry", x, -30 - i * 42);
      e.group = g;
      e.phase = phase + i * 0.6;
    }
  }

  private formationApple() {
    const n = Math.min(4, 1 + Math.floor(Math.random() * (1 + this.difficulty)));
    for (let i = 0; i < n; i++) this.spawnEnemy("apple", rand(40, W - 40), -30 - i * 60);
  }

  private formationBanana() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const g = this.newGroup(3);
    for (let i = 0; i < 3; i++) {
      const e = this.spawnEnemy("banana", dir > 0 ? 40 : W - 40, -30);
      e.dir = dir;
      e.t = -i * 0.35;
      e.group = g;
    }
  }

  private formationGrape() {
    const e = this.spawnEnemy("grape", rand(80, W - 80), -30);
    e.baseY = rand(90, 200);
  }

  private newGroup(n: number) {
    const id = this.nextGroup++;
    this.groups.set(id, { alive: n, failed: false });
    return id;
  }

  spawnEnemy(kind: EnemyKind, x: number, y: number): Enemy {
    const s = STATS[kind];
    const hpMul = kind === "pineapple" ? 1 + this.loop * 0.5 : 1;
    const e: Enemy = {
      kind,
      x,
      y,
      hp: s.hp * hpMul,
      maxHp: s.hp * hpMul,
      r: s.r,
      t: 0,
      ground: !!s.ground,
      fireCd: rand(0.6, 1.6),
      flash: 0,
      baseX: x,
      baseY: y,
      dir: 1,
      phase: 0,
      angle: 0,
      score: s.score,
    };
    this.enemies.push(e);
    return e;
  }

  private spawnIsland(y: number, withMelons = true) {
    const kind: Island["kind"] = Math.random() < 0.4 ? "forest" : "island";
    const isl: Island = { x: rand(50, W - 50), y, r: rand(55, 95), seed: Math.random() * 1000, kind };
    this.islands.push(isl);
    if (withMelons && (this.time > 6 || this.loop > 0)) {
      const n = Math.random() < 0.35 + this.difficulty * 0.1 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2);
        const d = rand(0, isl.r * 0.45);
        this.spawnEnemy("melon", isl.x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7);
      }
    }
  }

  private updateIslands(dt: number) {
    this.islandTimer -= dt;
    if (this.islandTimer <= 0) {
      this.spawnIsland(-110);
      this.islandTimer = rand(3.2, 5.5);
    }
    for (const i of this.islands) i.y += SCROLL * dt;
    this.islands = this.islands.filter((i) => i.y - i.r < H + 40);
  }

  private aimAt(x: number, y: number, speed: number, spread = 0) {
    const p = this.player;
    const a = Math.atan2(p.y - y, p.x - x) + spread;
    this.bullets.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 4 });
  }

  private updateEnemies(dt: number) {
    const d = this.difficulty;
    const bspd = 150 * Math.pow(d, 0.35);
    const p = this.player;
    const canShoot = p.dead <= 0 && !this.over;

    for (const e of this.enemies) {
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt);
      if (e.t < 0) continue; // 편대 등장 지연

      switch (e.kind) {
        case "cherry":
          e.y += 125 * dt;
          e.x = e.baseX + Math.sin(e.t * 3 + e.phase) * 55;
          e.angle = Math.cos(e.t * 3 + e.phase) * 0.35;
          break;
        case "apple":
          e.y += 105 * dt;
          e.angle = Math.sin(e.t * 4) * 0.12;
          e.fireCd -= dt;
          if (canShoot && e.fireCd <= 0 && e.y > 20 && e.y < H * 0.6) {
            this.aimAt(e.x, e.y + 8, bspd);
            e.fireCd = 1.8 / Math.sqrt(d);
          }
          break;
        case "banana":
          e.y = -30 + 360 * Math.sin(e.t * 0.85);
          e.x = e.baseX + e.dir * e.t * 115;
          e.angle += dt * 9;
          if (e.t > 2 && e.y < -40) e.dead = true;
          break;
        case "grape": {
          if (e.t < 4.8) {
            e.y += (e.baseY - e.y) * Math.min(1, dt * 2.2);
            e.fireCd -= dt;
            if (canShoot && e.fireCd <= 0 && e.t > 1) {
              for (let k = -2; k <= 2; k++) this.aimAt(e.x, e.y + 10, bspd * 0.85, k * 0.22);
              e.fireCd = 1.4;
            }
          } else {
            e.y += 120 * dt;
          }
          e.angle = Math.sin(e.t * 2) * 0.15;
          break;
        }
        case "melon":
          e.y += SCROLL * dt;
          e.angle = Math.atan2(p.y - e.y, p.x - e.x) + Math.PI / 2;
          e.fireCd -= dt;
          if (canShoot && e.fireCd <= 0 && e.y > 20 && e.y < H - 140) {
            this.aimAt(e.x, e.y, bspd * 0.9);
            e.fireCd = 2.3 / Math.sqrt(d);
          }
          break;
        case "pineapple": {
          if (e.y < 125) e.y += 45 * dt;
          else {
            e.x = W / 2 + Math.sin((e.t - 2) * 0.6) * 150;
            e.fireCd -= dt;
            if (canShoot && e.fireCd <= 0) {
              const step = Math.floor(e.t * 10) % 3;
              if (step === 0) {
                const n = 14 + this.loop * 4;
                const off = e.t;
                for (let k = 0; k < n; k++) {
                  const a = off + (k / n) * Math.PI * 2;
                  this.bullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * bspd * 0.7, vy: Math.sin(a) * bspd * 0.7, r: 5 });
                }
              } else {
                for (let k = -1; k <= 1; k++) this.aimAt(e.x, e.y + 40, bspd * 1.1, k * 0.15);
              }
              e.fireCd = e.hp / e.maxHp < 0.5 ? 0.7 : 1.0;
            }
          }
          e.angle = Math.sin(e.t * 1.5) * 0.06;
          break;
        }
      }

      const out = e.y > H + 50 || e.x < -60 || e.x > W + 60;
      if (out && e.t > 0.5 && e.kind !== "pineapple") {
        e.dead = true;
        if (e.group) {
          const g = this.groups.get(e.group);
          if (g) g.failed = true;
        }
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  private updateShots(dt: number) {
    for (const s of this.shots) {
      s.life -= dt;
      if (s.kind === "homing") {
        let best: Enemy | null = null;
        let bd = Infinity;
        for (const e of this.enemies) {
          if (e.ground || e.t < 0 || e.y < -20) continue;
          const dd = (e.x - s.x) ** 2 + (e.y - s.y) ** 2;
          if (dd < bd) {
            bd = dd;
            best = e;
          }
        }
        const speed = 520;
        let tx = s.vx;
        let ty = s.vy - 30;
        if (best) {
          tx = best.x - s.x;
          ty = best.y - s.y;
        }
        const len = Math.hypot(tx, ty) || 1;
        s.vx += ((tx / len) * speed - s.vx) * Math.min(1, dt * 6);
        s.vy += ((ty / len) * speed - s.vy) * Math.min(1, dt * 6);
        if (Math.random() < 0.6)
          this.particles.push({ x: s.x, y: s.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.3, max: 0.3, color: "#fda4af", size: 2.5 });
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    this.shots = this.shots.filter((s) => s.life > 0 && s.y > -30 && s.x > -30 && s.x < W + 30 && s.y < H + 30);
  }

  private updateBullets(dt: number) {
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.bullets = this.bullets.filter((b) => b.x > -20 && b.x < W + 20 && b.y > -20 && b.y < H + 20);
  }

  private updateBombs(dt: number) {
    const s = this.sight;
    this.sightLock = this.enemies.some((e) => e.ground && Math.hypot(e.x - s.x, e.y - s.y) < e.r + 10);

    for (const b of this.bombs) {
      b.t += dt;
      b.ty += SCROLL * dt;
      if (b.t >= b.dur) {
        const radius = 22 + this.player.bombLv * 14;
        this.rings.push({ x: b.tx, y: b.ty, t: 0, max: 0.45, r: radius, color: "#fb923c" });
        this.burst(b.tx, b.ty, ["#fdba74", "#f97316", "#fef08a"], 16, 160);
        for (const e of this.enemies) {
          if (e.ground && Math.hypot(e.x - b.tx, e.y - b.ty) < radius + e.r * 0.6) this.damage(e, 3);
        }
      }
    }
    this.bombs = this.bombs.filter((b) => b.t < b.dur);
  }

  private updateItems(dt: number) {
    for (const it of this.items) {
      it.t += dt;
      it.y += 60 * dt;
      it.x = it.baseX + Math.sin(it.t * 2.5) * 18;
    }
    this.items = this.items.filter((it) => it.y < H + 30);
  }

  private updateFx(dt: number) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy = p.vy * 0.96 + 30 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < r.max);
    for (const p of this.popups) {
      p.t += dt;
      p.y -= 30 * dt;
    }
    this.popups = this.popups.filter((p) => p.t < (p.text.length > 12 ? 2.5 : 1));
  }

  // ───────────────────────── collisions ─────────────────────────
  private collide() {
    // 플레이어 샷 → 공중 적
    for (const s of this.shots) {
      for (const e of this.enemies) {
        if (e.ground || e.dead || e.t < 0) continue;
        if ((e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (e.r + s.r) ** 2) {
          s.life = 0;
          this.damage(e, s.dmg);
          this.particles.push({ x: s.x, y: s.y, vx: rand(-60, 60), vy: rand(-80, 0), life: 0.2, max: 0.2, color: "#fff", size: 2 });
          break;
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    this.enemies = this.enemies.filter((e) => !e.dead || e.kind === "pineapple");
    if (this.boss?.dead) {
      this.enemies = this.enemies.filter((e) => e !== this.boss);
      this.boss = null;
    }

    const p = this.player;
    if (p.dead > 0 || this.over) return;

    // 아이템 획득
    for (const it of this.items) {
      if ((it.x - p.x) ** 2 + (it.y - p.y) ** 2 < 26 ** 2) {
        it.y = H + 100;
        this.collect(it.kind, it.x, it.y);
      }
    }

    if (p.invuln > 0) return;
    const hr = 5;
    for (const b of this.bullets) {
      if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < (b.r + hr) ** 2) {
        b.x = -999;
        this.hitPlayer();
        return;
      }
    }
    for (const e of this.enemies) {
      if (e.ground || e.t < 0) continue;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (e.r * 0.8 + hr) ** 2) {
        if (e.kind !== "pineapple") this.damage(e, 99);
        this.hitPlayer();
        return;
      }
    }
  }

  private collect(kind: ItemKind, x: number, y: number) {
    const p = this.player;
    let text = "";
    let color = "#fff";
    switch (kind) {
      case "P":
        if (p.power < MAX_POWER) {
          p.power++;
          text = p.power === MAX_POWER ? "MAX POWER!" : `POWER UP Lv${p.power}`;
        } else {
          this.score += 500;
          text = "+500";
        }
        color = "#38bdf8";
        this.rings.push({ x: p.x, y: p.y, t: 0, max: 0.5, r: 50, color: "#38bdf8" });
        break;
      case "B":
        if (p.bombLv < MAX_BOMB) {
          p.bombLv++;
          text = `BOMB Lv${p.bombLv}`;
        } else {
          this.score += 500;
          text = "+500";
        }
        color = "#fb923c";
        break;
      case "S":
        p.shield = true;
        text = "SHIELD";
        color = "#4ade80";
        this.rings.push({ x: p.x, y: p.y, t: 0, max: 0.5, r: 40, color: "#4ade80" });
        break;
      case "star":
        this.score += 1000;
        text = "+1000";
        color = "#fde047";
        break;
    }
    this.popups.push({ x, y: Math.min(y, p.y) - 20, text, t: 0, color });
    this.burst(p.x, p.y, [color, "#ffffff"], 10, 120);
  }

  private hitPlayer() {
    const p = this.player;
    if (p.shield) {
      p.shield = false;
      p.invuln = 1.2;
      this.rings.push({ x: p.x, y: p.y, t: 0, max: 0.5, r: 60, color: "#4ade80" });
      this.popups.push({ x: p.x, y: p.y - 30, text: "SHIELD BREAK", t: 0, color: "#4ade80" });
      this.bullets = this.bullets.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) > 80);
      return;
    }
    p.lives--;
    p.power = Math.max(1, p.power - 1);
    p.dead = 1.4;
    this.shake = 10;
    this.burst(p.x, p.y, ["#e0e7ff", "#818cf8", "#f97316", "#fde047"], 40, 260);
    this.rings.push({ x: p.x, y: p.y, t: 0, max: 0.7, r: 70, color: "#f97316" });
    this.bullets = [];
  }

  private damage(e: Enemy, dmg: number) {
    if (e.dead) return;
    e.hp -= dmg;
    e.flash = 0.06;
    if (e.hp > 0) return;
    e.dead = true;
    this.score += e.score;
    this.popups.push({ x: e.x, y: e.y, text: `${e.score}`, t: 0, color: "#fef9c3" });
    const cols = FRUIT_COLORS[e.kind];

    if (e.kind === "pineapple") {
      this.shake = 16;
      for (let i = 0; i < 6; i++) this.burst(e.x + rand(-50, 50), e.y + rand(-50, 50), cols, 25, 280);
      this.rings.push({ x: e.x, y: e.y, t: 0, max: 1, r: 160, color: "#fde047" });
      (["P", "P", "S", "B", "star"] as ItemKind[]).forEach((k, i) => this.dropItem(k, e.x - 60 + i * 30, e.y));
      this.bullets = [];
      this.loop++;
      this.nextBossAt = this.time + 80;
      this.popups.push({ x: W / 2, y: H / 2, text: `STAGE CLEAR! LOOP ${this.loop + 1}`, t: 0, color: "#a7f3d0" });
      return;
    }

    this.burst(e.x, e.y, cols, 14, 170);
    this.rings.push({ x: e.x, y: e.y, t: 0, max: 0.3, r: e.r * 1.8, color: cols[1] });

    // 편대 전멸 → 파워업 확정 드롭
    let dropped = false;
    if (e.group) {
      const g = this.groups.get(e.group);
      if (g) {
        g.alive--;
        if (g.alive <= 0) {
          if (!g.failed) {
            this.dropItem("P", e.x, e.y);
            dropped = true;
          }
          this.groups.delete(e.group);
        }
      }
    }
    if (!dropped) {
      const chance = e.kind === "grape" ? 0.45 : e.kind === "melon" ? 0.25 : 0.12;
      if (Math.random() < chance) {
        const r = Math.random();
        const kind: ItemKind = r < 0.45 ? "P" : r < 0.6 ? "B" : r < 0.75 ? "S" : "star";
        this.dropItem(kind, e.x, e.y);
      }
    }
  }

  private dropItem(kind: ItemKind, x: number, y: number) {
    this.items.push({ kind, x, y, t: 0, baseX: Math.max(30, Math.min(W - 30, x)) });
  }

  private burst(x: number, y: number, colors: string[], n: number, spd: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = rand(spd * 0.3, spd);
      const life = rand(0.35, 0.8);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color: pick(colors), size: rand(2, 4.5) });
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawScene(ctx, this);
  }
}
