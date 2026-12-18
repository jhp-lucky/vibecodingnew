import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listPosts } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PAGE_SIZE = 10;

function pageHref(page: number, q?: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const s = params.toString();
  return s ? `/?${s}` : "/";
}

async function PostList({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const pageNum = Number(typeof sp.page === "string" ? sp.page : 1) || 1;
  const { items, total, page, totalPages } = await listPosts({ page: pageNum, pageSize: PAGE_SIZE, query: q });

  return (
    <>
      <form className="flex gap-2" action="/">
        <Input name="q" defaultValue={q} placeholder="제목, 내용, 작성자 검색" className="max-w-xs bg-background" />
        <Button type="submit" variant="outline">검색</Button>
        {q && (
          <Link href="/" className={buttonVariants({ variant: "ghost" })}>
            초기화
          </Link>
        )}
      </form>

      <Card className="py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16 text-center">번호</TableHead>
                <TableHead>제목</TableHead>
                <TableHead className="w-28 text-center">작성자</TableHead>
                <TableHead className="w-28 text-center">작성일</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                    {q ? "검색 결과가 없습니다." : "아직 게시글이 없습니다. 첫 글을 작성해 보세요!"}
                  </TableCell>
                </TableRow>
              ) : (
                items.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell className="text-center text-muted-foreground">{post.id}</TableCell>
                    <TableCell className="max-w-0">
                      <Link href={`/posts/${post.id}`} className="flex items-center gap-2 hover:underline">
                        <span className="truncate">{post.title}</span>
                        {post.commentCount > 0 && (
                          <Badge variant="secondary" className="shrink-0">{post.commentCount}</Badge>
                        )}
                      </Link>
                    </TableCell>
                    <TableCell className="text-center">{post.authorName}</TableCell>
                    <TableCell className="text-center text-muted-foreground">{formatDate(post.createdAt)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>총 {total}개</span>
        {totalPages > 1 && (
          <nav className="flex items-center gap-1">
            {page > 1 && (
              <Link href={pageHref(page - 1, q)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                이전
              </Link>
            )}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={pageHref(n, q)}
                className={buttonVariants({ variant: n === page ? "default" : "ghost", size: "sm" })}
              >
                {n}
              </Link>
            ))}
            {page < totalPages && (
              <Link href={pageHref(page + 1, q)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                다음
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}

export default function Home(props: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">자유게시판</h1>
          <p className="text-sm text-muted-foreground">자유롭게 글을 남겨 주세요.</p>
        </div>
        <Link href="/posts/new" className={buttonVariants()}>
          글쓰기
        </Link>
      </div>
      <Suspense fallback={<p className="py-10 text-center text-muted-foreground">불러오는 중…</p>}>
        <PostList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
