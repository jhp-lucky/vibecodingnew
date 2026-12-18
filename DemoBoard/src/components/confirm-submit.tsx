"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

/** 클릭 시 confirm 창을 띄운 뒤 폼을 제출하는 버튼 */
export function ConfirmSubmit({
  message,
  ...props
}: ComponentProps<typeof Button> & { message: string }) {
  return (
    <Button
      type="submit"
      {...props}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    />
  );
}
