# Nori AWS 운영 범위 및 비용 최적화 제안

- 작성일: 2026-12-28
- 상태: **팀 검토 제안 — 배포 승인·기존 회의 결정 변경 아님**
- 목적: 학습 목표를 보존하고 불필요한 상시 운영비를 줄인다.

## 1. 판단 원칙

Nori는 학습 및 팀 시연이 목적인 프로젝트다. 실제 상용 서비스의 모든 고가용성 구성을 항상 운영할 필요는 없다.
기술 스택과 데이터 흐름은 공통 기준으로 유지하고 운영 규모 및 운영 기간을 조정한다.
**과잉 설계를 피하되 확장 가능성을 보존한다.** 비용 절감은 기존 기능·보안·데이터 일관성을 포기한다는 뜻이 아니다.

## 2. 기존 기획 방향과 이번 제안의 구분

| 항목 | 기존 기획 방향 | 이번 제안(팀 재협의 필요) |
|---|---|---|
| 서비스 지역 | AWS 서울 리전 | 유지 |
| 백엔드 | NestJS + GraphQL | 유지 |
| DB | PostgreSQL + Prisma, 단일 DB | 최소 검증 사양 유지, 운영 전 읽기·백업 검증 |
| 배포 | Docker + Pulumi | 유지, 환경별 운영 규모만 조정 |
| API | ECS Fargate 2개, 두 AZ | 일상 1개, 이중화 검증 시간에 2개 |
| 네트워크 | ALB 및 CloudFront | 기존 목표 유지, NAT 수량 및 필요성 재검토 |
| 웹 | Vercel | 유지, 플랜 조건 확인 |
| 데이터 수집 | 예약 실행, API와 분리 | 유지, 수집·번역 실행비 제한 |
| 보안 | Secrets Manager, TLS 및 별도 마이그레이션 | 유지 |

NAT Gateway 수량, 예산 한도, 운영 기간은 현재 확인된 확정 사항으로 간주하지 않는다.
이 제안은 공통 데이터 모델·GraphQL·배포 요구사항을 임의로 수정하지 않는다.

## 3. 유지할 데이터 흐름

```mermaid
flowchart LR
    A[TourAPI] --> B[별도 예약 수집 작업]
    B --> C[검증·정제·변경분 번역]
    C --> D[(PostgreSQL)]
    D --> E[NestJS GraphQL]
    E --> F[Next.js 웹]
```

- 화면 접속마다 TourAPI를 호출하지 않는다. DB의 저장 데이터를 조회한다.
- 수집 실패 시 기존 데이터를 유지한다. 수집 중복 방지, 호출 한도, 변경분 번역, 비공개 처리 및 기록이 필요하다.
- 수집 스케줄·번역·DB 운영 연결은 아직 미완료다. 본 문서는 제안이며 실수집 또는 배포 검증을 의미하지 않는다.

## 4. 월 운영비 가정 및 비교

가정: 서울 리전, 730시간/월, 1 USD = 1,400 KRW(계산 편의), Fargate Linux x86 0.25 vCPU/0.5GiB, RDS PostgreSQL db.t4g.micro 단일 AZ 및 20GB 스토리지, 인터넷 ALB 1개와 IPv4 2개, 낮은 사용량, 세금/크레딧 제외.

| 항목 | 월 USD(약) | 근거/가정 |
|---|---:|---|
| Fargate 1개 | 10.36 | 730 × (0.25 × 0.04656 + 0.5 × 0.00511) |
| RDS 인스턴스 | 18.25 | 730 × 0.025 |
| DB 저장 20GB | 2.62 | 20 × 0.131 |
| ALB 및 LCU | 21.43 | 낮은 트래픽 예산 가정, 서울 정확한 단가는 배포 전 재산정 |
| ALB 공인 IPv4 2개 | 7.30 | 2 × 730 × 0.005 |
| 로그·이미지 저장·비밀·수집 등 | 7.00 | 예상 사용량 가정 |
| NAT 1개 및 공인 IP | 46.72 | 730 × (0.059 + 0.005), 데이터 처리비 별도 |
| NAT 미사용 시 task IPv4 1개 | 3.65 | 730 × 0.005, 조건부 대안 |

| 시나리오 | 가정 | 월 추정 USD | 월 추정 KRW |
|---|---|---:|---:|
| 로컬 개발 | 각자 로컬, 신규 AWS 리소스 없음 | 0 | 0 |
| 최소 통합 | API 1개 + ALB + NAT 미사용 | 70.61 | 약 99,000 |
| 발표 검증 | API 2개 + ALB + NAT 미사용 | 84.62 | 약 118,000 |
| 2개 API + NAT 1개 | 별도 private 네트워크 | 124.04 | 약 174,000 |
| 2개 API + NAT 2개 | AZ별 NAT | 170.76 | 약 239,000 |

