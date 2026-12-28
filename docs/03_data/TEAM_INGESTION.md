# 공공 관광정보 수집·검수·저장 통합 (5차 5단계)

## 구현 범위
공통 PostgreSQL 조회 후보에 관광공사 목록 수집 경계를 연결했다. 최종 팀 명세 또는 운영 DB 마이그레이션이 아니다. 수집/검수 쓰기 경로와 GraphQL 조회 경로를 분리한다.

```mermaid
flowchart LR
  A[TourAPI 목록 응답] --> B[수집 제한·정제·중복 검사]
  B --> C[(TourSource 원문·검수 상태)]
  B --> D[(Content 비공개)]
  C --> E[영문 제목 초안·수동 승인]
  E --> D
  D --> F[NestJS GraphQL 공개 조회]
  F --> G[Next.js 목록·상세]
```

- 기존 TourAPI 클라이언트 및 수집 모듈을 재사용한다. 이번 검증은 HTTP 응답을 주입한 모의 전송만 사용하며 실제 외부 요청은 없다. 리다이렉트를 금지한다.
- 행사 15, 관광지 12, 문화시설 14를 구분하고 지역 코드 및 달력 날짜를 검증한다. 지역 코드가 없으면 기존 주소 매핑을 사용한다. 명시적으로 충돌하는 분류/지역은 건너뛴다.
- 원본의 허용 목록 필드만 `TourSource.rawJson`에 보존한다(최대 32KiB). 인증키나 임의 응답 필드는 저장하지 않는다.
- `TourSource`는 출처 ID와 보정 전 원문, 원문 버전 해시, 제목 초안 및 검수 상태를 저장한다. `Content`는 공개 조회 모델이다. 출처 ID에 대응하는 `tour-<sourceId>` Content와 1:1 관계 및 트랜잭션으로 묶는다.
- 첫 수집은 Content 비공개 및 영문 제목 null로 저장한다. 기존 독립 Content ID와 충돌하면 덮어쓰지 않고 배치 전체를 취소한다.
- 변환 실패한 항목은 건너뛰되, 페이지 요청 실패나 같은 배치 내 동일 시점의 충돌 레코드, 저장 실패는 배치 전체를 적용하지 않는다. 한 번의 저장 배치는 최대 300건이다.
- 재수집 동일본은 기존 검수 유지, 과거 버전은 무시, 원문 변경은 같은 수정시각이라도 검수 취소 및 비공개 처리. 응답에 포함된 기간 종료 변경도 처리한다. 목록에서 빠진 레코드의 삭제·동기화는 아직 구현하지 않았다.
- 이미지 URL·권리 원문·좌표 등은 원문에만 보존한다. 제목 승인만으로 외부 이미지, 미검수 좌표, 원문 설명 또는 이용 정보가 공개되지 않는다. 별도 이미지 레코드가 있으면 제목만으로 승인하지 않는다.

## 검수 흐름
| 상태 | 공개 여부 |
|---|---|
| Pending: 수집 및 원문 변경 | 비공개 |
| Draft: 해당 원문 버전에 대한 영문 제목 초안 | 비공개 |
| Approved: 동일 초안 토큰으로 수동 승인 | 국·영문 목록/상세 조회 가능 |

초안 교체는 이전 승인 토큰을 무효화한다. 원문 갱신과 검수 동시 요청은 같은 출처 행 잠금 및 트랜잭션으로 직렬화한다. 승인 토큰은 한 번만 사용한다. 제목의 라틴 문자 검사는 최소 형식 검사이며 번역 품질을 자동으로 보증하지 않는다.
행사 종료일이 지난 레코드는 승인되어도 행사 목록에서는 제외한다(기존 상세 조회 계약 유지).

## 개발·검증
```bash
pnpm check
pnpm verify:runtime
pnpm verify:integration
```
통합 검증은 전용 임시 PostgreSQL(루프백 주소, 임의 포트 및 nori_preview 계정)을 생성·삭제한다. 기존 SQLite 수집 경로와 REST 기본 모드는 유지한다.

빌드 이후 별도 준비된 일회용 DB에서만 운영자용 검수 명령을 사용할 수 있다. 환경변수 DATABASE_URL과 NORI_DISPOSABLE_DB=yes가 필요하며 로컬 전용 DB 연결 규칙을 강제한다.

```bash
node apps/team-api/scripts/review-team-tour.js list
node apps/team-api/scripts/review-team-tour.js show <sourceId>
node apps/team-api/scripts/review-team-tour.js draft <sourceId> <sourceRevision> "English title"
node apps/team-api/scripts/review-team-tour.js approve <sourceId> <reviewToken>
```

아직 공통 PostgreSQL용 실제 수집 CLI, 공개 쓰기 API, 예약 실행 및 운영 계정은 제공하지 않는다. 수집 경계는 명시적으로 주입한 클라이언트와 저장소만 사용한다. 자동 테스트에서 수동 검수 명령을 독립 프로세스로 실행해 확인했다.

## 검증 결과 (2026-12-28)
- 단위/기존 회귀 59개 통과, Next.js·NestJS 빌드 및 타입 검사 각 2개 통과, 런타임 승인/TLS 가드 11개 통과.
- 실제 임시 PostgreSQL에서 출처별 저장, 동일 원문 반복 수집, 오래된 버전 무시, 원문 수정·종료 반영, 잠금 기반 동시 검수, 실패 시 롤백, ID 충돌 방지, 비공개 및 원문 정보 미노출을 검증.
- 실제 GraphQL 요청과 Next.js production SSR에서 합성 출처의 한·영 제목 및 상세, 검수 대기 차단, 기존 REST 동작을 검증.
- 실제 관광공사 HTTP 응답, 자동 번역, 상세·이미지 추가 수집, 운영 DB 및 AWS/CI 실행, 브라우저 시각 검수는 미검증. 공통 계약 및 Prisma 최종 버전은 팀 합의 필요.

## 다음 게이트
5차 6단계 로컬 통합 검수 완료: [검증 결과](../07_testing/TEAM_INTEGRATION_QA.md). 다음은 6차 1단계 공통 계약 확정 후보 검토이며 [후속 계획](../05_enhancement/NEXT_ENHANCEMENT_ROADMAP.md)을 참고한다. 실제 API 호출·배포는 별도 승인 후 진행한다.
