import Link from "next/link";
import type { ReactNode } from "react";

export const FormPage = ({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) => (
  <div className="mx-auto max-w-[560px] px-5 py-9 md:py-16">
    <h1 className="disp text-[34px] md:text-[44px]">{title}</h1>
    {lead && <p className="mt-3 leading-[1.65] text-body">{lead}</p>}
    <div className="mt-7">{children}</div>
  </div>
);

/** Account and farm settings: a wider page whose sections sit in two columns on a desktop. */
export const SettingsPage = ({ back, title, lead, actions, children }: {
  back?: { href: string; label: string }; title: ReactNode; lead?: ReactNode; actions?: ReactNode; children: ReactNode;
}) => (
  <div className="mx-auto max-w-[920px] px-5 pb-12 pt-6 md:pb-20 md:pt-10">
    {back && (
      <Link href={back.href} className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] text-muted no-underline hover:text-clay print:hidden">
        <span aria-hidden="true">&larr;</span> {back.label}
      </Link>
    )}
    <header className="mt-2 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pb-8 md:mt-4 md:pb-10">
      <div className="min-w-0 max-w-[40rem]">
        <h1 className="disp break-words text-[34px] md:text-[48px]">{title}</h1>
        {lead && <div className="mt-3 leading-[1.65] text-body">{lead}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5 max-md:w-full">{actions}</div>}
    </header>
    {children}
  </div>
);

/** One block of settings: a heading and a sentence on the left, the controls on the right. */
export const Section = ({ id, title, lead, className = "", children }: { id?: string; title: string; lead?: ReactNode; className?: string; children: ReactNode }) => (
  <section id={id} className={`section ${className}`} aria-labelledby={id ? `${id}-title` : undefined}>
    <div>
      <h2 id={id ? `${id}-title` : undefined} className="disp section-title">{title}</h2>
      {lead && <p className="section-lead">{lead}</p>}
    </div>
    <div className="flex min-w-0 flex-col gap-5">{children}</div>
  </section>
);
