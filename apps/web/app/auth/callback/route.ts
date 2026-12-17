import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AFTER_SIGN_IN, safeNext } from "@/lib/safe-next";
import { finishSignIn, supabase } from "@/lib/server";

// Google (and email links) come back here with ?code=..., or with ?error=... if
// the person said no or something failed. The page to return to was saved in a
// cookie by signInWithGoogle, because Supabase matches this address exactly.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const next = safeNext(jar.get(AFTER_SIGN_IN.name)?.value ?? params.get("next"));
  jar.delete({ name: AFTER_SIGN_IN.name, path: AFTER_SIGN_IN.path });
  const failed = (details: Record<string, unknown>): never => {
    // No error_description: it can repeat the person's email address.
    console.error(JSON.stringify({ event: "sign_in_callback_failed", ...details }));
    redirect(`/sign-in?error=1&next=${encodeURIComponent(next)}`);
  };

  const code = params.get("code");
  if (!code) return failed({ error: params.get("error"), code: params.get("error_code") });
  const { error } = await (await supabase()).auth.exchangeCodeForSession(code);
  if (error) return failed({ status: error.status, code: error.code });
  return finishSignIn(next);
}
