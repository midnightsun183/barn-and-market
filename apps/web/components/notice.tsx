import type { ReactNode } from "react";

/** A quiet confirmation after something was saved. Denim tint, like the form messages. */
export const Notice = ({ children }: { children: ReactNode }) => (
  <p role="status" className="mb-8 rounded-sm border border-mist-line bg-mist px-4 py-3 text-[15px] leading-relaxed text-denim print:hidden">{children}</p>
);
