"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bomb, Heart, Pause, Play, RotateCcw, Shield, Volume2, VolumeX, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Game, shotCount } from "@/game/engine";
import { Sfx } from "@/game/sound";
import { H, MAX_BOMB, MAX_POWER, SCROLL, W, type HudData, type InputState } from "@/game/types";

type Status = "title" | "playing" | "paused" | "over";
const HI_KEY = "fruit-strike-hiscore";
const MUTE_KEY = "fruit-strike-muted";
const STEP = 1 / 60;

const emptyInput = (): InputState => ({
  left: false,
  right: false,
  up: false,
  down: false,
  fire: false,
  bomb: false,
  dragX: 0,
  dragY: 0,
  touching: false,
});

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const inputRef = useRef<InputState>(emptyInput());
  const statusRef = useRef<Status>("title");
  const pointerRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const sfxRef = useRef<Sfx>(new Sfx());

  const [status, setStatusState] = useState<Status>("title");
  const [hud, setHud] = useState<HudData | null>(null);
  const [hi, setHi] = useState(0);
  const [muted, setMuted] = useState(false);

  const setStatus = useCallback((s: Status) => {
    statusRef.current = s;
    setStatusState(s);
  }, []);

  const start = useCallback(() => {
    // 브라우저 정책상 오디오는 사용자 입력 시점에 켜야 함
    sfxRef.current.unlock();
    sfxRef.current.play("start");
    gameRef.current?.reset();
    inputRef.current = emptyInput();
    setStatus("playing");
  }, [setStatus]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      sfxRef.current.setMuted(next);
      localStorage.setItem(MUTE_KEY, next ? "1" : "0");
      if (!next) sfxRef.current.unlock();
      return next;
    });
  }, []);

  const togglePause = useCallback(() => {
    if (statusRef.current === "playing") setStatus("paused");
    else if (statusRef.current === "paused") setStatus("playing");
  }, [setStatus]);

  // 최고 점수 로드
  useEffect(() => {
    const v = Number(localStorage.getItem(HI_KEY) ?? 0);
    if (v) setHi(v);
    if (localStorage.getItem(MUTE_KEY) === "1") {
      sfxRef.current.setMuted(true);
      setMuted(true);
    }
  }, []);

  // 게임 루프
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const game = new Game();
    gameRef.current = game;
    game.onSound = (name) => sfxRef.current.play(name);
    // 개발 모드 디버깅용 (콘솔에서 __game.player.power = 5 등)
    if (process.env.NODE_ENV !== "production") (window as unknown as { __game?: Game }).__game = game;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const st = statusRef.current;
      if (st === "playing" || st === "over") {
        acc += dt;
        while (acc >= STEP) {
          game.update(STEP, inputRef.current);
          acc -= STEP;
        }
      } else if (st === "title") {
        // 타이틀: 배경만 흐르게
        game.scroll += SCROLL * dt;
        for (const i of game.islands) i.y += SCROLL * dt;
        game.islands = game.islands.filter((i) => i.y - i.r < H + 40);
        if (game.islands.length < 3) game.islands.push({ x: Math.random() * W, y: -110, r: 70, seed: Math.random() * 999, kind: "island" });
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      game.draw(ctx);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const hudTimer = window.setInterval(() => {
      const h = game.hud();
      setHud(h);
      if (h.over && statusRef.current === "playing" && game.overTimer > 1) {
        statusRef.current = "over";
        setStatusState("over");
        setHi((prev) => {
          const next = Math.max(prev, h.score);
          localStorage.setItem(HI_KEY, String(next));
          return next;
        });
      }
    }, 100);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(hudTimer);
    };
  }, []);

  // 키보드
  useEffect(() => {
    const map: Record<string, keyof InputState> = {
      ArrowLeft: "left",
      KeyA: "left",
      ArrowRight: "right",
      KeyD: "right",
      ArrowUp: "up",
      KeyW: "up",
      ArrowDown: "down",
      KeyS: "down",
      Space: "fire",
      KeyZ: "fire",
      KeyJ: "fire",
      KeyX: "bomb",
      KeyK: "bomb",
    };
    const down = (e: KeyboardEvent) => {
      const k = map[e.code];
      if (k) {
        (inputRef.current[k] as boolean) = true;
        e.preventDefault();
      }
      if (e.code === "KeyP" || e.code === "Escape") togglePause();
      if (e.code === "KeyM") toggleMute();
      if (e.code === "Enter" && (statusRef.current === "title" || statusRef.current === "over")) start();
    };
    const up = (e: KeyboardEvent) => {
      const k = map[e.code];
      if (k) (inputRef.current[k] as boolean) = false;
    };
    const blur = () => {
      inputRef.current = emptyInput();
      if (statusRef.current === "playing") setStatus("paused");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [start, togglePause, toggleMute, setStatus]);

  // 터치/마우스 드래그
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (statusRef.current !== "playing" || e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    inputRef.current.touching = true;
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointerRef.current;
    if (!p || p.id !== e.pointerId) return;
    const scale = (W / e.currentTarget.getBoundingClientRect().width) * 1.25;
    inputRef.current.dragX += (e.clientX - p.x) * scale;
    inputRef.current.dragY += (e.clientY - p.y) * scale;
    p.x = e.clientX;
    p.y = e.clientY;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerRef.current?.id !== e.pointerId) return;
    pointerRef.current = null;
    inputRef.current.touching = false;
  };

  const showHud = status !== "title" && hud;

  return (
    <div
      className="relative mx-auto aspect-[4/3] w-[min(800px,calc(100vw-1rem),calc((100dvh-1rem)*4/3))] touch-none select-none overflow-hidden rounded-2xl border border-white/10 shadow-2xl shadow-cyan-500/10"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />

      {showHud && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 text-white">
          <div className="space-y-1">
            <div className="font-mono text-xl font-bold tabular-nums drop-shadow">{hud.score.toLocaleString()}</div>
            <div className="font-mono text-[11px] text-white/60 tabular-nums">HI {Math.max(hi, hud.score).toLocaleString()}</div>
            <div className="flex gap-0.5 pt-0.5">
              {Array.from({ length: Math.min(5, Math.max(0, hud.lives)) }).map((_, i) => (
                <Heart key={i} className="size-4 fill-rose-500 text-rose-400" />
              ))}
              {hud.lives > 5 && <span className="font-mono text-xs leading-4">×{hud.lives}</span>}
            </div>
          </div>
          <div className="w-48 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Zap className="size-3.5 shrink-0 text-sky-300" />
              <Progress value={(hud.power / MAX_POWER) * 100} className="flex-1 [&_[data-slot=progress-indicator]]:bg-sky-400 [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-white/15" />
              <span className="w-16 text-right font-mono text-[11px]">
                {hud.power === MAX_POWER ? "MAX" : `Lv${hud.power}`} ×{shotCount(hud.power)}
              </span>
            </div>
            <div className="flex items-center justify-end gap-1">
              <Badge variant="secondary" className="h-5 gap-1 bg-orange-500/80 px-1.5 text-[10px] text-white">
                <Bomb className="size-3" /> {hud.bombLv}/{MAX_BOMB}
              </Badge>
              {hud.shield && (
                <Badge variant="secondary" className="h-5 gap-1 bg-green-500/80 px-1.5 text-[10px] text-white">
                  <Shield className="size-3" /> ON
                </Badge>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="absolute right-2 bottom-2 z-10 flex gap-1" onPointerDown={(e) => e.stopPropagation()}>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={muted ? "소리 켜기" : "소리 끄기"}
          title="소리 (M)"
          className="text-white/70 hover:bg-white/10 hover:text-white"
          onClick={toggleMute}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </Button>
        {status === "playing" && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="일시정지"
            title="일시정지 (P)"
            className="text-white/70 hover:bg-white/10 hover:text-white"
            onClick={togglePause}
          >
            <Pause />
          </Button>
        )}
      </div>

      {status === "title" && (
        <Overlay>
          <Card className="w-[88%] max-w-sm border-white/10 bg-slate-950/80 text-white backdrop-blur">
            <CardHeader className="text-center">
              <CardTitle className="bg-gradient-to-b from-yellow-200 to-orange-500 bg-clip-text text-4xl font-black tracking-tight text-transparent">
                FRUIT STRIKE
              </CardTitle>
              <CardDescription className="text-slate-300">과일 군단을 물리치는 종스크롤 슈팅</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-200">
              <Row k="방향키 / WASD" v="이동" />
              <Row k="Space / Z" v="공중 샷 (누르고 있기)" />
              <Row k="X" v="지상 폭탄 (조준점)" />
              <Row k="P / Esc" v="일시정지" />
              <Row k="M" v="소리 켜기/끄기" />
              <Row k="터치" v="드래그 이동 · 자동 공격" />
              <div className="flex flex-wrap gap-1.5 pt-2">
                <Badge className="bg-sky-500 text-white">P 총알 2→4→8→16</Badge>
                <Badge className="bg-orange-500 text-white">B 폭탄강화</Badge>
                <Badge className="bg-green-500 text-white">S 실드</Badge>
                <Badge className="bg-yellow-400 text-black">★ 보너스</Badge>
              </div>
            </CardContent>
            <CardFooter className="flex-col gap-2 border-white/10 bg-white/5">
              <Button size="lg" className="w-full bg-orange-500 text-white hover:bg-orange-400" onClick={start}>
                <Play /> 게임 시작 (Enter)
              </Button>
              {hi > 0 && <p className="font-mono text-xs text-slate-400">HI SCORE {hi.toLocaleString()}</p>}
            </CardFooter>
          </Card>
        </Overlay>
      )}

      {status === "paused" && (
        <Overlay>
          <Card className="w-64 border-white/10 bg-slate-950/85 text-white backdrop-blur">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold">PAUSED</CardTitle>
            </CardHeader>
            <CardFooter className="flex-col gap-2 border-white/10 bg-white/5">
              <Button size="lg" className="w-full" onClick={togglePause}>
                <Play /> 계속하기
              </Button>
              <Button size="lg" variant="outline" className="w-full border-white/20 bg-transparent text-white hover:bg-white/10" onClick={start}>
                <RotateCcw /> 처음부터
              </Button>
            </CardFooter>
          </Card>
        </Overlay>
      )}

      {status === "over" && hud && (
        <Overlay>
          <Card className="w-72 border-white/10 bg-slate-950/85 text-white backdrop-blur">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl font-black text-rose-400">GAME OVER</CardTitle>
              <CardDescription className="text-slate-300">도달한 루프: {hud.loop + 1}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1 text-center">
              <p className="font-mono text-3xl font-bold tabular-nums">{hud.score.toLocaleString()}</p>
              {hud.score >= hi && hud.score > 0 ? (
                <Badge className="bg-yellow-400 text-black">NEW HI SCORE!</Badge>
              ) : (
                <p className="font-mono text-xs text-slate-400">HI {hi.toLocaleString()}</p>
              )}
            </CardContent>
            <CardFooter className="border-white/10 bg-white/5">
              <Button size="lg" className="w-full bg-orange-500 text-white hover:bg-orange-400" onClick={start}>
                <RotateCcw /> 다시 시작 (Enter)
              </Button>
            </CardFooter>
          </Card>
        </Overlay>
      )}
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center bg-black/35"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-xs">{k}</kbd>
      <span className="text-slate-300">{v}</span>
    </div>
  );
}
