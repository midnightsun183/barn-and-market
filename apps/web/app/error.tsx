"use client";
import { useEffect } from "react";
import { FormPage } from "@/components/page";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <FormPage title="Something went wrong" lead="It's our fault, not yours. Please try again in a moment.">
      <button type="button" onClick={() => { reset(); location.reload(); }} className="btn-dark">Try again</button>
      {error.digest && <p className="mt-5 text-sm text-muted">If you write to us, include this code: {error.digest}</p>}
    </FormPage>
  );
}
