import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getPost } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { updatePost } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";

export const metadata = { title: "글 수정 | DemoBoard" };

async function EditContent({ params }: { params: PageProps<"/posts/[id]/edit">["params"] }) {
  const { id } = await params;
  const postId = Number(id);
  const user = await requireUser(`/posts/${id}/edit`);
  if (!Number.isInteger(postId)) notFound();

  const result = await getPost(postId);
  if (!result) notFound();
  if (result.post.authorId !== user.id) redirect(`/posts/${postId}`);

  return (
    <PostForm
      heading="글 수정"
      submitLabel="수정 완료"
      cancelHref={`/posts/${postId}`}
      action={updatePost.bind(null, postId)}
      initial={{ title: result.post.title, content: result.post.content }}
    />
  );
}

export default function EditPostPage(props: PageProps<"/posts/[id]/edit">) {
  return (
    <Suspense fallback={<p className="py-10 text-center text-muted-foreground">불러오는 중…</p>}>
      <EditContent params={props.params} />
    </Suspense>
  );
}
