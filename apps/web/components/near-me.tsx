"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function NearMe({ q, kind }: { q: string; kind?: string }) {
  const router = useRouter();
  const [text, setText] = useState("Near me");
  const find = () => {
    if (!navigator.geolocation) return setText("Not available");
    setText("Finding you…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Rounded to about half a mile. We don't need to know more than that.
        const next = new URLSearchParams({ near: `${coords.latitude.toFixed(2)},${coords.longitude.toFixed(2)}`, ...(q && { q }), ...(kind && { kind }) });
        setText("Near me");
        router.push(`/search?${next}`);
      },
      () => setText("Type a town"),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };
  return <button type="button" onClick={find} aria-live="polite" className="absolute inset-y-0 right-0 cursor-pointer px-3 text-sm font-medium text-clay">{text}</button>;
}
