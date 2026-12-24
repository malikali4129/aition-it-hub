import assert from "node:assert/strict";
import test from "node:test";
import {
  decryptSecret,
  encryptSecret,
  generateStrongPassword,
  InvalidPassphraseError,
} from "../src/lib/crypto.ts";

test("encryptSecret + decryptSecret round-trip works with correct passphrase", async () => {
  const secret = "S3cur3!Prod#Pass_2026";
  const passphrase = "my-vault-passphrase";

  const encrypted = await encryptSecret(secret, passphrase, 10_000);
  assert.notEqual(encrypted.ciphertext, secret);
  assert.ok(encrypted.iv.length > 0);
  assert.ok(encrypted.salt.length > 0);

  const decrypted = await decryptSecret(encrypted, passphrase);
  assert.equal(decrypted, secret);
});

test("encryptSecret uses unique random IV and salt each time", async () => {
  const a = await encryptSecret("same-secret", "same-pass", 10_000);
  const b = await encryptSecret("same-secret", "same-pass", 10_000);
  assert.notEqual(a.iv, b.iv);
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.ciphertext, b.ciphertext);
});

test("decryptSecret rejects wrong passphrase with InvalidPassphraseError", async () => {
  const encrypted = await encryptSecret("top-secret", "correct-pass", 10_000);
  await assert.rejects(
    () => decryptSecret(encrypted, "wrong-pass"),
    InvalidPassphraseError
  );
});

test("generateStrongPassword returns requested length", () => {
  const pw = generateStrongPassword(24);
  assert.equal(pw.length, 24);
});
