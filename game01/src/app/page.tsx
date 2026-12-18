import { GameCanvas } from "@/components/game/game-canvas";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-[radial-gradient(ellipse_at_top,#1e293b,#020617)] p-2 sm:p-4">
      <GameCanvas />
    </main>
  );
}
