import type { Game } from "./engine";
import { H, W, type Enemy, type Island, type Item, type Player } from "./types";

type Ctx = CanvasRenderingContext2D;

// 시드 기반 의사 난수 (섬 모양을 프레임마다 동일하게)
function srand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function drawScene(ctx: Ctx, g: Game) {
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);

  drawOcean(ctx, g);
  for (const isl of g.islands) drawIsland(ctx, isl);
  for (const e of g.enemies) if (e.ground) drawEnemy(ctx, e);

  // 그림자 (공중 적 + 플레이어)
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  for (const e of g.enemies) {
    if (e.ground || e.t < 0) continue;
    ctx.beginPath();
    ctx.ellipse(e.x + 14, e.y + 22, e.r * 0.8, e.r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBombs(ctx, g);
  if (g.player.dead <= 0 && !g.over) drawSight(ctx, g);
  for (const it of g.items) drawItem(ctx, it);
  for (const e of g.enemies) if (!e.ground && e.t >= 0) drawEnemy(ctx, e);
  drawShots(ctx, g);
  if (!g.over) drawPlayer(ctx, g.player, g.time);
  drawBullets(ctx, g);
  drawFx(ctx, g);
  if (g.boss) drawBossBar(ctx, g.boss);

  ctx.restore();
}

// ───────────────────────── background ─────────────────────────
function drawOcean(ctx: Ctx, g: Game) {
  const grd = ctx.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "#0b2a4a");
  grd.addColorStop(1, "#0e4d73");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, W, H);

  // 물결 반짝임
  ctx.strokeStyle = "rgba(186,230,253,0.13)";
  ctx.lineWidth = 2;
  const spacing = 48;
  const off = g.scroll % spacing;
  for (let row = -1; row < H / spacing + 1; row++) {
    const y = row * spacing + off;
    const rowId = Math.floor((g.scroll - off) / spacing) - row;
    const r = srand(Math.abs(rowId) * 17 + 3);
    for (let k = 0; k < 4; k++) {
      const x = r() * W;
      const w = 10 + r() * 22;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
      ctx.stroke();
    }
  }
}

function blob(ctx: Ctx, x: number, y: number, r: number, seed: number, pts = 14) {
  const rnd = srand(seed);
  const radii = Array.from({ length: pts }, () => r * (0.75 + rnd() * 0.35));
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const a0 = (i / pts) * Math.PI * 2;
    const r0 = radii[i % pts];
    const px = x + Math.cos(a0) * r0;
    const py = y + Math.sin(a0) * r0 * 0.8;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.quadraticCurveTo(x + Math.cos(a0 - 0.2) * r0 * 1.02, y + Math.sin(a0 - 0.2) * r0 * 0.82, px, py);
  }
  ctx.closePath();
}

