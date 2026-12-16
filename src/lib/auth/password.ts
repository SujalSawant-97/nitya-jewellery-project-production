const ITERATIONS = 100_000;
const KEY_BITS = 256; // 32 bytes
const SALT_BYTES = 16;

// Helper: turn raw bytes into a lowercase hex string ("a3f0...")
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Helper: turn a hex string back into raw bytes
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

// Shared helper: runs PBKDF2 on (password + salt) -> 32-byte hash
async function deriveHash(
  plain: string,
  salt: Uint8Array,
): Promise<Uint8Array> {
  const encoder = new TextEncoder();

  // Step 1: Turn the password string into a Web Crypto "key" object
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(plain),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  // Step 2: Run PBKDF2-SHA256 for 100,000 iterations to produce 256 bits
  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    KEY_BITS,
  );

  return new Uint8Array(derivedBits);
}

// make normal passowrd to hash and store
export async function hashPassword(plain: string): Promise<string> {
  // 1. Fresh random 16-byte salt per password
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));

  // 2. Hash the password with that salt
  const hash = await deriveHash(plain, salt);

  // 3. Store both together as "saltHex:hashHex"
  return `${bytesToHex(salt)}:${bytesToHex(hash)}`;
}

export async function verifyPassword(
  plain: string, // plan password
  stored: string, // stored password
): Promise<boolean> {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;

  const [saltHex, expectedHashHex] = parts;
  if (!saltHex || !expectedHashHex) return false;
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(expectedHashHex)) {
    return false;
  }

  const salt = hexToBytes(saltHex);
  const expectedHash = hexToBytes(expectedHashHex);
  const actualHash = await deriveHash(plain, salt);

  if (actualHash.length !== expectedHash.length) return false;

  // Constant-time byte comparison (avoids timing attacks)
  let diff = 0;
  for (let i = 0; i < actualHash.length; i++) {
    diff |= actualHash[i] ^ expectedHash[i];
  }
  return diff === 0;
}
