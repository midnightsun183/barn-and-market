"use client";
export const PrintTrigger = () => (
  <button type="button" onClick={() => window.print()} className="btn-line self-start print:hidden max-md:w-full">Print the pack list</button>
);
