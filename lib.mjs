// SembunyiPay — private split bills / group payments on AnomaPay (BNB Chain).
// Dry-run planner: builds the exact Anoma App SDK plan, never broadcasts.
// SDK facts verified locally against @anomaorg/anoma-app-sdk@2.0.1 (see RESEARCH.md):
// createUserKeyring() -> 4 key pairs + storageKey; getPayAddressFromKeyring() ->
// 184-char base64url Pay Address; isValidPayAddress() is the authoritative check;
// PAY_ADDRESS_BYTE_LENGTH = 135; MAX_DECIMALS = 6.

export const TOKENS = ["USDT", "USDC", "XAN"];
export const DECIMALS = 6;
export const PAY_ADDRESS_LENGTH = 184; // observed from SDK 2.0.1 output
export const PROOF_SECONDS_PER_PAIR = 20; // docs.anoma.net/transfers

export function toMicro(amount) {
  const s = String(amount).trim();
  if (!/^\d+(\.\d{1,6})?$/.test(s)) throw new Error(`Invalid amount (max 6 decimals): ${amount}`);
  const [whole, frac = ""] = s.split(".");
  return BigInt(whole) * 1_000_000n + BigInt(frac.padEnd(6, "0"));
}
export function fromMicro(micro) {
  const m = BigInt(micro);
  const whole = m / 1_000_000n, frac = (m % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

/** Exact weighted split in micro-units. Largest-remainder, deterministic tie-break by index. Sum always equals total. */
export function splitMicro(totalMicro, weights) {
  const total = BigInt(totalMicro);
  if (total <= 0n) throw new Error("Total must be > 0");
  if (!Array.isArray(weights) || weights.length === 0) throw new Error("Need at least one participant");
  if (weights.some(w => !Number.isFinite(w) || w <= 0)) throw new Error("Weights must be positive numbers");
  const W = weights.reduce((a, b) => a + b, 0);
  const exact = weights.map(w => (Number(total) * w) / W);
  const shares = exact.map(x => BigInt(Math.floor(x)));
  let remainder = total - shares.reduce((a, b) => a + b, 0n);
  const order = exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; remainder > 0n; k++, remainder--) shares[order[k % order.length][1]] += 1n;
  return shares;
}

/** Format pre-check only. Authoritative validation is SDK isValidPayAddress() (CRC + key decode). */
export function isPayAddressFormat(s) {
  return typeof s === "string" && s.length === PAY_ADDRESS_LENGTH && /^[A-Za-z0-9_-]+$/.test(s);
}

// --- payment-request links (kept from the parked SembunyiPay prototype) ---
export function encodeRequest(r) {
  const j = JSON.stringify(r);
  return btoa(String.fromCharCode(...new TextEncoder().encode(j))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
export function decodeRequest(s) {
  s = s.replaceAll("-", "+").replaceAll("_", "/");
  while (s.length % 4) s += "=";
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0))));
}
export function validateRequest(r) {
  if (!r || typeof r !== "object") return "Invalid request";
  if (!isPayAddressFormat(r.payAddress)) return "Pay Address must be a 184-char AnomaPay address";
  try { if (toMicro(r.amount) <= 0n) return "Amount must be > 0"; } catch (e) { return e.message; }
  if (!TOKENS.includes(r.token)) return `Unsupported token (use ${TOKENS.join("/")})`;
  if ((r.memo || "").length > 80) return "Memo too long (max 80 chars)";
  return null;
}
export async function commitment(r, salt) {
  const data = new TextEncoder().encode(JSON.stringify(r) + "|" + salt);
  const h = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}
export function privacyScore(o) {
  let s = 0;
  if (o.shielded) s += 40;
  if (o.freshAddress) s += 20;
  if (o.noMemo) s += 15;
  if (o.roundAmountAvoided) s += 10;
  if (o.receiptPrivate) s += 15;
  return s;
}

/**
 * Build a dry-run settlement plan.
 * mode "one-to-many": one payer settles everyone in ONE atomic shielded transfer
 *   (SDK: ParametersDraftResolver.addReceiver() per participant, then build()).
 * mode "many-to-one": each participant pays the collector their share
 *   (one shielded transfer per participant; request link per participant).
 */
