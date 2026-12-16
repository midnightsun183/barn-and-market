import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Your data is yours" };
export default function YourData() {
  return (
    <div className="prose-page">
      <h1>Your data is yours</h1>
      <h2>Your address</h2>
      <p>You choose who sees it. If you choose your town only, the street address never leaves our private records and the map shows the middle of your town. A backyard gardener's address is never shown on a public page.</p>
      <h2>What we keep</h2>
      <ul>
        <li>Your email, so you can sign in.</li>
        <li>Your name, if you give it.</li>
        <li>What you put on your farm page.</li>
        <li>The last place you searched near, saved in your browser for six months.</li>
      </ul>
      <p>We don't sell it, and we don't run ads.</p>
      <h2>Where farm pages come from</h2>
      <p>We start pages from public USDA directories so farms can be found. Once you claim your page, nothing from USDA changes it again.</p>
      <h2>Leaving</h2>
      <p>Delete your account in <Link href="/settings">your settings</Link>. If you're the only person managing a farm page, it comes down too and we won't add it again. No account? <Link href="/claim">Find your farm</Link> and ask us to remove it.</p>
    </div>
  );
}
