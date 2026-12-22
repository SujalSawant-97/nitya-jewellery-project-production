export const instant = false;

import { requireSuperAdminPage } from "@/lib/auth/guards";
import { settingsAuditLogsTable, staffUserTable } from "@/db/schema";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import PasswordResetForm from "@/components/custome/superadmin/password-reset-form";

const SuperadminPage = async () => {
  await requireSuperAdminPage();

  // fetch - 20 recent logs , staff deatils ( excluding password)
  const [shopAdminsArray, auditLogsArray] = await Promise.all([
    await db
      .select({ id: staffUserTable.id, email: staffUserTable.email })
      .from(staffUserTable)
      .where(eq(staffUserTable.role, "SHOP_ADMIN")),
    await db
      .select()
      .from(settingsAuditLogsTable)
      .orderBy(settingsAuditLogsTable.createdAt)
      .limit(20),
  ]);

  if (shopAdminsArray.length === 0) {
    throw new Error("Field to fetch shop admins form DB");
  }

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border bg-background p-6 shadow-sm">
        <h2 className="text-xl font-semibold tracking-tight">Audit Logs</h2>
        {auditLogsArray.length === 0 ? (
          <p className="text-sm text-muted-foreground">No audit logs yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {auditLogsArray.map((log) => (
              <li key={log.id} className="py-2">
                <span className="font-medium">{log.settingFieldName}</span>:{" "}
                {log.oldValue || "—"} → {log.newValue || "—"}{" "}
                <span className="text-muted-foreground">
                  (Staff #{log.staffUser})
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <PasswordResetForm data={shopAdminsArray} />
    </div>
  );
};

export default SuperadminPage;
