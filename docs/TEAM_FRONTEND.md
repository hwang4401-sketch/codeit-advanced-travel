# 공통 데이터 조회 화면 전환 (5차 3단계)

## 구현 범위
- 기본 모드는 기존 REST이며, `NORI_CATALOG_MODE=team-preview` 및 `NORI_TEAM_GRAPHQL_URL`을 명시하면 로컬 GraphQL 조회 후보를 사용한다. 엔드포인트는 HTTP 루프백의 명시된 포트와 /api/graphql 경로만 허용한다.
- Next.js 서버에서 GraphQL을 호출하며, NestJS → Prisma → PostgreSQL로 연결된다. 사용자 브라우저에 데이터베이스 접속 정보를 전달하지 않는다.
- 행사·여행지 목록, 국영문, 지역 및 행사 기간 필터, 커서 페이지 이동, 상세, 공공누리 메타데이터를 연결한다.
- 비공개·영문 제목 미완료 데이터는 조회하지 않는다. 빈 목록, 오류, 존재하지 않는 상세를 구분하고 연동 오류를 기존 예시 데이터로 숨기지 않는다.
- 공통 후보의 상세에 없는 정보는 화면에서 숨긴다. 추천·일정은 데이터 혼용을 막기 위해 미리보기에서 비활성화한다. 외부 이미지는 호출하지 않는다.
- 여행지 `places` 및 문자열 ID는 로컬 후보 계약이다. 실제 팀 서버 계약으로 확정된 것이 아니다.

## 로컬 검증
PostgreSQL CLI와 기존 npm 의존성이 설치된 환경에서 저장소 루트 기준:

```bash
npm run build -w @nori/team-api
npm run build -w @nori/frontend
npm run typecheck -w @nori/frontend
npm test
NORI_VERIFY_FRONTEND=yes bash apps/team-api/scripts/verify-disposable.sh
```

임시 PostgreSQL 클러스터에 합성 예시 데이터를 넣고 NestJS와 Next.js production 서버를 루프백에 실행한다. 테스트가 종료되면 임시 서버와 DB를 정리한다. 기존 DB 및 AWS, TourAPI를 변경하거나 호출하지 않는다.

## 검증 결과 (2026-12-28)
- 자동 테스트 53개 통과. 백엔드 및 프론트엔드 빌드, TypeScript 검사 통과.
- 실제 서버 렌더링으로 한·영 목록/상세, 행사/여행지, 지역·기간, 커서, 빈 목록, 비공개·미완료·없는 상세, 권리 메타데이터 및 API 장애 대체 데이터 미표시를 검증했다.
- 기존 REST 목록 및 상세 회귀 검증 통과.
- 실제 팀 운영 데이터, 브라우저 시각 검수, 운영 배포는 미검증이다.

## 다음 게이트
5차 4단계: pnpm/Turborepo 및 CI 통합 후보 검토와 로컬 검증. 팀 최종 GraphQL 계약과 실제 공공 API 수집·번역 연동은 별도 합의 및 검증이 필요하다. AWS는 준비 상태를 유지한다.
