// Keeps people signed in, and remembers the place they last searched near.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key && request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const client = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(all) {
          for (const { name, value } of all) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of all) response.cookies.set(name, value, options);
        },
      },
    });
    await client.auth.getUser();
  }
  const near = request.nextUrl.searchParams.get("near");
  if (request.nextUrl.pathname === "/search" && near && near.length <= 80) {
    response.cookies.set("near", near, { maxAge: 60 * 60 * 24 * 180, sameSite: "lax", httpOnly: true, secure: request.nextUrl.protocol === "https:", path: "/" });
  }
  return response;
}
export const config = { matcher: ["/((?!_next/|api/|favicon|icon|.*\\.(?:svg|png|ico|webmanifest|txt|xml)$).*)"] };
