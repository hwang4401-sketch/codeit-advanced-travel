# 데이터베이스 및 인프라

`schema.sql`은 로컬 SQLite 검증용 스키마입니다. 예시 카탈로그, 국문 원문 임시 저장, 영어 제목 초안·검수 테이블을 관리합니다.

PostgreSQL 후보는 apps/team-api에서 임시 로컬 DB로 검증했다. Docker 및 Pulumi AWS 준비 파일은 [aws/README.md](aws/README.md) 참조. 실제 클라우드 자원 생성·배포는 하지 않았다.
