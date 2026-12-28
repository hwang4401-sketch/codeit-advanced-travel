# AWS 배포 준비 — 실행 금지 상태

2026-12-28. 현재 파일은 후보 백엔드의 배포 준비용이며 AWS 리소스 생성, 조회, 로그인, Pulumi stack 생성/preview/up, ECR 이미지 푸시, 비용 발생 작업을 수행하지 않았다.

운영 규모 및 비용 최적화 검토는 [AWS 운영 범위 및 비용 최적화 제안](../../docs/06_infrastructure/AWS_COST_AND_SCOPE.md)을 참고한다. 아직 팀 승인 전이며 기존 구성을 변경하지 않는다.

## 목표 구조

- 서울 리전(ap-northeast-2), API ECS Fargate 2개(서로 다른 AZ의 private subnet), 로드밸런서 및 CloudFront HTTPS.
- 웹은 Vercel, 데이터는 팀 공통 PostgreSQL 단일 인스턴스(7일 백업 예정), Secrets Manager의 DB URL, CloudWatch 로그.
- 수집/번역은 ECS 별도 작업과 EventBridge Scheduler 매일 04:00 KST, API 서버와 분리. **이번 작업에서 수집 태스크 및 Scheduler는 생성하지 않았으며 구현도 하지 않았다.**
- 마이그레이션은 배포 직전 별도 작업으로 한 번만 실행하고 API 컨테이너는 DB를 초기화하지 않는다.

## 준비된 파일

| 파일 | 역할 |
|---|---|
| Dockerfile.api | NestJS/Prisma API 멀티스테이지 컨테이너, 비관리자 사용자 |
| index.ts | 기존 AWS 공통 인프라 ID를 참조하는 ECS task/service 후보, 2개 task 및 롤백 |
| Pulumi.preparation.yaml | 기본 차단 상태 |
| certs/ | 공식 RDS CA 번들 배치 위치 |

Pulumi 설정은 기본적으로 실행을 오류로 차단한다. 활성 스택을 빈 그래프로 만들면 리소스가 삭제될 수 있으므로 비활성 모드에서도 성공한 빈 배포를 반환하지 않는다. 기존 공식 스택과 혼용하지 않는다. AWS 공통 인프라 자체(VPC, RDS, ALB, CloudFront, IAM, ECR, Scheduler, 로그 그룹)는 이 후보에서 신규 생성하지 않는다.

## 실제 배포 전 별도 승인과 검수

1. 팀 공통 DB/GraphQL 계약 final 확인, Prisma 버전 정합성, 읽기 전용 DB 권한과 TLS 검증.
2. ECR 리포지토리 및 커밋 태그에 대응하는 immutable image digest 준비. Docker 빌드/실행 검증. 공식 RDS CA 번들을 certs/rds-ca.pem에 배치. DB URL은 Secrets Manager에만 두고 sslmode=verify-full을 적용한다.
3. 기존 공통 AWS 인프라에서 clusterArn, executionRoleArn, taskRoleArn, 서로 다른 AZ의 privateSubnetIds, apiSecurityGroupId, targetGroupArn, databaseUrlSecretArn, logGroupName을 확인한다. ALB health path /health, target type ip, port 4100, CloudFront GraphQL POST/no-cache 및 HTTPS 설정, private subnet ECR/Secrets 접근 경로를 확인한다.
4. 승인 후에만 별도 스택에서 enableProvisioning 및 teamContractApproved를 true로 설정하고, 실제 이미지 digest와 위 ID 설정 및 비용 예상 검토 후 preview한다. preview 역시 현재 단계에서 실행하지 않는다. 팀이 승인한 뒤에만 실제 반영한다.
5. 실제 데이터 수집/번역 job 및 Scheduler, 동시 실행 락, 재시도/쿼터, 마이그레이션, 인증/댓글, Vercel 연결, 장애/롤백 검증은 별도 게이트다.
6. 시연 후 task 1개 조정 또는 종료 결정, DB 스냅샷 및 비용 확인은 팀 승인 후 별도 수행한다.

## 검증 범위

- Pulumi TypeScript 타입 검사(로컬) 통과. AWS의 리소스 존재/권한/비용/실행 검증은 하지 않음.
- Dockerfile의 운영 의존성 설치 경로는 별도 임시 폴더에서 오프라인 npm ci 및 NestJS/Prisma import 확인 통과. Docker CLI가 현재 맥북에 없으므로 컨테이너 빌드 및 실행 미검증. Dockerfile은 후보이며 배포 가능 판정이 아니다.
- NestJS API 원격 DB 모드는 명시적인 팀 계약 승인 플래그, 인증서 파일, 검증 TLS가 없으면 시작되지 않는다. 로컬 임시 DB와 운영 DB 초기화 명령을 분리한다.
