# 기술 설계 — 개인 MVP 기준

## 구성

- `apps/frontend`: Next.js App Router, React, TypeScript, Vanilla Extract 화면.
- `apps/api`: Node.js 내장 HTTP 기반 로컬 API, TourAPI 수집 및 번역 검수 로직.
- `apps/web`: 기존 HTML/CSS 프로토타입. 비교 및 회귀 검증용으로 유지.
- `packages/shared`: 공통 목록 검색·날짜·언어 처리 및 상태 계약.
- `packages/ui`: 공용 UI 확장 후보. 아직 구현 없음.
- `infra`: SQLite 스키마 및 향후 인프라 구성 후보.
- `scripts`: 승인된 수집과 로컬 검수 명령, `test`: 자동화 검증.

[전체 폴더 구조](PROJECT_STRUCTURE.md)를 참고합니다.

## 데이터 흐름

```mermaid
flowchart LR
    A[TourAPI] --> B[수집 및 유효성 검사]
    B --> C[(한국어 원문 임시 저장)]
    C --> D[영어 제목 초안 및 검수]
    D --> E[검수 완료 데이터 선택적 조회]
    F[예시 데이터] --> G[기본 로컬 API]
    G --> H[Next.js 화면]
```

현재 기본 실행은 예시 데이터만 제공하며 실제 API 호출이나 공개 데이터 전환은 승인되지 않았습니다.

## 팀 공통 계약 검토

초기 npm Workspaces와 로컬 HTTP, SQLite는 회귀 검증용으로 유지합니다. NestJS, GraphQL, PostgreSQL/Prisma, pnpm·Turborepo는 개인 검토용 후보에 구현했습니다. 팀 최종 계약 및 Docker·클라우드 실제 운영은 별도 합의 후 검증합니다. 공통 계약은 콘텐츠 ID·유형·날짜·언어·이미지, 목록·상세 응답, 인증 및 댓글 권한, 실패·중복 처리, 디자인 토큰, 환경변수 및 배포를 검토하고 [결정 기록](../08_collaboration/DECISIONS.md)과 테스트에 반영합니다.

5차 5단계 공통 PostgreSQL 후보에는 원문·검수 상태 TourSource와 비공개 Content의 1:1 저장, 수동 제목 승인 및 GraphQL 공개 경로를 연결했다. 기존 SQLite 자료와 혼용하지 않는다. [수집·검수 설계](../03_data/TEAM_INGESTION.md) 참고.
