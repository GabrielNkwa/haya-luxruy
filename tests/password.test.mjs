import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../worker/password.mjs";

test("a password verifies only against its own hash", async () => {
  const stored = await hashPassword("correct horse battery");
  assert.match(stored, /^pbkdf2\$100000\$/);
  assert.equal(await verifyPassword("correct horse battery", stored), true);
  assert.equal(await verifyPassword("wrong horse battery", stored), false);
  assert.equal(await verifyPassword("anything", "not-a-hash"), false);
});
