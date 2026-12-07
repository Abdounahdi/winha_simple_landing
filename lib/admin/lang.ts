// Server only: which language the backoffice shows for this request.
import { cookies, headers } from "next/headers";
import { ADMIN_LANG_COOKIE, adminDicts, isAdminLang, type AdminLang } from "./i18n";

export async function getAdminLang(): Promise<AdminLang> {
  const saved = (await cookies()).get(ADMIN_LANG_COOKIE)?.value;
  if (isAdminLang(saved)) return saved;
  // First visit: follow the browser when it prefers French.
  const accept = (await headers()).get("accept-language") ?? "";
  return accept.trim().toLowerCase().startsWith("fr") ? "fr" : "en";
}

export async function getAdminDict() {
  return adminDicts[await getAdminLang()];
}
