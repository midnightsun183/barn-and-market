import type { Metadata } from "next";

// DRAFT. A lawyer must review and replace this before launch. See TODOS.md.
export const metadata: Metadata = { title: "Terms", robots: { index: false } };
export default function Terms() {
  return (
    <div className="prose-page">
      <h1>Terms</h1>
      <p><strong>This is a draft and has not been reviewed by a lawyer yet.</strong></p>
      <h2>What this site is</h2>
      <p>A directory that helps people find food grown nearby. We do not grow, sell, inspect or deliver food, and we do not handle payments. Any purchase is between you and the grower.</p>
      <h2>If you list a farm</h2>
      <p>Only list a farm, market or garden you are allowed to speak for. Keep your details accurate. You are responsible for the permits, labels, taxes and food safety rules that apply to what you sell.</p>
      <h2>Pages from public records</h2>
      <p>Unclaimed pages come from public directories and may be out of date. Please check with the farm before you travel.</p>
      <h2>Fair use</h2>
      <p>Do not claim a farm that is not yours, post misleading information, or copy the directory in bulk. We may remove pages or accounts that do.</p>
    </div>
  );
}