function drawIsland(ctx: Ctx, isl: Island) {
  // 얕은 물
  ctx.fillStyle = "rgba(94,234,212,0.25)";
  blob(ctx, isl.x, isl.y, isl.r * 1.18, isl.seed);
  ctx.fill();
  // 모래
  ctx.fillStyle = "#e9d8a6";
  blob(ctx, isl.x, isl.y, isl.r, isl.seed);
  ctx.fill();
  // 풀
  ctx.fillStyle = isl.kind === "forest" ? "#2f6f3a" : "#5c9e4a";
  blob(ctx, isl.x, isl.y, isl.r * 0.82, isl.seed + 1);
  ctx.fill();

  const rnd = srand(isl.seed + 7);
  const trees = isl.kind === "forest" ? 14 : 5;
  for (let i = 0; i < trees; i++) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * isl.r * 0.62;
    const tx = isl.x + Math.cos(a) * d;
    const ty = isl.y + Math.sin(a) * d * 0.8;
    const tr = 6 + rnd() * 6;
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    ctx.arc(tx + 3, ty + 3, tr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isl.kind === "forest" ? "#1f5130" : "#3f7d36";
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.arc(tx - tr * 0.3, ty - tr * 0.3, tr * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ───────────────────────── player ─────────────────────────
export function drawPlayer(ctx: Ctx, p: Player, time: number) {
  if (p.dead > 0) return;
  if (p.invuln > 0 && Math.floor(time * 20) % 2 === 0) return;

  ctx.save();
  ctx.translate(p.x, p.y);

  // 그림자
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(18, 30, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const sx = 1 - Math.abs(p.bank) * 0.18; // 기울면 좌우가 살짝 좁아짐
  ctx.scale(sx, 1);

  // 엔진 화염
  const flick = 0.75 + Math.random() * 0.5;
  for (const ex of [-5, 5]) {
    const len = 18 * flick + (p.power - 1) * 2;
    const fg = ctx.createLinearGradient(0, 14, 0, 14 + len);
    fg.addColorStop(0, "rgba(255,255,255,0.95)");
    fg.addColorStop(0.3, "rgba(56,189,248,0.9)");
    fg.addColorStop(1, "rgba(99,102,241,0)");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(ex - 3.5, 14);
    ctx.quadraticCurveTo(ex, 14 + len * 1.1, ex + 3.5, 14);
    ctx.fill();
  }

  // 레벨에 따른 발광
  ctx.shadowColor = p.power >= 3 ? "#38bdf8" : "transparent";
  ctx.shadowBlur = p.power >= 3 ? 8 + p.power * 2 : 0;

  // 주 날개 (델타익)
  const wing = ctx.createLinearGradient(-26, 0, 26, 0);
  wing.addColorStop(0, "#3730a3");
  wing.addColorStop(0.35, "#818cf8");
  wing.addColorStop(0.5, "#c7d2fe");
  wing.addColorStop(0.65, "#818cf8");
  wing.addColorStop(1, "#3730a3");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-25, 11);
  ctx.lineTo(-24, 16);
  ctx.lineTo(-6, 12);
  ctx.lineTo(6, 12);
  ctx.lineTo(24, 16);
  ctx.lineTo(25, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // 날개 끝 레드 스트라이프
  ctx.fillStyle = "#f43f5e";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 25, 11);
    ctx.lineTo(s * 24, 16);
    ctx.lineTo(s * 19, 15);
    ctx.lineTo(s * 20, 7.5);
    ctx.closePath();
    ctx.fill();
  }

  // 꼬리 날개
  ctx.fillStyle = "#4338ca";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 4, 8);
    ctx.lineTo(s * 12, 20);
    ctx.lineTo(s * 4, 17);
    ctx.closePath();
    ctx.fill();
  }

  // 카나드
  ctx.fillStyle = "#6366f1";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 4, -12);
    ctx.lineTo(s * 11, -5);
    ctx.lineTo(s * 4, -6);
    ctx.closePath();
    ctx.fill();
  }

  // 동체
  const body = ctx.createLinearGradient(-6, 0, 6, 0);
  body.addColorStop(0, "#64748b");
  body.addColorStop(0.5, "#f1f5f9");
  body.addColorStop(1, "#64748b");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.quadraticCurveTo(6, -14, 6, -2);
  ctx.lineTo(6.5, 15);
  ctx.lineTo(-6.5, 15);
  ctx.lineTo(-6, -2);
  ctx.quadraticCurveTo(-6, -14, 0, -27);
  ctx.fill();

  // 노즈 콘
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.quadraticCurveTo(2.6, -22, 2.4, -19);
  ctx.lineTo(-2.4, -19);
  ctx.quadraticCurveTo(-2.6, -22, 0, -27);
  ctx.fill();

  // 엔진 노즐
  ctx.fillStyle = "#334155";
  ctx.fillRect(-8, 12, 6, 4);
  ctx.fillRect(2, 12, 6, 4);

  // 조종석
  const glass = ctx.createLinearGradient(0, -16, 0, -2);
  glass.addColorStop(0, "#a5f3fc");
  glass.addColorStop(0.5, "#0891b2");
  glass.addColorStop(1, "#164e63");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -9, 3.4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.beginPath();
  ctx.ellipse(-1, -12, 1, 2.6, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // 레벨 2+: 날개 위 발광 라인
  if (p.power >= 2) {
    ctx.strokeStyle = "rgba(56,189,248,0.9)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.lineTo(-20, 12);
    ctx.moveTo(6, 2);
    ctx.lineTo(20, 12);
    ctx.stroke();
  }

  // 레벨 4+: 날개 끝 포드
  if (p.power >= 4) {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 27, 4);
      ctx.shadowColor = p.power >= 5 ? "#f472b6" : "#22d3ee";
      ctx.shadowBlur = 12;
      const pod = ctx.createLinearGradient(-3, 0, 3, 0);
      pod.addColorStop(0, "#475569");
      pod.addColorStop(0.5, "#e2e8f0");
      pod.addColorStop(1, "#475569");
      ctx.fillStyle = pod;
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.power >= 5 ? "#f472b6" : "#22d3ee";
      ctx.beginPath();
      ctx.arc(0, -7, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();

  // 실드
  if (p.shield) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const pulse = 1 + Math.sin(time * 6) * 0.05;
    const sg = ctx.createRadialGradient(0, 0, 18, 0, 0, 36 * pulse);
    sg.addColorStop(0, "rgba(74,222,128,0)");
    sg.addColorStop(1, "rgba(74,222,128,0.35)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, 36 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(134,239,172,0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -time * 40;
    ctx.beginPath();
    ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

// ───────────────────────── fruit enemies ─────────────────────────
function shine(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx: Ctx, x: number, y: number, size: number, rot: number, color = "#22c55e") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 0.6, -size * 0.5, size, 0);
  ctx.quadraticCurveTo(size * 0.6, size * 0.5, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size * 0.85, 0);
  ctx.stroke();
  ctx.restore();
}

function angryEyes(ctx: Ctx, y: number, gap: number, s: number) {
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(side * gap, y, s, s * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(side * gap, y + s * 0.25, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#111";
    ctx.lineWidth = Math.max(1.5, s * 0.4);
    ctx.beginPath();
    ctx.moveTo(side * (gap + s * 1.1), y - s * 1.4);
    ctx.lineTo(side * (gap - s * 0.9), y - s * 0.7);
    ctx.stroke();
  }
}

function drawEnemy(ctx: Ctx, e: Enemy) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  if (e.flash > 0) ctx.filter = "brightness(2.2)";
  switch (e.kind) {
    case "cherry":
      drawCherry(ctx);
      break;
    case "apple":
      drawApple(ctx);
      break;
    case "banana":
      drawBanana(ctx);
      break;
    case "grape":
      drawGrape(ctx);
      break;
    case "melon":
      drawMelon(ctx);
      break;
    case "pineapple":
      drawPineapple(ctx, e);
      break;
  }
  ctx.restore();
}

function drawCherry(ctx: Ctx) {
  ctx.strokeStyle = "#15803d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, 3);
  ctx.quadraticCurveTo(-4, -10, 1, -15);
  ctx.moveTo(7, 3);
  ctx.quadraticCurveTo(5, -9, 1, -15);
  ctx.stroke();
  leaf(ctx, 1, -15, 10, -0.4);
  for (const s of [-1, 1]) {
    const cg = ctx.createRadialGradient(s * 7 - 2, 4, 1, s * 7, 7, 8);
    cg.addColorStop(0, "#ff5c75");
    cg.addColorStop(0.7, "#d90429");
    cg.addColorStop(1, "#7c0a1e");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(s * 7, 7, 7.5, 0, Math.PI * 2);
    ctx.fill();
    shine(ctx, s * 7 - 3, 4, 1.6, 2.6);
  }
}

function drawApple(ctx: Ctx) {
  const ag = ctx.createRadialGradient(-5, -4, 2, 0, 2, 18);
  ag.addColorStop(0, "#fb7185");
  ag.addColorStop(0.6, "#e11d48");
  ag.addColorStop(1, "#881337");
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.bezierCurveTo(8, -17, 19, -9, 16, 4);
  ctx.bezierCurveTo(14, 14, 6, 18, 0, 14);
  ctx.bezierCurveTo(-6, 18, -14, 14, -16, 4);
  ctx.bezierCurveTo(-19, -9, -8, -17, 0, -9);
  ctx.fill();
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.quadraticCurveTo(1, -15, 3, -18);
  ctx.stroke();
  leaf(ctx, 2, -15, 11, -0.5, "#65a30d");
  shine(ctx, -8, -4, 2.5, 4.5);
  angryEyes(ctx, 2, 5, 2.6);
}

function drawBanana(ctx: Ctx) {
  ctx.fillStyle = "#facc15";
  ctx.strokeStyle = "#a16207";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -10, 22, Math.PI * 0.2, Math.PI * 0.8);
  ctx.arc(0, -22, 26, Math.PI * 0.75, Math.PI * 0.25, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(0, -12, 18, Math.PI * 0.3, Math.PI * 0.7);
  ctx.arc(0, -16, 18, Math.PI * 0.68, Math.PI * 0.32, true);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#713f12";
  for (const s of [-1, 1]) {
    const a = s > 0 ? Math.PI * 0.22 : Math.PI * 0.78;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 23, -12 + Math.sin(a) * 23, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrape(ctx: Ctx) {
  ctx.strokeStyle = "#4d7c0f";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, -24);
  ctx.stroke();
  leaf(ctx, 0, -21, 14, -0.3, "#4ade80");
  const pos = [
    [-12, -10], [0, -12], [12, -10],
    [-6, 0], [6, 0], [-14, 2], [14, 2],
    [0, 10], [-8, 11], [8, 11],
    [0, 20],
  ];
  for (const [x, y] of pos) {
    const gg = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 7);
    gg.addColorStop(0, "#d8b4fe");
    gg.addColorStop(0.6, "#7e22ce");
    gg.addColorStop(1, "#3b0764");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  angryEyes(ctx, 0, 5, 2.4);
}

function drawMelon(ctx: Ctx) {
  // 지상 포대: 수박 본체 + 잘린 단면(포구)이 플레이어를 향함
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.arc(3, 4, 19, 0, Math.PI * 2);
  ctx.fill();
  const mg = ctx.createRadialGradient(-5, -5, 2, 0, 0, 19);
  mg.addColorStop(0, "#4ade80");
  mg.addColorStop(1, "#14532d");
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#052e16";
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 6, -17);
    ctx.quadraticCurveTo(i * 9 + 3, 0, i * 6, 17);
    ctx.stroke();
  }
  // 단면
  ctx.fillStyle = "#f0fdf4";
  ctx.beginPath();
  ctx.ellipse(0, -6, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.ellipse(0, -6, 9, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#111";
  for (const [x, y] of [[-4, -8], [3, -9], [0, -4], [5, -4], [-5, -3]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 1, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // 포신
  ctx.fillStyle = "#166534";
  ctx.fillRect(-3, -24, 6, 10);
  ctx.fillStyle = "#052e16";
  ctx.fillRect(-3, -25, 6, 3);
}

function drawPineapple(ctx: Ctx, e: Enemy) {
  const t = e.t;
  // 왕관 잎
  for (let i = -3; i <= 3; i++) {
    ctx.save();
    ctx.translate(i * 6, -44);
    ctx.rotate(i * 0.28 + Math.sin(t * 3 + i) * 0.05);
    const lg = ctx.createLinearGradient(0, 0, 0, -40);
    lg.addColorStop(0, "#15803d");
    lg.addColorStop(1, "#86efac");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-3, -22, 0, -40 + Math.abs(i) * 5);
    ctx.quadraticCurveTo(3, -22, 6, 0);
    ctx.fill();
    ctx.restore();
  }
  // 몸통
  const bg = ctx.createRadialGradient(-15, -15, 5, 0, 0, 60);
  bg.addColorStop(0, "#fde047");
  bg.addColorStop(0.6, "#f59e0b");
  bg.addColorStop(1, "#92400e");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 50, 0, 0, Math.PI * 2);
  ctx.fill();
  // 다이아몬드 패턴
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(120,53,15,0.55)";
  ctx.lineWidth = 2;
  for (let k = -8; k <= 8; k++) {
    ctx.beginPath();
    ctx.moveTo(k * 12 - 60, -60);
    ctx.lineTo(k * 12 + 60, 60);
    ctx.moveTo(k * 12 + 60, -60);
    ctx.lineTo(k * 12 - 60, 60);
    ctx.stroke();
  }
  ctx.fillStyle = "#78350f";
  for (let yy = -48; yy <= 48; yy += 12) {
    for (let xx = -48; xx <= 48; xx += 12) {
      ctx.beginPath();
      ctx.arc(xx + ((yy / 12) % 2 ? 6 : 0), yy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  shine(ctx, -20, -20, 6, 12);
  // 얼굴
  angryEyes(ctx, -6, 14, 6.5);
  ctx.fillStyle = "#450a0a";
  ctx.beginPath();
  ctx.ellipse(0, 18, 12, 6 + Math.abs(Math.sin(t * 4)) * 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillRect(-8, 13, 4, 4);
  ctx.fillRect(4, 13, 4, 4);
  // 포구
  ctx.fillStyle = "#334155";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 40, 12, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(s * 40, 18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#334155";
  }
}

// ───────────────────────── items / shots / fx ─────────────────────────
const ITEM_STYLE = {
  P: { c1: "#38bdf8", c2: "#0c4a6e", label: "P" },
  B: { c1: "#fb923c", c2: "#7c2d12", label: "B" },
  S: { c1: "#4ade80", c2: "#14532d", label: "S" },
  star: { c1: "#fde047", c2: "#a16207", label: "" },
} as const;

function drawItem(ctx: Ctx, it: Item) {
  const st = ITEM_STYLE[it.kind];
  ctx.save();
  ctx.translate(it.x, it.y);
  const pulse = 1 + Math.sin(it.t * 8) * 0.08;
  ctx.scale(pulse, pulse);
  ctx.shadowColor = st.c1;
  ctx.shadowBlur = 16;
  if (it.kind === "star") {
    ctx.rotate(it.t * 2);
    ctx.fillStyle = st.c1;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6 : 14;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    const g = ctx.createLinearGradient(0, -12, 0, 12);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, st.c1);
    g.addColorStop(1, st.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-13, -11, 26, 22, 11);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(st.label, 0, 1);
  }
  ctx.restore();
}

function drawShots(ctx: Ctx, g: Game) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const s of g.shots) {
    if (s.kind === "laser") {
      ctx.fillStyle = "rgba(34,211,238,0.9)";
      ctx.fillRect(s.x - 1.5, s.y - 14, 3, 22);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(s.x - 0.6, s.y - 12, 1.2, 18);
    } else if (s.kind === "homing") {
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const a = Math.atan2(s.vy, s.vx) + Math.PI / 2;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(a);
      const sg = ctx.createLinearGradient(0, -12, 0, 10);
      sg.addColorStop(0, "#ffffff");
      sg.addColorStop(0.4, "#fde047");
      sg.addColorStop(1, "rgba(251,146,60,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.r * 0.75, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawBullets(ctx: Ctx, g: Game) {
  for (const b of g.bullets) {
    const bg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r + 3);
    bg.addColorStop(0, "#ffffff");
    bg.addColorStop(0.45, "#f0abfc");
    bg.addColorStop(1, "rgba(217,70,239,0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSight(ctx: Ctx, g: Game) {
  const s = g.sight;
  const lock = g.sightLock;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.strokeStyle = lock ? "rgba(248,113,113,0.95)" : "rgba(226,232,240,0.55)";
  ctx.lineWidth = lock ? 2 : 1.5;
  ctx.rotate(lock ? g.time * 3 : 0);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBombs(ctx: Ctx, g: Game) {
  for (const b of g.bombs) {
    const k = b.t / b.dur;
    const x = b.sx + (b.tx - b.sx) * k;
    const y = b.sy + (b.ty - b.sy) * k;
    const r = 6 - k * 3;
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff7ed";
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFx(ctx: Ctx, g: Game) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of g.rings) {
    const k = r.t / r.max;
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = 1 - k;
    ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r * (0.3 + k * 0.7), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const p of g.popups) {
    const big = p.text.length > 12;
    const life = big ? 2.5 : 1;
    ctx.globalAlpha = Math.max(0, 1 - p.t / life);
    ctx.font = `800 ${big ? 22 : 13}px system-ui, sans-serif`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

function drawBossBar(ctx: Ctx, boss: Enemy) {
  const w = W - 80;
  const k = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(40, 84, w, 8);
  const bg = ctx.createLinearGradient(40, 0, 40 + w, 0);
  bg.addColorStop(0, "#f59e0b");
  bg.addColorStop(1, "#ef4444");
  ctx.fillStyle = bg;
  ctx.fillRect(40, 84, w * k, 8);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.strokeRect(40, 84, w, 8);
}
