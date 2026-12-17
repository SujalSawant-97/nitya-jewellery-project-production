"use client";

import { resetShopAdminPasswordAction } from "@/actions/superadmin";
import type { staffUserTable } from "@/db/schema";
import { useActionState } from "react";
import { Field, FieldLabel, FieldSet } from "../ui/field";
import { Input } from "../ui/input";
import { Button } from "../ui/button";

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
    <div>
      <section>
        <h1>Shop admins</h1>

        {data.length === 0 ? (
          <p>No Shop owner set yet</p>
        ) : (
          <ul>
            {data.map((staff) => (
              <li key={staff.id}>
                {" "}
                #{staff.id} — {staff.email}{" "}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h1>Reset Password</h1>
        {state.message && (
          <p className={state.success ? "text-green-600" : "text-red-600"}>
            {state.message}
          </p>
        )}
        <form action={formAction}>
          <FieldSet>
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
