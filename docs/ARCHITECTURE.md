# 기술 설계 — 개인 실험 기준

apps/web: 화면, apps/api: 서버, packages/shared: 공통 계약, packages/ui: UI 후보, infra: 배포 및 로컬 인프라 후보.

현재 Node 내장 HTTP와 npm workspaces로 실행 경계를 확인한다. Next.js, TypeScript, GraphQL, PostgreSQL/Prisma, Docker는 팀 계약 확인 후 선택한다. 현재 HTTP 상태 확인은 제품 REST API 채택을 의미하지 않는다.

공통 계약 검토: 콘텐츠 ID/유형/날짜/언어/이미지, 목록과 상세 응답, 인증 및 댓글 권한, 수집 중복/실패, 디자인 토큰, 환경변수 및 배포, 검색 등록. 계약 변경은 DECISIONS.md와 테스트에 반영한다.
