import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Help" };
export default function Help() {
  return (
    <div className="prose-page">
      <h1>Help</h1>
      <h2>I didn't get my code</h2>
      <p>Check your spam folder and the spelling of your email. Codes stop working after a while, so ask for a new one if yours is old.</p>
      <h2>The code for my farm went to an old address</h2>
      <p>We can only send it to the email on the public record. On the claim page, choose "Ask our team instead" and tell us how to confirm it's you.</p>
      <h2>Something on my page is wrong</h2>
      <p>If it's unclaimed, <Link href="/claim">claim it</Link> and change it. To have it taken down, open the page and choose "Ask us to remove it". You don't need an account.</p>
      <h2 id="gardeners">I grow food at home</h2>
      <p>You're welcome here. Make a page and choose "Backyard garden". People see your town, never your address.</p>
      <p>Rules for selling food from home differ by state, and some towns have their own. Whole, uncut vegetables and fruit are usually the simplest. Eggs, meat, dairy and anything cooked or canned often need a permit. Ask your state's department of agriculture or your local extension office before you sell.</p>
      <h2>Can I order here?</h2>
      <p>Not yet. Contact the farm, or visit its website, stand or market.</p>
      <h2>Still stuck?</h2>
      <p><Link href="/contact">Write to us</Link>.</p>
    </div>
  );
}
