import test from "node:test";
import assert from "node:assert/strict";
import { pace, derive, seal, open } from "../vault.ts";
test("allure arrondie en minutes par km", () => {
  assert.equal(pace(5, 25), "5:00");
  assert.equal(pace(3, 16), "5:20");
  assert.equal(pace(10, 59.99), "6:00");
});
test("coffre, mot de passe erroné et intégrité", async () => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await derive("test secret 1", salt);
  const data = { name: "Test" };
  const r = await seal(data, key, salt);
  assert.deepEqual(await open(r, key), data);
  await assert.rejects(open(r, await derive("test secret 2", salt)));
  new Uint8Array(r.body)[0] ^= 1;
  await assert.rejects(open(r, key));
});
