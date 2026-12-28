# 5차 6단계 — 통합 검수

2026-12-28, 개인 로컬 통합 후보의 검증 결과입니다. 팀 계약 확정·운영 배포를 의미하지 않습니다.

## 데이터 흐름

TourAPI 합성 응답 → 서버 정제 → PostgreSQL TourSource 비공개 원문 → 제목 번역 초안·승인 → Content 공개 → NestJS / GraphQL → Next.js 목록·상세.

## 발견 및 수정

- 유효하지 않은 ID, 공백만 있는 제목, 역전된 행사 날짜를 목록 페이지 계산 전에 제외하여 잘못된 커서와 목록/상세 불일치를 방지한다.
- 기간 마지막 날의 시간 값도 포함하고 같은 달력 날짜의 시작·종료를 허용한다.
- 언어 전환은 같은 출처의 상대 경로로 돌아가며 검색 조건을 유지한다. 외부 및 이중 슬래시 경로를 거부한다.
- 좁은 화면의 메뉴 줄바꿈, 탐색 필터의 폭과 포커스를 개선한다.

## 재현

```bash
pnpm check
pnpm verify:runtime
pnpm verify:integration
# 설치된 Chrome으로 화면·키보드 회귀를 추가 검증 (macOS 예시)
NORI_VERIFY_BROWSER=yes NORI_BROWSER_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" pnpm verify:integration
```

Node 24.24.0 기준 단위·회귀 59/59, 빌드·타입 검사, 런타임 가드 11/11, 실제 임시 PostgreSQL 기반 통합 테스트를 통과했다. 목록 경계 테스트는 기본 통합 검증에 포함된다. 별도 실제 Chrome 헤드리스 1280·768·360·320px 검증에서 키보드 건너뛰기, 언어·검색 조건 유지, 여행지 필터·상세 탐색, 일정 기능 비활성화 안내, 가로 넘침 및 외부 요청/JS 오류 부재를 확인했다. Chrome은 격리된 새 프로필을 사용한다.

## 범위 및 다음 게이트

실물 모바일 기기·전체 접근성 인증·실제 TourAPI 응답·자동 번역/AI·팀 공통 DB 및 계약·CI 원격 실행·AWS 배포는 미검증이다. 기본 REST 경로는 유지하고 공통 GraphQL은 명시적 로컬 미리보기다. 실제 외부 호출, 운영 자원 생성, 비용 발생은 없었다. 다음은 팀 계약 확정과 실데이터 준비이며 [후속 고도화 계획](../05_enhancement/NEXT_ENHANCEMENT_ROADMAP.md)을 참고한다.
