import { test } from "node:test";
import assert from "node:assert/strict";
import { toMicro, fromMicro, splitMicro, isPayAddressFormat, encodeRequest, decodeRequest, validateRequest, commitment, privacyScore, buildSplitPlan, requestLink } from "../lib.mjs";

const addr = c => c.repeat(184); // format-valid demo address (not a real keyring)
const people = [
  { name: "Rani", payAddress: addr("A") },
  { name: "Bimo", payAddress: addr("B") },
  { name: "Sari", payAddress: addr("C") },
];

test("toMicro/fromMicro exact round-trip", () => {
  assert.equal(toMicro("10.5"), 10500000n);
  assert.equal(fromMicro(10500000n), "10.5");
  assert.equal(fromMicro(toMicro("0.000001")), "0.000001");
  assert.throws(() => toMicro("1.1234567"));
  assert.throws(() => toMicro("-5"));
});
test("equal split sums exactly with remainder", () => {
  const s = splitMicro(10000000n, [1, 1, 1]); // 10 USDT / 3
  assert.equal(s.reduce((a, b) => a + b, 0n), 10000000n);
  assert.deepEqual(s.map(String), ["3333334", "3333333", "3333333"]);
});
test("weighted split respects weights and sums exactly", () => {
  const s = splitMicro(toMicro("90"), [2, 1, 1]);
  assert.deepEqual(s.map(fromMicro), ["45", "22.5", "22.5"]);
});
test("split rejects bad input", () => {
  assert.throws(() => splitMicro(0n, [1]));
  assert.throws(() => splitMicro(100n, []));
  assert.throws(() => splitMicro(100n, [1, 0]));
});
test("pay address format pre-check", () => {
  assert.equal(isPayAddressFormat(addr("x")), true);
  assert.equal(isPayAddressFormat("0x1234"), false);
  assert.equal(isPayAddressFormat(addr("x") + "!"), false);
  assert.equal(isPayAddressFormat(null), false);
});
test("request link encode/decode round-trip incl. unicode memo", () => {
  const r = { payAddress: addr("A"), amount: "12.5", token: "USDT", memo: "Makan malam 🍜" };
  assert.deepEqual(decodeRequest(encodeRequest(r)), r);
});
test("validateRequest gates token/amount/address/memo", () => {
  const ok = { payAddress: addr("A"), amount: "1", token: "USDC", memo: "" };
  assert.equal(validateRequest(ok), null);
  assert.match(validateRequest({ ...ok, token: "BNB" }), /Unsupported token/);
  assert.match(validateRequest({ ...ok, amount: "0" }), /> 0/);
  assert.match(validateRequest({ ...ok, payAddress: "short" }), /184-char/);
  assert.match(validateRequest({ ...ok, memo: "x".repeat(81) }), /Memo too long/);
});
test("commitment is deterministic and salt-sensitive", async () => {
  const a = await commitment({ x: 1 }, "salt1");
  assert.equal(a, await commitment({ x: 1 }, "salt1"));
  assert.notEqual(a, await commitment({ x: 1 }, "salt2"));
  assert.match(a, /^[0-9a-f]{64}$/);
});
test("privacyScore bounds", () => {
  assert.equal(privacyScore({}), 0);
  assert.equal(privacyScore({ shielded: 1, freshAddress: 1, noMemo: 1, roundAmountAvoided: 1, receiptPrivate: 1 }), 100);
});
test("one-to-many plan: atomic, exact sum, SDK steps, dry-run blocked", () => {
  const plan = buildSplitPlan({ title: "Dinner", total: "60", token: "USDT", participants: people });
  assert.equal(plan.ok, true);
  assert.equal(plan.atomic, true);
  assert.equal(plan.sumCheck, true);
  assert.deepEqual(plan.shares.map(s => s.amount), ["20", "20", "20"]);
  assert.equal(plan.steps.filter(s => s.includes("addReceiver")).length, 3);
  assert.match(plan.broadcast, /BLOCKED/);
  assert.equal(plan.proofEstimateSeconds, 80); // (3 receivers + change-back) * 20s
});
test("many-to-one plan needs collector and emits per-person steps", () => {
  const bad = buildSplitPlan({ total: "30", mode: "many-to-one", participants: people });
  assert.equal(bad.ok, false);
  const plan = buildSplitPlan({ total: "30", mode: "many-to-one", participants: people, collector: { name: "Rani", payAddress: addr("D") } });
  assert.equal(plan.ok, true);
  assert.equal(plan.atomic, false);
  assert.equal(plan.steps.length, 3);
});
test("plan rejects duplicates, bad addresses, single participant", () => {
  assert.equal(buildSplitPlan({ total: "10", participants: [people[0]] }).ok, false);
  assert.equal(buildSplitPlan({ total: "10", participants: [people[0], people[0]] }).ok, false);
  assert.equal(buildSplitPlan({ total: "10", participants: [people[0], { name: "X", payAddress: "0xabc" }] }).ok, false);
  assert.equal(buildSplitPlan({ total: "10", token: "DOGE", participants: people }).ok, false);
});
test("weighted plan + requestLink", () => {
  const plan = buildSplitPlan({ title: "Kos", total: "100", participants: [{ ...people[0], weight: 3 }, people[1]] });
  assert.deepEqual(plan.shares.map(s => s.amount), ["75", "25"]);
  const link = requestLink("https://example.app/split", plan.shares[0], "Kos");
  assert.match(link, /#req=/);
  assert.equal(decodeRequest(link.split("#req=")[1]).amount, "75");
});
test("real SDK: keyring -> Pay Address validates (integration, local only)", async () => {
  const sdk = await import("@anomaorg/anoma-app-sdk");
  const keyring = sdk.createUserKeyring();
  const payAddress = sdk.getPayAddressFromKeyring(keyring);
  assert.equal(payAddress.length, 184);
  assert.equal(sdk.isValidPayAddress(payAddress), true);
  assert.equal(isPayAddressFormat(payAddress), true);
  assert.deepEqual(Object.keys(sdk.decodePayAddress(payAddress)).sort(),
    ["authorityPublicKey", "discoveryPublicKey", "encryptionPublicKey", "nullifierKeyCommitment"]);
  assert.equal(sdk.PAY_ADDRESS_BYTE_LENGTH, 135);
  assert.equal(sdk.isValidPayAddress("not-an-address"), false);
});
