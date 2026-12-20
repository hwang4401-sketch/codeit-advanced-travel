# TourAPI official application and secure testing

Official free Korean tourist data service: https://www.data.go.kr/data/15101578/openapi.do (KorService2; 2026-12-14 update). English reference service: https://www.data.go.kr/data/15101753/openapi.do (not a substitute for team-approved Google NMT).

1. Sign in to **your own** data.go.kr account and press **활용신청** for "한국관광공사_국문 관광정보 서비스_GW". Confirm approval in the account's OpenAPI applications section; retrieve the decoding service key. Approval **has not been confirmed** in this project.
2. Never paste the key in GitHub, a pull request, chat, or a public screenshot. Set `TOUR_API_KEY` in a private local environment, not in a tracked file.
3. `node scripts/collect-tour.js` makes **zero** network calls by default.
4. After authorized key is available, `node scripts/collect-tour.js --live` makes **at most three calls** (one page each for events and types 12/14); previews counts without saving. `--live --apply` stores Korean source items **only** in ignored `.cache/nori.db`.
5. Raw Korean titles **are not published** as English. Verify response schema, daily quotas and each image's attribution/use conditions before implementing Google NMT translation and a publishing gate.

This implementation does not register a portal account, apply on behalf of the user, deploy, or invoke paid translation. For account-bound steps use the official portal in a signed-in browser.
