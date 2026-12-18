import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("hashPassword", () => {
  it("produces two different hashes for the same password (unique salt)", async () => {
    const hash1 = await hashPassword("secret-password-123");
    const hash2 = await hashPassword("secret-password-123");

    expect(hash1).not.toBe(hash2);
    expect(hash1.split(":")).toHaveLength(2);
    expect(hash2.split(":")).toHaveLength(2);
  });
});

describe("verifyPassword", () => {
  it("returns true for the correct password", async () => {
    const storedHash = await hashPassword("correct-horse-battery-staple");
    const result = await verifyPassword(
      "correct-horse-battery-staple",
      storedHash,
    );

    expect(result).toBe(true);
  });

  it("returns false for a wrong password", async () => {
    const storedHash = await hashPassword("correct-password");
    const result = await verifyPassword("wrong-password", storedHash);

    expect(result).toBe(false);
  });

  it("returns false for empty or malformed stored hashes without crashing", async () => {
    await expect(verifyPassword("any-password", "")).resolves.toBe(false);
    await expect(verifyPassword("any-password", "not-a-hash")).resolves.toBe(
      false,
    );
    await expect(verifyPassword("any-password", ":")).resolves.toBe(false);
    await expect(
      verifyPassword("any-password", "zzzz:nothex"),
    ).resolves.toBe(false);
  });
});
