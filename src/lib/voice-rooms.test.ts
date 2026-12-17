import assert from "node:assert/strict";
import test from "node:test";
import { uidForUser } from "./voice-uid.ts";

test("voice UID stays inside Postgres integer range", () => {
  const uid = uidForUser("d914ad56-9a3f-4595-9084-cb92c74d9112", "05d72dd2-1b20-4be1-9416-e6563034d0f4");
  assert.ok(uid > 0);
  assert.ok(uid <= 2_147_483_646);
});

test("voice UID is scoped by room", () => {
  const userId = "d914ad56-9a3f-4595-9084-cb92c74d9112";
  assert.notEqual(uidForUser(userId, "05d72dd2-1b20-4be1-9416-e6563034d0f4"), uidForUser(userId, "9eeaf37c-b4d2-4f8c-b43c-bf23f1d09429"));
});
