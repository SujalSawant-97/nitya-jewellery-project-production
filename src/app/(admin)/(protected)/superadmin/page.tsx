import { requireSuperAdminPage } from "@/lib/auth/guards";
import { settingsAuditLogsTable, staffUserTable } from "@/db/schema";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import PasswordResetForm from "@/components/custome/password-reset-form";
export const instant = false;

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
    <div>
      <section>
        <h2>Audit Logs</h2>
        {auditLogsArray.length === 0 ? (
          <p>No audit logs yet.</p>
        ) : (
          <ul>
            {auditLogsArray.map((log) => (
              <li key={log.id}>
                {log.settingFieldName}: {log.oldValue || "—"} →{" "}
                {log.newValue || "—"} (Staff #{log.staffUser})
              </li>
            ))}
          </ul>
        )}
      </section>
      <br />
      <PasswordResetForm data={shopAdminsArray} />
    </div>
  );
};

export default SuperadminPage;
