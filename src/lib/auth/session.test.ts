import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signSession, verifySession, type SessionPayload } from "./session";

const TEST_SECRET = "test-jwt-secret-key-at-least-32-chars-long";

describe("verifySession", () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  });

  it("returns the expected payload for a valid signed token", async () => {
    const payload: SessionPayload = {
      sub: "42",
      role: "SHOP_ADMIN",
      name: "Admin User",
    };

    const token = await signSession(payload);
    const verified = await verifySession(token);

    expect(verified).toEqual(payload);
  });

  it("returns null when 1 character in the token is tampered", async () => {
    const token = await signSession({
      sub: "42",
      role: "SUPERADMIN",
      name: "Super User",
    });

    const parts = token.split(".");
    const signature = parts[2];
    const lastChar = signature[signature.length - 1];
    const alteredLastChar = lastChar === "a" ? "b" : "a";
    const tamperedToken = `${parts[0]}.${parts[1]}.${signature.slice(0, -1)}${alteredLastChar}`;

    const verified = await verifySession(tamperedToken);
    expect(verified).toBeNull();
  });

  it("returns null for an expired token", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    const token = await signSession({
      sub: "42",
      role: "SHOP_ADMIN",
      name: "Admin User",
    });

    // Session tokens expire after 7d; advance 8 days
    vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);

    const verified = await verifySession(token);
    expect(verified).toBeNull();
  });
});
