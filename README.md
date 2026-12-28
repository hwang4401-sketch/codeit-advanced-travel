# Nori — 한국 여행 탐색 서비스 MVP

외국인 여행객이 한국의 축제와 여행지를 탐색하는 독립적인 검토용 MVP입니다. 팀 공식 저장소 또는 최종 합의된 명세는 아닙니다.

## 로컬 실행

개발 환경은 Node.js 24.24.0(.nvmrc)과 pnpm 12.23.0을 권장합니다. 5차 4단계는 macOS Node.js 24.24.0에서 검증했습니다. pnpm 버전은 루트 packageManager에 고정합니다. 기존 AWS Dockerfile 검증용 npm 잠금파일은 임시 유지합니다.

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
```

터미널을 두 개 열고 각각 실행합니다.

```bash
# 터미널 1: 로컬 API (4000번 포트)
pnpm dev:api

# 터미널 2: Next.js 프론트엔드 (3100번 포트)
pnpm --filter @nori/frontend dev
```

- 메인 화면: http://localhost:3100
- 축제·여행지 탐색: http://localhost:3100/explore
- 예시 상세: http://localhost:3100/explore/demo-1
- 여행 추천·일정: http://localhost:3100/plan
- API 상태: http://127.0.0.1:4000/health
- 기존 프로토타입: 별도 터미널에서 `pnpm dev:web` (3000번 포트)

기본 실행은 예시 데이터만 사용하며 실제 TourAPI 및 유료 AI 서비스를 호출하지 않습니다.

## 현재 구현과 후속 범위

- 구현: 메인 화면, 목록·검색·지역 필터·상세, 한·영 전환, 오류·빈 상태 처리.
- 구현: TourAPI 수집 준비, 원문 임시 저장, 중복 및 실패 방지, 영어 제목 초안·검수, 검수 완료 데이터의 선택적 로컬 조회.
- 구현: 위치 후보 수집·독립 검수, 승인 좌표의 직선 거리 기반 일정 (모의 데이터).
- 구현: 원문 기반 구조화, 한·영 관람 안내, 관심사·지역·기간 추천, 예시 일정·가상 동선.
- 구현(5차 6단계): 잘못된 목록 레코드·기간 경계·페이지 계산 보완, 모바일 탐색·한영 전환 수정 및 실제 로컬 브라우저 회귀 검증.
- 구현(5차 5단계): 모의 관광공사 목록 응답 → 원문 정제 → 공통 PostgreSQL 비공개 저장 → 영문 제목 검수 → 공개 GraphQL/Next.js 연동. 실제 외부 호출 제외.
- 구현(5차 4단계): pnpm·Turborepo 개발 환경, 공통 패키지 의존 관계와 PR용 CI 후보. AWS Dockerfile과 기존 npm 호환 경로는 유지.
- 구현(5차 3단계): 명시적 로컬 GraphQL 미리보기에서 행사·여행지 목록/상세 연결 및 실제 Next.js 서버 렌더링 통합 검증. 기존 REST 기본 모드 유지.
- 구현(5차 2단계): 별도 NestJS·Prisma 8·PostgreSQL 조회 후보와 로컬 통합 검증, AWS 설정 준비. 기본 화면은 기존 API 유지.
- 구현(5차 1단계): 공통 GraphQL 상세 계약 조회·가공 검증. 기본 화면과 실제 공통 서버 연결은 아직 변경하지 않음.
- 미완료: 실제 API 인증 및 응답 검증, 자동 번역·AI 정보 가공, 실제 이미지·지도·인증·댓글, 팀 공통 DB와 배포.
- 검증: 2026-12-28 기준 자동화 테스트 59개, TypeScript 검사, Next.js/NestJS 빌드와 임시 PostgreSQL 기반 통합 검증 통과. Node 24.24.0에서 실제 Chrome 헤드리스 화면·키보드 검증도 통과했습니다. 실물 기기와 운영 검증은 별도입니다.

## 문서 안내

| 목적 | 문서 |
|---|---|
| 처음 보는 개발자 | [폴더 구조 및 역할](docs/PROJECT_STRUCTURE.md), [작업 규칙](AGENTS.md) |
| 기획·디자인 | [MVP 범위](docs/MVP.md), [디자인 방향](DESIGN.md), [관광 목록·상세](docs/CATALOG.md) |
| 기술 설계 | [아키텍처](docs/ARCHITECTURE.md), [데이터 처리](docs/DATA.md), [프론트엔드 전환](docs/FRONTEND_MIGRATION_PLAN.md) |
| 외부 데이터 | [TourAPI 인증키 준비](docs/API_KEY_SETUP.md) |
| 고도화 | [관광정보·추천·일정](docs/TRAVEL_GUIDE.md), [AI 관광정보 가공 제안](docs/AI_ENRICHMENT_PLAN.md) |
| 팀 검토 | [팀 계약 점검](docs/TEAM_COMPARISON.md), [공통 데이터 연동](docs/TEAM_DATA_INTEGRATION.md), [공통 백엔드](docs/TEAM_BACKEND.md), [공통 조회 화면](docs/TEAM_FRONTEND.md), [모노레포 개발 환경](docs/TEAM_MONOREPO.md), [관광정보 수집·검수 저장](docs/TEAM_INGESTION.md), [5차 통합 검수](docs/TEAM_INTEGRATION_QA.md), [후속 고도화 계획](docs/NEXT_ENHANCEMENT_ROADMAP.md), [AWS 준비](infra/aws/README.md), [AWS 운영 범위·비용 제안](docs/AWS_COST_AND_SCOPE.md), [결정 기록](docs/DECISIONS.md) |
| 협업·검증 | [협업 절차](docs/CONTRIBUTING.md), [검증 기준](docs/TESTING.md) |

전체 빌드·타입 검사: `pnpm check`. 임시 PostgreSQL 통합 검증: `pnpm verify:integration` (PostgreSQL CLI와 Bash 필요).

기능별 브랜치와 PR을 통해 검토하고, 팀 공식 저장소 반영은 팀 합의 후 별도로 진행합니다.
