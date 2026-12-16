import { NAME } from "@/lib/site";

// Keep this drawing exactly as it is in the approved mockups.
export const Mark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
    <circle cx="18" cy="18" r="17" fill="#F6DE9C" />
    <path d="M9 27 V17 Q18 8 27 17 V27" fill="none" stroke="#2F2A25" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15 27 V21 H21 V27" fill="none" stroke="#B4532A" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
export const Wordmark = ({ className }: { className?: string }) => (
  <span className={className} style={{ fontFamily: "var(--font-display)", fontVariationSettings: '"SOFT" 100', fontWeight: 600, letterSpacing: "-0.015em" }}>
    {NAME[0]} <span style={{ color: "#B4532A", fontStyle: "italic" }}>&amp;</span> {NAME[1]}
  </span>
);
