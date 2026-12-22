export const instant = false;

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
    <div className="min-h-screen bg-muted/40">
      <header className="flex items-center justify-between border-b bg-background px-6 py-3">
        <span className="text-sm font-medium">
          {session.name}{" "}
          <span className="ml-1 rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {session.role}
          </span>
        </span>
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-muted"
          >
            Logout
          </button>
        </form>
      </header>
      <main className="mx-auto max-w-4xl p-6">{children}</main>
    </div>
  );
}
