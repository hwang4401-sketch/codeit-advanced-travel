# 검증 기준 및 현재 상태

## 단계

G0 개인 저장소·문서 준비 → G1 로컬 실행 및 예시 계약 → G2 팀 요구사항 대조 → G3 구현 및 자동화 테스트 → G4 통합 시연 → G5 승인된 배포 순서로 검증합니다.

## 실행 명령

```bash
npm test
npm run typecheck -w @nori/frontend
npm run build -w @nori/frontend
```

## 검증 범위 (2026-12-21)

- 자동화 테스트 22개: 프론트엔드 구성, 메인 응답, 목록·상세·검색 및 HTTP 오류, 한국어·영어 예시 조회, SQLite 저장, TourAPI 모의 수집 및 중복·실패 방지, 검수 완료 조건과 CLI.
- TypeScript 검사 통과. 이전 프론트엔드 단계에서 webpack 빌드 및 독립 실행 HTTP 시연 검증 통과.
- 현재 실제 외부 API 응답, 팀 DB/GraphQL, 인증, 이미지 권리, 실제 브라우저 반응형·키보드 검수, 배포는 미완료.

기능별 검증 후 커밋·푸시·PR을 작성하며, 미확인 범위를 명시합니다. CI의 현재 자동 검증은 Node 22에서 `npm test`를 실행하는 구성입니다.
