import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Signs out and returns to the login page. Used when a signed-in user isn't (or is no longer) an admin.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const to = request.nextUrl.clone();
  to.pathname = "/admin/login";
  to.search = "";
  return NextResponse.redirect(to);
}
