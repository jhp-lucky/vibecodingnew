"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <Button variant="outline" size="lg" onClick={copy} aria-live="polite">
      {copied ? <Check /> : <Copy />}
      {copied ? "복사했어요" : "이메일 복사"}
    </Button>
  );
}
