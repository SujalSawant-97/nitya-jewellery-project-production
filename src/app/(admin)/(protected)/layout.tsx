import { logoutAction } from "@/actions/auth";
import { requireShopAdminPage } from "@/lib/auth/guards";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // check
  const session = await requireShopAdminPage();

  return (
    <div>
      <header>
        <span>
          {session.name} {session.role}
        </span>
        <form action={logoutAction}>
          <button type="submit">Logout</button>
        </form>
      </header>
      <main>{children}</main>
    </div>
  );
}
