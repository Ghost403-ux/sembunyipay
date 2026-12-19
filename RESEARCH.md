# Research — AnomaPay / Anoma App SDK (verified 2026-12-20)

## Track
- BNB Chain Privacy Hackathon, 15 Dec 2026 – 15 Jan 2027, $65,000 base prizes across nine tracks.
- **AnomaPay — "Onchain Privacy Made Easy" — $10,000**: "Use AnomaPay to make onchain privacy
  easier to use or understand. Technical builds, LLM-assisted projects and non-code entries are welcome."
- Source: https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes
- Anoma's own track guidance suggests new payment experiences (recurring/subscriptions, social payments, etc.)
  using AnomaPay and/or the Anoma App SDK. SembunyiPay = social payment (split bills / group payments).

## What AnomaPay is (official docs)
- "A privacy-preserving payments network built on the Anoma Distributed Operating System that enables
  shielded transfers of any ERC20 token on EVM-compatible blockchains."
  https://docs.anoma.net/anoma-pay-introduction
- AnomaPay V1 live on Ethereum Mainnet, **BNB Smart Chain**, Arbitrum, Monad, Stable; tokens include
  USDC, USDT, USDT0, ETH, WBTC, XAN (same page).
- Architecture: user intent → Transaction Service → Proving Service → Protocol Adapter `execute()` settles
  Anoma Resource Machine transactions on the EVM host chain; gas/hardware abstraction.
  https://docs.anoma.net/anoma-pay-architecture

## SDK facts (docs + locally verified against installed package)
Package: `@anomaorg/anoma-app-sdk` — docs say `npm install @anomaorg/anoma-app-sdk`, Node ≥ 22.
https://docs.anoma.net/getting-started · https://docs.anoma.net/sdk-overview

Verified locally 2026-12-20 with **v2.0.1** actually installed and executed (test suite, test 14):
- `createUserKeyring()` → `{ authorityKeyPair, nullifierKeyPair, encryptionKeyPair, discoveryKeyPair, storageKey }`
  (four cryptographic key pairs, matching docs "Key Management").
- `getPayAddressFromKeyring(keyring)` / `encodePayAddress(extractUserPublicKeys(keyring))` →
  **184-char base64url Pay Address**; `isValidPayAddress(addr) === true`; garbage → `false`.
- `decodePayAddress(addr)` → `{ authorityPublicKey, discoveryPublicKey, encryptionPublicKey, nullifierKeyCommitment }`.
- `PAY_ADDRESS_BYTE_LENGTH = 135`, `MAX_DECIMALS = 6`.
- Exports include `TransferBuilder`, `ParametersDraftResolver`, `PayloadBuilder`, `initSdk`.
- Honest gaps vs docs: docs' `initWasm()` and `allSupportedChains` are **not** exported by v2.0.1
  (docs may lag/lead the package); `TransferBuilder.init()` in this sandbox failed with `fetch failed`
  (it loads remote WASM/backend resources) — so no live transfer was attempted or claimed.

## Transfers (https://docs.anoma.net/transfers)
- **Mint** EVM → shielded pool (Permit2 authorization to forwarder contract, private resource created).
- **Transfer** shielded → shielded: "Neither the amount nor the parties are visible on-chain";
  change-back resource created automatically for the remainder.
- **Burn** shielded pool → EVM (`addReceiver({ type: "EvmAddress", ... })`).
- **Multiple receivers**: call `addReceiver` multiple times before `build()` → several recipients in a
  **single atomic transaction**; resolver selects minimum resources. ← SembunyiPay's core primitive.
- Fee: `backend.estimateFee({ fee_token: "USDC"|"USDT"|"WETH"|"XAN", transaction })`; may fluctuate ≤5%.
- Proving: ~20 s per resource pair; simple transfer ~60 s total. Status lifecycle:
  `New → Proving → Proven → Submitted` (terminal failures `Failed`, `Unprocessable`); poll `transactionStatus`.
- Backend client: `new TransferBackendClient("https://backend.anoma.money")` (per docs examples).

## Design decisions from research
1. Split settlement = one multi-receiver shielded transfer (atomic, one proof flow) instead of N public payments.
2. Exact micro-unit math (6 decimals, `MAX_DECIMALS`) with largest-remainder so shares always sum to the bill.
3. Names/weights/memos stay off-chain (local plan + shareable request links); only shielded resources settle.
4. Dry-run gate: planner emits the exact SDK steps but never signs/broadcasts; live run needs the payer's
   own keyring + shielded BNB Chain balance + explicit confirmation. Mint/burn edges remain EVM-visible —
   stated honestly in UI/README instead of overclaiming end-to-end invisibility.
