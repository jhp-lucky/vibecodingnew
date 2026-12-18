import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";

async function UserNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          로그인
        </Link>
        <Link href="/signup" className={buttonVariants({ size: "sm" })}>
          회원가입
        </Link>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{user.username}</span> 님
      </span>
      <form action={logout}>
        <Button type="submit" variant="outline" size="sm">
          로그아웃
        </Button>
      </form>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          DemoBoard
        </Link>
        <Suspense fallback={<div className="h-8 w-32" />}>
          <UserNav />
        </Suspense>
      </div>
    </header>
  );
}
