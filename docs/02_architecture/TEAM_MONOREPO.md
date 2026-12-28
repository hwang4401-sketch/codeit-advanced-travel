# 모노레포 개발 환경 (5차 4단계)

## 개발 환경 및 역할
- Node.js 24.24.0(.nvmrc) 권장, pnpm 12.23.0 및 Turborepo 2.11.17 고정. 팀 최종 버전 확정 전 독립 후보이다.
- pnpm 워크스페이스의 5개 패키지: frontend, team-api, api, web, shared. frontend/API/기존 웹에서 사용하는 공통 shared를 로컬 패키지 의존 관계로 명시했다. 조회 구현 및 DB 계약은 변경하지 않는다.
- Turborepo는 실제 빌드·타입 검사 작업이 있는 frontend 및 team-api를 병렬 실행한다. 공통 코드 의존 관계를 작업 그래프에 반영한다.
- 현재 빌드와 타입 검사 캐시는 검증 누락을 방지하기 위해 비활성화했다. 원격 캐시도 사용하지 않는다.
- `pnpm-lock.yaml`이 개발 및 CI 정본이다. 기존 AWS Dockerfile의 npm 검증 경로를 유지하기 위해 `package-lock.json`을 임시 병행한다. 의존성 변경 시 두 잠금파일 동기화 및 검증 필요. Dockerfile 전환은 별도 게이트다.
- 의존성 설치 스크립트는 기본 검증에서 실행하지 않으며, Prisma 패키지의 추가 스킬 승인은 하지 않았다.

## 실행
```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
pnpm verify:runtime
pnpm verify:integration
```
빌드/타입 검사는 별도 명령 `pnpm build`, `pnpm typecheck`로 실행 가능하다. 통합 검증은 PostgreSQL CLI 및 Bash가 필요하며 Windows에서는 Git Bash 또는 WSL 등 해당 환경을 준비한다. 로컬에 PostgreSQL을 임시 포트로 띄우고 합성 데이터를 넣은 뒤 정리한다.

## CI
PR 및 수동 실행 이벤트에서만 읽기 권한으로 실행하도록 구성했다. Node 24.24.0, 잠금파일 설치, 단위 테스트, 빌드, 타입 검사, 런타임 가드와 임시 DB 통합 검증을 수행한다. 같은 브랜치의 이전 작업은 취소하며 15분 제한을 둔다. AWS 키, 배포 단계, 원격 캐시, 실제 외부 API 호출은 포함하지 않는다.
실제 GitHub Actions 실행과 Linux 검증은 PR 승인 이후 확인해야 한다.

## 검증 결과 (2026-12-28)
- macOS ARM64에서 새 폴더에 pnpm 고정 잠금파일 오프라인 설치 및 CI 명령 그대로 검증. Node 24.24.0 사용.
- 자동 테스트 53/53, 프론트·백엔드 production build 2/2, TypeScript 검사 2/2, 런타임 승인/TLS 가드 11개, 실제 임시 PostgreSQL → Prisma → NestJS GraphQL → Next.js SSR 및 기존 REST 회귀 통과.
- 기존 npm Dockerfile의 의존성 설치·백엔드 빌드·운영 의존성 import는 로컬에서 검증했다. 실제 Docker 이미지와 AWS 배포는 미검증이다.
- 초기 로컬 Node 24.2.0에서 Prisma 엔진 범위 경고가 확인되어 .nvmrc와 CI 버전을 24.24.0으로 고정하고 지원 범위를 명시했다. 기존 Prisma RC는 폐기 예정 경고가 있어 팀 최종 버전 선정은 별도다.
- 실제 GitHub Actions 및 Linux 실행은 미검증. AWS·TourAPI·유료 API 호출 없음.

## 다음 게이트
5차 5단계: 공공 API 수집·원문 정제·번역 검수·공통 PostgreSQL 저장 흐름의 연결 후보 검증. 실제 인증키 사용 및 외부 서비스 호출은 별도 승인에 따른다.

5차 5단계 후속 통합 검증은 [수집·검수 저장](../03_data/TEAM_INGESTION.md)에 반영했다. CI 명령의 임시 DB 검증 범위가 자동으로 확장되며 원격 실행은 하지 않았다.
