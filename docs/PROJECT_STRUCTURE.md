# 프로젝트 폴더 구조 및 파일 역할

현재 Git에서 관리하는 코드와 문서를 기준으로 정리합니다. 기능별 책임을 분리한 모노레포이며 폴더를 임의 이동하지 않았습니다.

```text
codeit-advanced-travel/
├── .github/workflows/ci.yml       # PR 자동 테스트
├── apps/
│   ├── api/
│   │   ├── server.js              # 로컬 목록·상세 API, 상태 응답
│   │   ├── repository.js          # SQLite 저장·검수 조회
│   │   ├── tour-client.js         # 외부 요청 제한 및 오류 처리
│   │   ├── tour-adapter.js        # 관광 원본 데이터 정제
│   │   ├── tour-import.js         # 일괄 수집 및 중복 처리
│   │   ├── tour-translation.js    # 원문 버전·번역 초안 검증
│   │   └── package.json
│   ├── frontend/
│   │   ├── app/
│   │   │   ├── page.tsx           # 메인 화면
│   │   │   ├── layout.tsx         # 공통 레이아웃
│   │   │   ├── i18n.ts            # 한·영 화면 문구
│   │   │   ├── styles.css.ts      # Vanilla Extract 스타일
│   │   │   ├── language/route.ts  # 언어 전환
│   │   │   ├── plan/page.tsx      # 여행 추천 및 일정
│   │   │   └── explore/
│   │   │       ├── page.tsx       # 목록·검색·지역 필터
│   │   │       └── [id]/page.tsx  # 상세 페이지
│   │   ├── next.config.mjs
│   │   ├── next-env.d.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   ├── team-api/                  # NestJS·GraphQL·Prisma 조회 후보
│   │   ├── src/tour-staging.ts   # 전용 원문 저장·검수 트랜잭션
│   │   ├── src/prisma/           # 로컬 Content·TourSource 계약
│   │   └── scripts/              # 수집 연결, 검수 및 임시 DB 통합 검증
│   └── web/                       # 초기 HTML/CSS 프로토타입
│       ├── landing.js
│       ├── server.js
│       ├── style.css
│       └── package.json
├── packages/
│   ├── shared/
│   │   ├── catalog.js             # 예시 데이터·검색·날짜·언어
│   │   ├── travel-guide.js        # 원문 구조화와 문화 안내
│   │   ├── travel-planner.js      # 추천·일정·가상 동선
│   │   ├── status.js              # 상태 계약
│   │   └── package.json
│   └── ui/README.md                # 공용 UI 확장 후보
├── infra/
│   ├── schema.sql                 # SQLite 스키마
│   └── README.md
├── scripts/
│   ├── collect-tour.js            # 제한된 원문 수집
│   └── review-tour.js             # 로컬 번역 초안 및 검수
├── test/
│   ├── frontend-scaffold.test.js # 프론트엔드 구성 검사
│   ├── landing.test.js           # 메인 화면 검증
│   ├── repository.test.js        # 저장소·어댑터 검증
│   ├── smoke.test.js             # HTTP·검색·언어 통합 검증
│   ├── tour-client.test.js        # 수집·저장 안정성 검증
│   ├── travel-guide.test.js       # 가공 계약 검증
│   ├── travel-planner.test.js     # 추천·일정 검증
│   └── tour-translation.test.js   # 번역·검수 및 CLI 검증
├── docs/
│   ├── PROJECT_STRUCTURE.md
│   ├── MVP.md
│   ├── ARCHITECTURE.md
│   ├── CATALOG.md
│   ├── DATA.md
│   ├── API_KEY_SETUP.md
│   ├── FRONTEND_MIGRATION_PLAN.md
│   ├── TRAVEL_GUIDE.md
│   ├── AI_ENRICHMENT_PLAN.md
│   ├── TEAM_COMPARISON.md
│   ├── CONTRIBUTING.md
│   ├── DECISIONS.md
│   └── TESTING.md
├── README.md                     # 프로젝트 시작점
├── AGENTS.md                     # 개발·AI 작업 규칙
├── DESIGN.md                     # 시각적 설계 방향
├── .gitignore
├── package.json                   # 공통 실행 및 pnpm 버전 고정
├── pnpm-workspace.yaml            # 워크스페이스 범위 및 로컬 패키지 연결
├── pnpm-lock.yaml                 # 기본 개발 의존성 잠금
├── turbo.json                     # 빌드·타입 검사 실행 구조
└── package-lock.json              # 기존 npm Dockerfile 후보 호환용
```

`node_modules/`, `.next/`, `.cache/`, 인증키 파일 등 로컬 산출물은 트리와 공개 저장소에서 제외합니다. Next.js 개발 도구가 생성하는 로컬 안내 파일은 현재 관리 대상이 아닙니다.

## 개발자가 먼저 읽을 순서

[README](../README.md) → [MVP](MVP.md) → [기술 설계](ARCHITECTURE.md) → [데이터 처리](DATA.md) → [협업](CONTRIBUTING.md) → [검증](TESTING.md).

폴더 구조는 개인 MVP의 현재 구현이며 팀 최종 프레임워크 및 레이어 구조와 동일하다고 가정하지 않습니다.
