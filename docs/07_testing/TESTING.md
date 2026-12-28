# 검증 기준 및 현재 상태

## 단계

G0 개인 저장소·문서 준비 → G1 로컬 실행 및 예시 계약 → G2 팀 요구사항 대조 → G3 구현 및 자동화 테스트 → G4 통합 시연 → G5 승인된 배포 순서로 검증합니다.

## 실행 명령

```bash
pnpm check
pnpm verify:runtime
pnpm verify:integration
```

## 검증 범위 (2026-12-21)

- 자동화 테스트 22개: 프론트엔드 구성, 메인 응답, 목록·상세·검색 및 HTTP 오류, 한국어·영어 예시 조회, SQLite 저장, TourAPI 모의 수집 및 중복·실패 방지, 검수 완료 조건과 CLI.
- TypeScript 검사 통과. 이전 프론트엔드 단계에서 webpack 빌드 및 독립 실행 HTTP 시연 검증 통과.
- 현재 실제 외부 API 응답, 팀 DB/GraphQL, 인증, 이미지 권리, 실제 브라우저 반응형·키보드 검수, 배포는 미완료.

기능별 검증 후 커밋·푸시·PR을 작성하며, 미확인 범위를 명시합니다. 5차 4단계 CI 후보는 Node 24 및 pnpm의 고정 잠금파일 설치, 자동 테스트, 빌드, 타입 검사, DB 런타임 가드 및 임시 PostgreSQL 기반 양쪽 API 경로를 검증합니다. GitHub Actions 실행은 별도 PR 또는 수동 실행이 필요합니다. [모노레포 개발 환경](../02_architecture/TEAM_MONOREPO.md) 참고.

5차 5단계: 합성 관광 API 응답부터 PostgreSQL 원문 저장·검수·공개 GraphQL 및 Next.js SSR까지 실제 로컬 검증. 전체 자동 테스트 59개 통과. [세부 검증](../03_data/TEAM_INGESTION.md).

5차 6단계: Node 24.24.0 전체 59개 테스트, 빌드·타입 검사, 런타임 가드 11개 및 임시 PostgreSQL 목록 경계 검증, 실제 Chrome 헤드리스 회귀 통과. 실물 기기·운영은 미검증. [검증 결과](TEAM_INTEGRATION_QA.md).
