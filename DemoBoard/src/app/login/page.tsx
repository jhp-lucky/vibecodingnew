import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "로그인 | DemoBoard" };

async function LoginContent({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next } = await searchParams;
  return <AuthForm mode="login" next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="flex flex-1 items-center justify-center py-12">
      <Suspense fallback={<AuthForm mode="login" />}>
        <LoginContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
