# Nori 프로젝트 문서 목차

## 발표 순서

1. [프로젝트 소개 및 실행](../README.md)
2. [MVP 범위](01_planning/MVP.md)
3. [폴더 구조](02_architecture/PROJECT_STRUCTURE.md) → [기술 아키텍처](02_architecture/ARCHITECTURE.md) → [모노레포](02_architecture/TEAM_MONOREPO.md)
4. [백엔드](04_development/TEAM_BACKEND.md) → [프론트엔드](04_development/TEAM_FRONTEND.md)
5. [공공 API 수집·정제·저장·검수](03_data/TEAM_INGESTION.md)
6. [통합 검증 결과](07_testing/TEAM_INTEGRATION_QA.md)
7. [문서 관리 및 작성 규칙](08_collaboration/DOCUMENTATION_GUIDE.md)
8. [추가 고도화](05_enhancement/NEXT_ENHANCEMENT_ROADMAP.md) → [AWS 비용·운영 범위](06_infrastructure/AWS_COST_AND_SCOPE.md)

현재는 개인 로컬 통합 후보(5차 6단계 완료)이며 팀 최종 계약 및 운영 배포가 아니다. 자동 테스트 59개 및 임시 PostgreSQL·Chrome 헤드리스 통합 검증 통과. 실제 TourAPI·AI 호출, 운영 DB·AWS 배포는 미완료.

## 분류별 문서

### 01. 기획·요구사항

- [MVP 범위](01_planning/MVP.md)
- [관광정보 목록·상세](01_planning/CATALOG.md)

### 02. 기술 아키텍처

- [기술 설계](02_architecture/ARCHITECTURE.md)
- [전체 폴더 구조](02_architecture/PROJECT_STRUCTURE.md)
- [pnpm·Turborepo 개발 환경](02_architecture/TEAM_MONOREPO.md)

### 03. 데이터 수집·가공

- [데이터 처리 기준](03_data/DATA.md)
- [TourAPI 인증 준비](03_data/API_KEY_SETUP.md)
- [공공 데이터 수집·저장·검수](03_data/TEAM_INGESTION.md)
- [공통 데이터 연동](03_data/TEAM_DATA_INTEGRATION.md)

### 04. 프론트엔드·백엔드

- [Next.js 공통 조회 화면](04_development/TEAM_FRONTEND.md)
- [NestJS·GraphQL 백엔드](04_development/TEAM_BACKEND.md)
- [공통 계약 검토](04_development/TEAM_COMPARISON.md)
- [프론트엔드 전환 계획](04_development/FRONTEND_MIGRATION_PLAN.md)

### 05. 기능 고도화

- [관광정보·추천·일정](05_enhancement/TRAVEL_GUIDE.md)
- [AI 가공 제안](05_enhancement/AI_ENRICHMENT_PLAN.md)
- [후속 단계 계획](05_enhancement/NEXT_ENHANCEMENT_ROADMAP.md)

### 06. 인프라·배포

- [AWS 구성·비용 제안](06_infrastructure/AWS_COST_AND_SCOPE.md)

### 07. 검증·품질관리

- [검증 기준](07_testing/TESTING.md)
- [5차 6단계 통합 검증](07_testing/TEAM_INTEGRATION_QA.md)

### 08. 협업·의사결정

- [개발·협업 절차](08_collaboration/CONTRIBUTING.md)
- [기술 결정 기록](08_collaboration/DECISIONS.md)
- [문서 관리 및 작성 가이드](08_collaboration/DOCUMENTATION_GUIDE.md)
