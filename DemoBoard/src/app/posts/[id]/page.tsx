import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPost } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { addComment, deleteComment, deletePost } from "@/app/actions/posts";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function PostDetail({ params }: { params: PageProps<"/posts/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId)) notFound();

  const [result, user] = await Promise.all([getPost(postId), getCurrentUser()]);
  if (!result) notFound();
  const { post, comments } = result;
  const isAuthor = user?.id === post.authorId;
  const edited = post.updatedAt !== post.createdAt;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="gap-2">
          <CardTitle className="text-2xl break-words">{post.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{post.authorName}</span>
            <span>{formatDate(post.createdAt, true)}</span>
            {edited && <span>(수정됨 {formatDate(post.updatedAt, true)})</span>}
          </div>
        </CardHeader>
        <Separator />
        <CardContent>
          <div className="min-h-40 whitespace-pre-wrap break-words leading-7">{post.content}</div>
        </CardContent>
      </Card>

      <div className="flex justify-between gap-2">
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          목록
        </Link>
        {isAuthor && (
          <div className="flex gap-2">
            <Link href={`/posts/${post.id}/edit`} className={buttonVariants({ variant: "secondary" })}>
              수정
            </Link>
            <form action={deletePost.bind(null, post.id)}>
              <ConfirmSubmit variant="destructive" message="정말 이 글을 삭제할까요?">
                삭제
              </ConfirmSubmit>
            </form>
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">댓글 {comments.length}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {comments.length === 0 && (
            <p className="text-sm text-muted-foreground">첫 댓글을 남겨 보세요.</p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="flex flex-col gap-1 border-b pb-3 last:border-b-0">
              <div className="flex items-center justify-between text-sm">
                <div className="flex gap-2">
                  <span className="font-medium">{c.authorName}</span>
                  <span className="text-muted-foreground">{formatDate(c.createdAt, true)}</span>
                </div>
                {user?.id === c.authorId && (
                  <form action={deleteComment.bind(null, post.id, c.id)}>
                    <ConfirmSubmit variant="ghost" size="xs" message="댓글을 삭제할까요?">
                      삭제
                    </ConfirmSubmit>
                  </form>
                )}
              </div>
              <p className="whitespace-pre-wrap break-words text-sm">{c.content}</p>
            </div>
          ))}

          {user ? (
            <form action={addComment.bind(null, post.id)} className="flex flex-col gap-2">
              <Textarea name="content" placeholder="댓글을 입력하세요" rows={3} maxLength={1000} required />
              <div className="flex justify-end">
                <Button type="submit" size="sm">댓글 등록</Button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">
              댓글을 작성하려면{" "}
              <Link
                href={`/login?next=/posts/${post.id}`}
                className="font-medium text-foreground underline underline-offset-4"
              >
                로그인
              </Link>
              하세요.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function PostPage(props: PageProps<"/posts/[id]">) {
  return (
    <Suspense fallback={<p className="py-10 text-center text-muted-foreground">불러오는 중…</p>}>
      <PostDetail params={props.params} />
    </Suspense>
  );
}
