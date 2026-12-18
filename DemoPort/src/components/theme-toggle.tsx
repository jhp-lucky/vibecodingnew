"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// 첫 렌더링 전에 테마를 적용하는 스크립트 (깜빡임 방지)
export const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`;

export function ThemeToggle() {
  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {}
  }

  return (
    <Button variant="ghost" size="icon" aria-label="다크 모드 전환" onClick={toggle}>
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  );
}
