# Video & Submission Pack — SembunyiPay

## Pitch video
- File: `video/sembunyipay-pitch.mp4` (~80 s, 1920×1080, English narration + burned-in subtitles)
- Subtitles: `video/sembunyipay-pitch.srt`
- Rebuild: `python3 video/build.py` (Piper TTS en_US-amy + ffmpeg; scenes in the script)

## X post draft (post only on Paduka's approval; attach pitch video + logo)
> Split the bill, not your privacy. 🧾🔒
>
> SembunyiPay settles group payments on @AnomaPay (BNB Chain) in ONE atomic shielded transfer —
> weighted shares, exact math, no amounts or parties on the public explorer.
>
> Built for the @BNBCHAIN Privacy Hackathon — AnomaPay track: Onchain Privacy Made Easy.
>
> Demo + code: [link] · Dry-run planner, 14/14 tests incl. real Anoma App SDK keyring test.
>
> #BNBChain #AnomaPay #Privacy

(Verify exact handles @AnomaPay / @BNBCHAIN on X before posting; shorten if needed.)

## HackQuest fields (use English locale: hackquest.io/en/… — never zh-cn)
- **Project name:** SembunyiPay
- **Track:** AnomaPay — Onchain Privacy Made Easy
- **One-liner:** Private split bills and group payments on AnomaPay: one atomic shielded
  transfer settles everyone on BNB Chain, with weighted shares and off-chain memos.
- **Description:** SembunyiPay makes onchain privacy easy for the most social payment there is —
  splitting a bill. Enter the total and each participant's AnomaPay Pay Address; SembunyiPay
  computes exact weighted shares (micro-units, largest-remainder, always sums to the bill) and
  builds the Anoma App SDK plan: `ParametersDraftResolver.addReceiver()` per participant, one
  atomic shielded transfer, automatic change-back, fee estimate, proof-time estimate, and status
  polling. A many-to-one mode issues private payment-request links to a collector. Names, weights
  and memos stay off-chain. The demo is an honest dry-run: no signing, no broadcast, no fake
  hashes — but the SDK integration is real and tested (14/14 tests, including keyring → Pay
  Address validation against @anomaorg/anoma-app-sdk 2.0.1). Live settlement is gated behind the
  payer's own keyring, shielded balance, and explicit confirmation.
- **Codebase link:** [after push]
- **Demo link:** [after hosting index.html]
- **Video link:** [after upload]
- **X post link:** [after posting]
- **Logo:** logo-sembunyipay.png (1024×1024)
- **Team:** Ghost404 (Indonesia), solo. LLM-assisted development, human-reviewed.

## Pre-submit checklist (Paduka's taps)
1. Push repo to GitHub (public), paste URL above.
2. Host `index.html` (any static host), paste demo URL.
3. Post X draft with video, paste post URL.
4. HackQuest submit in **English locale**, AnomaPay track, before 15 Jan 2027 23:59 UTC
   (= 16 Jan 2027 06:59 WIB).
