import { AppShell } from "@/components/app-shell";
import { requireActor } from "@/server/auth/session";

/** US-04: hồ sơ cá nhân dùng chung cho mọi vai trò, trong khung trang của vai trò đó. */
export default async function ProfileLayout({ children }: LayoutProps<"/profile">) {
  const actor = await requireActor();
  return <AppShell actor={actor}>{children}</AppShell>;
}
