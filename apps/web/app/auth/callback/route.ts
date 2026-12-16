import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { finishSignIn, supabase } from "@/lib/server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const { error } = code ? await (await supabase()).auth.exchangeCodeForSession(code) : { error: true };
  if (error) redirect("/sign-in?error=1");
  return finishSignIn(safeNext(params.get("next")));
}
