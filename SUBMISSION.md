# Submission — SembunyiPay (AnomaPay track)

- **Project name:** SembunyiPay
- **Tagline:** Split the bill, not your privacy — private group payments on AnomaPay (BNB Chain).
- **Track:** AnomaPay — Onchain Privacy Made Easy ($10,000), BNB Chain Privacy Hackathon
  (15 Dec 2026 – 15 Jan 2027; submissions close 15 Jan 2027 23:59 UTC).
- **Category:** Social / group payments (split bills, rent, arisan) via Anoma App SDK multi-receiver transfers.

## What it does
Weighted split-bill planner that settles a whole group in **one atomic shielded transfer** on
AnomaPay: exact micro-unit shares (largest-remainder, always sums to the bill), 184-char Pay
Address validation, many-to-one request links, fee/proof-time estimates, and a plain-language
privacy readout. Names/weights/memos never go on-chain.

## Proof of work
- Interactive dry-run demo: `index.html` (single file).
- `lib.mjs` + **14/14 tests passing**, including a real integration test against installed
  `@anomaorg/anoma-app-sdk@2.0.1`: `createUserKeyring()` → 184-char Pay Address →
  `isValidPayAddress()` true → `decodePayAddress()` returns the four public keys.
- `RESEARCH.md` cites official docs (docs.anoma.net) and notes honest gaps
  (docs' `initWasm`/`allSupportedChains` absent in SDK 2.0.1; `TransferBuilder.init()` needs
  remote resources — no live transfer attempted or claimed).

## Honest gate
Dry-run only: no wallet, no signing, no broadcast, no fake hashes. Live settlement requires the
payer's own keyring + shielded BNB Chain balance + explicit confirmation. Mint/burn edges are
EVM-visible; shielded settlement is the private leg.

## Links (fill at submit time — Paduka's tap)
- Codebase: [GitHub repo URL after push]
- Demo: [hosted index.html URL]
- X post: [post URL after posting]
- Video pitch: `video/sembunyipay-pitch.mp4` (+ `.srt`)
- Logo: `logo-sembunyipay.png` (1024×1024)

LLM-assisted development, human-reviewed.
