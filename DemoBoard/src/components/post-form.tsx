"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { PostFormState } from "@/app/actions/posts";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  heading: string;
  submitLabel: string;
  cancelHref: string;
  action: (prev: PostFormState, formData: FormData) => Promise<PostFormState>;
  initial?: { title: string; content: string };
};

export function PostForm({ heading, submitLabel, cancelHref, action, initial }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const title = state?.title ?? initial?.title ?? "";
  const content = state?.content ?? initial?.content ?? "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{heading}</CardTitle>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="flex flex-col gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">제목</Label>
            <Input
              id="title"
              name="title"
              defaultValue={title}
              key={`t-${title}`}
              maxLength={100}
              aria-invalid={!!state?.fieldErrors?.title}
              required
            />
            {state?.fieldErrors?.title && (
              <p className="text-sm text-destructive">{state.fieldErrors.title}</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="content">내용</Label>
            <Textarea
              id="content"
              name="content"
              defaultValue={content}
              key={`c-${content}`}
              rows={14}
              className="min-h-64"
              maxLength={10000}
              aria-invalid={!!state?.fieldErrors?.content}
              required
            />
            {state?.fieldErrors?.content && (
              <p className="text-sm text-destructive">{state.fieldErrors.content}</p>
            )}
          </div>
        </CardContent>
        <CardFooter className="mt-6 justify-end gap-2">
          <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
            취소
          </Link>
          <Button type="submit" disabled={pending}>
            {pending ? "저장 중…" : submitLabel}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
