"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function PhoneMenu({ links }: { links: (readonly [string, string])[] }) {
  const button = useRef<HTMLButtonElement>(null);
  // Remembers the page it was opened on, so the Back button closes it too.
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);
  return (
    <div className="md:hidden">
      <button ref={button} type="button" aria-label="Menu" aria-expanded={open} aria-controls="phone-menu" onClick={() => setOpenOn(open ? null : path)} className="-mr-2 flex size-11 cursor-pointer items-center justify-center">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
      </button>
      <nav id="phone-menu" aria-label="Menu" hidden={!open} className="absolute inset-x-0 top-full border-b border-line bg-paper px-5 pb-4">
        {links.map(([href, label]) => (
          <Link key={href} href={href} onClick={() => setOpenOn(null)} className="block border-t border-line py-3.5 text-base">{label}</Link>
        ))}
      </nav>
    </div>
  );
}
