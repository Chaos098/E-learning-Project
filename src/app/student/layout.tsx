import { AppShell } from "@/components/app-shell";
import { requireActor } from "@/server/auth/session";
import { readCart } from "@/server/enrollments/actions";

export default async function StudentLayout({ children }: LayoutProps<"/student">) {
  const actor = await requireActor("STUDENT");
  const cart = await readCart();
  return (
    <AppShell actor={actor} cartCount={cart.length}>
      {children}
    </AppShell>
  );
}
