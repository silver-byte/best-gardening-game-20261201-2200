# BUILD-REPORT — Verdant Vale (best-gardening-game-20261201-2200)

- Slug: best-gardening-game-20261201-2200
- Competition: https://make.fun/bounty/best-gardening-game-20261201-2200
- Opened 2026-12-01 22:00 Beijing, deadline 2026-12-03 06:00 Beijing
- Prize pool $100, top 50 split; AI judge pairwise screenshot + code-outline ranking
- Machine: kafka (Kamatera); workdir /data/apps/makefun/gardening-game-20261202
- Repo: https://github.com/silver-byte/best-gardening-game-20261201-2200 (public, pushed)

## Status: READY-FOR-REVIEW — NOT YET SUBMITTED
- result.json: status ready-for-review, commit 0e805d47ab1a9d92cf273fa513f2fa3a4eb94e5b
- Waiting on: owner's approval on the review card in the dedicated chat ("批准，提交").
  Jury re-review voted 2-1 APPROVE (2026-12-02 20:28 Beijing). Owner has not voted yet.

## Build history
- P1/P2/P3 (DS deepseek-v4-flash): built 2026-12-02 08:48 Beijing, commit e166490.
  kit check failed 1 item: thinking_reproduces (main.ts byte-identical to kit starter).
  Screenshots were also 3x identical frames (staging broken).
- Fix v1 (Gemini 3.5 Flash Lite): SILENT EXIT in ~2 min — taskbook named a wrong kit path
  (/data/apps/makefun/gardening-game-20261201-2200-kit, missing); no commit, no change.
- Fix v2 (Xuanyuan gpt-6.2-sol): commit 18ac0758 — main.ts gained 19 authored lines
  (entry descriptor + FNV-1a feature hash in dossier), 3 distinct staged screenshots.
  kit check 15 passed 0 failed; grader_sim PASS; screenshots verified distinct.
- Fix v3 / jury revise (Xuanyuan): commit 0e805d47 — jury's 5 fixes: 3D watering can in hand
  with droplet particles, per-crop inventory panel, 14-day season calendar strip,
  one consistent camera preset, bed-hover tooltip + post-season summary panel.
  kit check 15 passed 0 failed; grader_sim PASS; dossier byte-identical across 2 runs.

## Verification (fix3, 2026-12-02 19:47 Beijing)
- kit check: 15 passed, 0 failed, 7 skipped, 3 checked at submission
- thinking_reproduces PASS: 1303/1313 lines authored (99.2%)
- Screenshots 1280x720, <=262144 bytes, distinct sha256; pixel diffs 35.58% / 41.86% / 44.20%
- Headless Chromium: zero console errors; watering, seeds, calendar, hover, restart exercised

## Jury
- First sitting: 0-3 REVISE (criterion 1: no can in hand, harvest scalar, Day X/14 not a calendar)
- Re-review: 2-1 APPROVE (Xuanyuan REVISE — hover tooltip not staged in any still;
  Nemotron APPROVE; Hydrogen APPROVE via lite fallback, text-only, discounted weight).
  Open point: stage the bed-hover tooltip into 2-play to flip seat 1. Majority approves as-is.

## Submit (pending owner approval)
- Command (kafka): python3 /data/apps/makefun/gardening-game-20261202/vault_client.py submit
  best-gardening-game-20261201-2200 "<title>" 0e805d47ab1a9d92cf273fa513f2fa3a4eb94e5b
  /data/apps/makefun/gardening-game-20261202/repo /data/apps/makefun/gardening-game-20261202/bundle.tar.gz
- Submit exactly once; if receipt is lost, check platform status before deciding; never blindly resubmit.
- After submit: fleet-report submitted from the machine, close out claims + board + registry,
  report submission id / claim code to owner.
