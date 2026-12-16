import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/forms";
import { FormPage } from "@/components/page";
import { signInWithGoogle } from "@/lib/actions";
import { safeNext } from "@/lib/safe-next";
import { getProfile } from "@/lib/server";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getProfile()) redirect(next);
  return (
    <FormPage title="Sign in" lead="New here? This makes your account too. You don't need one to look around.">
      {process.env.GOOGLE_SIGN_IN === "1" && (
        <form action={signInWithGoogle} className="mb-6 border-b border-line pb-6">
          <input type="hidden" name="next" value={next} />
          <button className="btn-line w-full">Continue with Google</button>
        </form>
      )}
      <SignInForm next={next} failed={Boolean(params.error)} />
    </FormPage>
  );
}
