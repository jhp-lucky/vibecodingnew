import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createPost } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";

export const metadata = { title: "글쓰기 | DemoBoard" };

async function NewPostContent() {
  await requireUser("/posts/new");
  return <PostForm heading="새 글 작성" submitLabel="등록" cancelHref="/" action={createPost} />;
}

export default function NewPostPage() {
  return (
    <Suspense fallback={<p className="py-10 text-center text-muted-foreground">불러오는 중…</p>}>
      <NewPostContent />
    </Suspense>
  );
}
