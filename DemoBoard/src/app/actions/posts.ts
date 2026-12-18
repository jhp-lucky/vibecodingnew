"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import * as db from "@/lib/db";

export type PostFormState =
  | { fieldErrors?: { title?: string; content?: string }; error?: string; title?: string; content?: string }
  | undefined;

function readPostForm(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const fieldErrors: NonNullable<PostFormState>["fieldErrors"] = {};
  if (!title) fieldErrors.title = "제목을 입력하세요.";
  else if (title.length > 100) fieldErrors.title = "제목은 100자 이하로 입력하세요.";
  if (!content) fieldErrors.content = "내용을 입력하세요.";
  else if (content.length > 10000) fieldErrors.content = "내용은 10,000자 이하로 입력하세요.";
  return { title, content, fieldErrors };
}

export async function createPost(_prev: PostFormState, formData: FormData): Promise<PostFormState> {
  const user = await requireUser("/posts/new");
  const { title, content, fieldErrors } = readPostForm(formData);
  if (Object.keys(fieldErrors).length) return { fieldErrors, title, content };

  const post = await db.createPost({ title, content, authorId: user.id, authorName: user.username });
  revalidatePath("/");
  redirect(`/posts/${post.id}`);
}

export async function updatePost(
  id: number,
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const user = await requireUser(`/posts/${id}/edit`);
  const { title, content, fieldErrors } = readPostForm(formData);
  if (Object.keys(fieldErrors).length) return { fieldErrors, title, content };

  const ok = await db.updatePost(id, user.id, { title, content });
  if (!ok) return { error: "수정 권한이 없거나 글이 존재하지 않습니다.", title, content };
  revalidatePath("/");
  revalidatePath(`/posts/${id}`);
  redirect(`/posts/${id}`);
}

export async function deletePost(id: number) {
  const user = await requireUser();
  await db.deletePost(id, user.id);
  revalidatePath("/");
  redirect("/");
}

export async function addComment(postId: number, formData: FormData) {
  const user = await requireUser(`/posts/${postId}`);
  const content = String(formData.get("content") ?? "").trim();
  if (!content || content.length > 1000) return;
  await db.createComment({ postId, content, authorId: user.id, authorName: user.username });
  revalidatePath(`/posts/${postId}`);
  revalidatePath("/");
}

export async function deleteComment(postId: number, commentId: number) {
  const user = await requireUser();
  await db.deleteComment(commentId, user.id);
  revalidatePath(`/posts/${postId}`);
  revalidatePath("/");
}
