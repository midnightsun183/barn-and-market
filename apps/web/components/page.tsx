import type { ReactNode } from "react";

export const FormPage = ({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) => (
  <div className="mx-auto max-w-[560px] px-5 py-9 md:py-16">
    <h1 className="disp text-[34px] md:text-[44px]">{title}</h1>
    {lead && <p className="mt-3 leading-[1.65] text-body">{lead}</p>}
    <div className="mt-7">{children}</div>
  </div>
);