export function buildSplitPlan({ title = "Split bill", total, token = "USDT", mode = "one-to-many", participants = [], collector = null } = {}) {
  const errors = [];
  if (!TOKENS.includes(token)) errors.push(`Unsupported token: ${token}`);
  if (!["one-to-many", "many-to-one"].includes(mode)) errors.push(`Unknown mode: ${mode}`);
  let totalMicro = 0n;
  try { totalMicro = toMicro(total); if (totalMicro <= 0n) errors.push("Total must be > 0"); }
  catch (e) { errors.push(e.message); }
  if (participants.length < 2) errors.push("Need at least 2 participants");
  if (participants.length > 50) errors.push("Max 50 participants per split");
  const seen = new Set();
  participants.forEach((p, i) => {
    if (!p.name?.trim()) errors.push(`Participant ${i + 1}: name missing`);
    if (!isPayAddressFormat(p.payAddress)) errors.push(`Participant ${i + 1} (${p.name || "?"}): Pay Address format invalid (184-char base64url; verify with SDK isValidPayAddress)`);
    if (seen.has(p.payAddress)) errors.push(`Duplicate Pay Address: ${p.name}`);
    seen.add(p.payAddress);
    if (p.weight !== undefined && (!Number.isFinite(p.weight) || p.weight <= 0)) errors.push(`Participant ${i + 1}: weight must be > 0`);
  });
  if (mode === "many-to-one") {
    if (!collector?.name?.trim()) errors.push("Collector name missing");
    if (!isPayAddressFormat(collector?.payAddress)) errors.push("Collector Pay Address format invalid");
  }
  if (errors.length) return { ok: false, errors, dryRun: true };

  const weights = participants.map(p => p.weight ?? 1);
  const sharesMicro = splitMicro(totalMicro, weights);
  const shares = participants.map((p, i) => ({
    name: p.name.trim(), payAddress: p.payAddress, weight: weights[i],
    micro: sharesMicro[i].toString(), amount: fromMicro(sharesMicro[i]), token,
  }));
  const receivers = mode === "one-to-many" ? shares.length : 1;
  const resourcePairs = receivers + 1; // + change-back pair (docs: automatic)
  const steps = mode === "one-to-many" ? [
    "const keyring = createUserKeyring() // or restore the payer keyring securely",
    "const tb = await TransferBuilder.init()",
    "const resolver = new ParametersDraftResolver(tb, keyring)",
    ...shares.map(s => `resolver.addReceiver({ type: "AnomaAddress", userPublicKeys: decodePayAddress("${s.payAddress.slice(0, 12)}…"), quantity: ${s.micro}n, token }) // ${s.name}: ${s.amount} ${token}`),
    "const resolved = resolver.build(availableResources, chain.forwarderAddress) // selects resources + change-back",
    "const parameters = new PayloadBuilder(resolved).withAuthorization(keyring.authorityKeyPair.privateKey).build()",
    "await backend.estimateFee({ fee_token: \"" + token + "\", transaction: parameters })",
    "const { transaction_hash } = await new TransferBackendClient(BACKEND).transfer(parameters) // LIVE STEP — gated, not run in dry-run",
    "poll backend.transactionStatus(id): New → Proving → Proven → Submitted",
  ] : shares.map(s =>
    `${s.name} pays collector ${collector.name}: ${s.amount} ${token} via own shielded transfer (request link) — addReceiver x1, quantity ${s.micro}n`);

  return {
    ok: true, dryRun: true, title, token, mode,
    total: fromMicro(totalMicro), totalMicro: totalMicro.toString(),
    shares, sumCheck: sharesMicro.reduce((a, b) => a + b, 0n) === totalMicro,
    atomic: mode === "one-to-many",
    proofEstimateSeconds: resourcePairs * PROOF_SECONDS_PER_PAIR,
    proofNote: `Estimate only: ~${PROOF_SECONDS_PER_PAIR}s per resource pair (docs.anoma.net/transfers); ${resourcePairs} pairs incl. change-back.`,
    privacy: {
      onChainVisible: "Protocol Adapter settlement only — amounts and parties are not visible in a shielded transfer (docs).",
      offChainVisible: "Names/weights live only in this local plan and request links you share. Memos are never put on-chain by SembunyiPay.",
      warning: "Mint (deposit) and burn (withdraw) edges are EVM-visible; shielded-to-shielded settlement is the private leg.",
    },
    steps,
    broadcast: "BLOCKED in dry-run: no wallet, no signing, no funds move. Live run needs the payer's own keyring + shielded balance on BNB Chain and explicit confirmation.",
  };
}

export function requestLink(baseUrl, share, title) {
  const req = { payAddress: share.payAddress, amount: share.amount, token: share.token, memo: title?.slice(0, 80) || "" };
  const err = validateRequest(req);
  if (err) throw new Error(err);
  return `${baseUrl.replace(/#.*$/, "")}#req=${encodeRequest(req)}`;
}
