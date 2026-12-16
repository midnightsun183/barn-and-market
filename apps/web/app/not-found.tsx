import Link from "next/link";
import { FormPage } from "@/components/page";

export default function NotFound() {
  return (
    <FormPage title="We can't find that page" lead="It may have moved, or the farm may have asked us to take it down.">
      <div className="flex flex-wrap gap-3"><Link href="/search" className="btn-dark">Find local food</Link><Link href="/" className="btn-line">Home page</Link></div>
    </FormPage>
  );
}
