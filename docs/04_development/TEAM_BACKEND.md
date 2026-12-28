# 공통 백엔드 2차 게이트 — 2026-12-28

## 구현 및 검증
- 새 앱 `apps/team-api`: NestJS + GraphQL + Prisma 8 RC + PostgreSQL의 실제 읽기 경로.
- 기존 앱과 5차 1단계 가공 모듈은 유지. 현 후보는 문자열 ID 및 Content/ContentImage 형식이며 공통 확정 명세를 대신하지 않는다.
- `events`: 국·영 제목 검색, 지역, 기간, 종료 제외, KST 기준 진행 중 우선, 최대 50건/페이지, 검색 조건과 연결된 커서. 커서는 오프셋 기반으로 동시 데이터 변경 시 페이지 일관성 보장 못 함.
- `content`: 공개/영문 제목 보유 상세, 이미지 최대 10장/공공누리 메타데이터, 없는 항목은 null. 수집/번역/공공 API를 호출하지 않는다.
- `/health`: DB 읽기 성공 기준 HTTP 상태, 실패 시 503.
- 5차 2단계 당시 목록은 행사만 제공. 여행지 목록, 조회수 쓰기, 인증, 댓글, 프론트엔드 목록과 상세의 실제 전환, 정기 수집 및 번역은 미완료.
- 저장 시 제목 공백 및 날짜 순서 정제는 최종 수집 계약에서 보장해야 한다. 후보 조회 정책은 운영 서비스 확정 정책이 아니다.

## 버전
NestJS 12.0.1, Nest GraphQL/Apollo driver 14.2.2, Prisma ORM 8.0.0-rc.24 및 CLI 8.0.0-rc.34. Apollo 6/GraphQL 17은 이 드라이버에서 peer dependency 충돌이 확인되어 Apollo 5.5.5, express integration 1.1.2, GraphQL 16.14.2로 검증했다. Prisma RC 패키지 deprecated 경고가 있어 팀 최종 버전 확정 전 운영 전환 금지. 기존 npm workspace/lock을 유지하며 pnpm/Turborepo 전환은 별도 게이트다.

## 로컬 검증 실행
```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run build -w @nori/team-api
node apps/team-api/scripts/verify-runtime-config.js
bash apps/team-api/scripts/verify-disposable.sh
npm test
```
PostgreSQL CLI가 필요하다. 임시 클러스터/임의 포트/예시 6건으로 검증한 뒤 종료 및 삭제한다. 기존 DB에는 변경하지 않는다. AWS Secret이나 공공 API 인증키를 사용하지 않는다.

## 결과
- 기존 47개 자동 테스트 통과, 신규 실제 PostgreSQL/NestJS/GraphQL 통합 시나리오 완료, 원격 DB 승인/TLS 가드 검증.
- AWS는 [준비 문서](../../infra/aws/README.md) 및 Pulumi·Dockerfile 설정만. 실제 AWS 작업 없음.
- 다음: 최종 공통 계약 확정, 프론트엔드 목록 및 상세 전환, 패키지 관리자/CI 통합. 팀 공식 저장소 반영, 배포는 별도 승인.

## 5차 3단계 후속
여행지 목록 후보 및 Next.js 목록·상세 연결을 구현하고 실제 로컬 서버 통합을 검증했다. 최신 결과 및 미확정 범위는 [공통 조회 화면](TEAM_FRONTEND.md)을 참고한다.

5차 4단계부터 개발 기본 명령은 pnpm으로 전환했다. 위 npm 방식은 초기 검증 기록 및 Dockerfile 후보 호환 경로이며 최신 실행은 [모노레포 개발 환경](../02_architecture/TEAM_MONOREPO.md)을 참고한다.

5차 5단계는 로컬 전용 TourSource 저장 계약을 추가해 정제 및 번역 제목 검수를 공개 Content와 연결했다. 기존 운영 DB 변경 금지. [최신 수집·검수 결과](../03_data/TEAM_INGESTION.md).
