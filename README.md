# SembunyiPay — Private Split Bills on AnomaPay

**Split the bill, not your privacy.** SembunyiPay turns group payments — dinners, rent, arisan,
team lunches — into a single private settlement on **AnomaPay** (BNB Chain). One payer settles
everyone in **one atomic shielded transfer**; amounts and parties never appear on a public explorer.

Built for the **BNB Chain Privacy Hackathon — AnomaPay track, "Onchain Privacy Made Easy" ($10,000)**.

## Why
Public chains make group money socially expensive: split a dinner in USDT on BNB Chain and the
explorer shows who paid whom, how much, and when — forever. AnomaPay already solves shielded
transfers; SembunyiPay makes the *group* experience easy: weighted shares, exact math,
shareable request links, and a plain-language privacy readout before anyone signs.

## How it works
1. Enter the bill (total, token: USDT/USDC/XAN) and participants with their AnomaPay **Pay Addresses**
   (184-char, from `createUserKeyring()` + `getPayAddressFromKeyring()` in `@anomaorg/anoma-app-sdk`).
2. Weighted split in exact micro-units (6 decimals, largest-remainder) — shares always sum to the bill.
3. Mode **one-to-many**: one atomic multi-receiver shielded transfer
   (`ParametersDraftResolver.addReceiver()` per person → `build()` → `PayloadBuilder` authorization →
   fee estimate → backend transfer → status polling). Change-back is automatic.
4. Mode **many-to-one**: each participant gets a payment-request link and pays the collector privately.
5. Names, weights and memos stay **off-chain** — local plan + links you choose to share.

## Honest scope (dry-run)
This repo is a **dry-run planner**: it builds and validates the exact SDK plan and never signs or
broadcasts. No wallet, no funds, no fake transaction hashes. Verified locally against the real
`@anomaorg/anoma-app-sdk@2.0.1` (keyring → Pay Address → validation round-trip in the test suite).
Live settlement needs the payer's own keyring, a shielded balance on BNB Chain, and explicit
confirmation. Mint (deposit) and burn (withdraw) edges are EVM-visible; the shielded settlement
leg is private — we say so in the UI instead of overclaiming. See `RESEARCH.md`.

## Run
```bash
npm install   # @anomaorg/anoma-app-sdk (Node >= 22)
npm test      # 14 tests, incl. real-SDK keyring/Pay Address integration test
# open index.html in any browser for the interactive dry-run demo
```

## Files
- `index.html` — interactive dry-run demo (single file, no build step)
- `lib.mjs` — split math, Pay Address format checks, request links, plan builder, privacy score
- `test/lib.test.mjs` — 14 tests, all passing
- `RESEARCH.md` — verified AnomaPay/SDK facts with sources
- `SUBMISSION.md`, `VIDEO-AND-SUBMISSION.md` — hackathon submission pack
- `video/` — pitch video build script, MP4 + subtitles
- `logo-sembunyipay.png` — 1024×1024 logo

## Roadmap
- Live settlement behind explicit confirmation (fee quote + proof-time estimate already in plan)
- QR request links, recurring splits (rent/subscriptions), group address book with fresh Pay Addresses
- Receipt commitments (SHA-256) so groups can audit privately without publishing amounts

Built by Ghost404 (Indonesia). LLM-assisted development, human-reviewed; dry-run only.