위 값은 확정 견적이 아니라 비교 기준이다. NAT 미사용은 공인 task IP 및 송신 경로를 검증할 수 있는 경우의 대안이다. 로드밸런서/DB/NAT/공인 IP를 유지하면 API task 수만 줄여도 해당 고정비는 계속 발생한다. ALB LCU, NAT 처리 GB, AZ 간 전송, CloudFront 한도 초과, 로그량, 스냅샷, RDS CPU credit 및 추가 DB 비용, 부가세, Vercel 유료 플랜, 실제 환율, Google 번역·AI 공급자 비용은 달라질 수 있다. 무료 크레딧은 가정하지 않는다.

일주일만 실제 자원을 생성·종료할 경우 위 시간 기반 비용은 대략 168/730 비율로 줄지만, 스토리지·최소 청구 단위·사용량·스냅샷은 별도 계산한다. 구성이 그대로 유지되면 기간 비용은 줄지 않는다.

참고 요금:
- AWS Fargate: https://aws.amazon.com/fargate/pricing/
- 서울 Fargate 지역 단가 참고: https://instances.usage.ai/fargate?region=ap-northeast-2
- 서울 RDS 지역 단가 참고: https://instances.usage.ai/aws/rds/region/ap-northeast-2
- RDS gp3 지역 단가 참고: https://pickx.kr/servers/provider/aws?region=seoul
- AWS ELB: https://aws.amazon.com/elasticloadbalancing/pricing/
- AWS NAT 과금 원칙: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-pricing.html
- 서울 NAT 지역 단가 참고: https://jaegon.dev/blog/aws-bill-first-7-checks/prices/
- AWS EventBridge: https://aws.amazon.com/eventbridge/pricing/
- AWS 공식 계산기: https://calculator.aws/
- Google Cloud Translation: https://cloud.google.com/products/translate/pricing?hl=ko

2026-12-28 이전 비용 조사에서 확인 가능한 요금으로 작성했으며 실제 배포 전 AWS 공식 계산기로 구성별 재계산한다. API 번역 시 월 50만 자 무료(NMT 기준), 초과 시 100만 자당 $20의 별도 요금이 발생할 수 있다.

## 5. 운영 단계별 제안

| 단계 | 운영 방식 | 학습 증거 |
|---|---|---|
| 개발 | 로컬 PostgreSQL / GraphQL / Docker 검증 | 공통 계약, 테스트, 재현성 |
| 통합 | 승인된 최소 클라우드 구성(일상 API 1개 제안) | 실제 HTTPS 연결, 수집·조회·저장 및 오류 처리 |
| 발표 | 필요한 기간에 API 2개 및 두 AZ 배치 | 서버 1개 장애, 로드밸런싱, 롤링 배포·롤백 검증 |
| 발표 이후 | 팀 승인 후 규모 축소/종료 | 자원 목록, DB 백업 선택, 잔존비용 및 청구 확인 |

단일 API는 장애 시 서비스가 중단될 수 있다. NAT 1개 구성은 해당 AZ의 장애에 취약하고, DB 단일 AZ는 API 2개를 구성해도 단일 장애 지점이다. 따라서 전체 시스템 고가용성을 보장한다고 설명하지 않는다.

## 6. 보안·비용 절감의 전제

- NAT를 제거하려면 필요한 외부 통신(TourAPI, 번역 API, ECR, Secrets Manager, 로그 등)을 실제로 검증해야 한다. 공인 IP task를 사용하더라도 API inbound는 ALB 보안 그룹에서만 허용하고 DB는 private으로 유지한다. 네트워크 변경은 검토 후 별도 실행한다.
- AWS Budgets 등의 알림 기준은 팀에서 확정한다. 알림은 요금 한도나 자동 중단 장치가 아니다.
- 실행 데이터는 변경분만 번역하며 최대 호출 수·문자 수를 기록하고 제한한다. 인증키 및 비밀 값은 저장소에 넣지 않는다.
- 비사용 리소스(특히 NAT·ALB·RDS·IPv4·ECR·로그 및 스냅샷)의 비용을 별도로 확인한다. 데이터 보존·삭제는 별도 승인한다.

## 7. 다음 회의에서 확정할 사항

- [ ] 일상 운영 1개, 발표 기간 2개로 나눌 것인가?
- [ ] NAT 없는 보안 구성, NAT 1개, AZ별 NAT 2개 중 어느 방식을 선택할 것인가?
- [ ] 실제 AWS 운영 시작과 종료일, 각 단계 예산 및 비용 분담 방식을 정했는가?
- [ ] AWS 계정 담당자, 예산 알림 수신자, 종료 확인 책임자를 정했는가?
- [ ] 이중화 및 장애 복구 시연이 과제의 필수 요구인지 확인했는가?
- [ ] 데이터 수집 범위 및 번역 한도를 합의했는가?

## 8. 현재 구현 상태 및 변경 금지 사항

기존 AWS 준비 코드는 별도 승인 없이 활성화하거나 삭제하지 않는다. 현재 로컬 검증된 백엔드 및 AWS 설정 후보를 보존한다. 실제 AWS 리소스 생성, 배포, 유료 호출, 공식 저장소 반영은 하지 않는다. 팀 회의의 기존 결정도 이 문서에 의해 변경되지 않는다.
