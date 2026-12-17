import type { Metadata } from "next";

// DRAFT. A lawyer must review and replace this before launch. See TODOS.md.
export const metadata: Metadata = { title: "Privacy", robots: { index: false } };
export default function Privacy() {
  return (
    <div className="prose-page">
      <h1>Privacy</h1>

      <h2>What we collect</h2>
      <p>Your email address, your name if you give it, the details you add to a farm page, and messages you send us. To prevent abuse we keep a scrambled form of your internet address for a few days.</p>
      <h2>Signing in with Google</h2>
      <p>If you choose &ldquo;Continue with Google,&rdquo; Google shares your name, email address and profile picture with us. We use them only to create your account and sign you in, and we don&rsquo;t share them with anyone else. We never see your Google password and can&rsquo;t reach anything else in your Google account. You can remove our access at any time in your Google Account under Security, then Your connections to third-party apps &amp; services.</p>
      <h2>How we use it</h2>
      <p>To run the site, sign you in, show farm pages and answer you. We do not sell personal information or show ads.</p>
      <h2>Farm pages from public records</h2>
      <p>Some pages come from USDA directories. Until a farm claims its page, we show its name, town, website and description, and leave out its street address, email and phone number. Farmers markets show their address.</p>
      <h2>Who helps us run the site</h2>
      <p>Companies that host the site, store its data, run sign-in and send its email handle this information for us.</p>
      <h2>Your choices</h2>
      <p>You can correct your details, delete your account, or ask us to remove a farm page at any time.</p>
    </div>
  );
}
