"use client";
import { useEffect, useRef, useState } from "react";

/** Copies a page's public link, for pasting into a text, a post or a sign. */
export function CopyLink({ url, className = "btn-line" }: { url: string; className?: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 2400);
  };
  return (
    <button type="button" onClick={copy} className={className}>
      <span aria-live="polite">{copied === "yes" ? "Link copied" : copied === "no" ? "Couldn't copy. Use the address bar." : "Copy link"}</span>
    </button>
  );
}
