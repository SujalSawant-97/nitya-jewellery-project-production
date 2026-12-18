"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "../ui/field";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { loginAction } from "@/actions/auth";
import { useActionState } from "react";

// initial state - action state
const initialState = {
  success: true,
  message: "",
  statusCode: 0,
};

const LoginForm = () => {
  // use action hook
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState,
  );
  return (
    <form
      action={formAction}
      className="w-full max-w-md rounded-lg border bg-background p-6 shadow-sm"
    >
      <FieldSet>
        <FieldLegend>Admin Login</FieldLegend>
        <FieldDescription>
          This login is only for admins and staff members. Customers have a
          separate login system at payment time.
        </FieldDescription>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              name="email"
              autoComplete="off"
              placeholder="mike@exmaple.com"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              type="password"
              name="password"
              autoComplete="off"
              required
            />
            {!state.success && state.message && (
              <FieldError>{state.message}</FieldError>
            )}
          </Field>
          <Field orientation="horizontal">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Signing in..." : "Submit"}
            </Button>
          </Field>
        </FieldGroup>
      </FieldSet>
    </form>
  );
};

export default LoginForm;
