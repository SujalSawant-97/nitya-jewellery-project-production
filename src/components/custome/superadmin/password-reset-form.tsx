"use client";

import { resetShopAdminPasswordAction } from "@/actions/superadmin";
import type { staffUserTable } from "@/db/schema";
import { useActionState } from "react";
import { Field, FieldLabel, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type StaffUsersType = Pick<typeof staffUserTable.$inferSelect, "id" | "email">;

type Props = {
  data: StaffUsersType[];
};

const initialState = {
  success: false,
  message: "",
  statusCode: 0,
};

const PasswordResetForm = ({ data }: Props) => {
  const [state, formAction, isPending] = useActionState(
    resetShopAdminPasswordAction,
    initialState,
  );

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-lg border bg-background p-6 shadow-sm">
        <h1 className="text-xl font-semibold tracking-tight">Shop admins</h1>

        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No Shop owner set yet</p>
        ) : (
          <ul className="divide-y text-sm">
            {data.map((staff) => (
              <li key={staff.id} className="py-2">
                #{staff.id} — {staff.email}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-4 rounded-lg border bg-background p-6 shadow-sm">
        <h1 className="text-xl font-semibold tracking-tight">Reset Password</h1>
        {state.message && (
          <p
            className={`text-sm font-medium ${
              state.success ? "text-green-600" : "text-red-600"
            }`}
          >
            {state.message}
          </p>
        )}
        <form action={formAction} className="max-w-md">
          <FieldSet className="space-y-4">
            <Field>
              <FieldLabel htmlFor="staffUserId">Staff User Id</FieldLabel>
              <Input
                id="staffUserId"
                name="staffUserId"
                autoComplete="off"
                type="number"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="newPassword">New Password</FieldLabel>
              <Input
                id="newPassword"
                type="password"
                name="newPassword"
                autoComplete="off"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="confirmPassword">
                Confirm Password
              </FieldLabel>
              <Input
                id="confirmPassword"
                type="password"
                name="confirmPassword"
                autoComplete="off"
                required
              />
            </Field>

            <Field orientation="horizontal">
              <Button type="submit" disabled={isPending}>
                {isPending ? "Resetting..." : "Reset"}
              </Button>
            </Field>
          </FieldSet>
        </form>
      </section>
    </div>
  );
};
export default PasswordResetForm;
