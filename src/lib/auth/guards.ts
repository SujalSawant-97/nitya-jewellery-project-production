// these fuctions are for server side security - extra layer
// middleware already checks auth before routing but server actins can be triggered

// so these funcs are for server actions

import { forbidden } from "next/navigation";
import { getSession, type SessionPayload } from "./session";

// function for admin access ( shop admin adn others)
export async function requireShopAdmin(): Promise<SessionPayload> {
  const session = await getSession();

  if (!session) {
    throw new Error("Forbidden");
  }

  return session;
}

// functions for superadmin
export async function requireSuperAdmin(): Promise<SessionPayload> {
  const session = await getSession();

  if (!session) {
    throw new Error("Forbidden");
  }

  if (session.role !== "SUPERADMIN") {
    throw new Error("Forbidden");
  }

  return session;
}

// same version with exclusive pages redirect (forbidden, 404 ) for pages/layout (server components)

export async function requireShopAdminPage(): Promise<SessionPayload> {
  const session = await getSession();

  if (!session) {
    forbidden();
  }

  return session;
}

// functions for superadmin
export async function requireSuperAdminPage(): Promise<SessionPayload> {
  const session = await getSession();

  if (!session) {
    forbidden();
  }

  if (session.role !== "SUPERADMIN") {
    forbidden();
  }

  return session;
}
