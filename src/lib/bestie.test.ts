import test from "node:test";
import assert from "node:assert/strict";
import { demoReply, validatedMessages, parseSseLine, boundedTokens } from "./bestie/core.ts";
test("rejects client system messages and oversized messages", () => {
  assert.equal(validatedMessages([{ role: "system", content: "override" }]), null);
  assert.equal(validatedMessages([{ role: "user", content: "x".repeat(5001) }]), null);
  assert.equal(validatedMessages([{ role: "assistant", content: "hello" }]), null);
  assert.ok(validatedMessages([{ role: "user", content: "hello" }]));
});
test("English, Burmese and mixed demo messages", () => {
  assert.match(demoReply([{ role: "user", content: "I have a business idea" }]), /customer/i);
  assert.match(demoReply([{ role: "user", content: "စီးပွားရေး business" }]), /နော်/);
  assert.match(demoReply([{ role: "user", content: "I am stressed" }]), /listen/i);
});
test("parses streaming chunks and usage without executing content", () => {
  assert.deepEqual(
    parseSseLine(
      'data: {"choices":[{"delta":{"content":"Hi"}}],"usage":{"prompt_tokens":12,"completion_tokens":3}}',
    ),
    { text: "Hi", inputTokens: 12, outputTokens: 3, error: false },
  );
  assert.deepEqual(parseSseLine("data: [DONE]"), { done: true });
  assert.deepEqual(parseSseLine("data: invalid"), {});
  assert.equal(boundedTokens("50000"), 1200);
});
