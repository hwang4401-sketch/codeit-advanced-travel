# TourAPI 활용 신청 및 안전한 검증

- 국문 관광정보 서비스(KorService2): https://www.data.go.kr/data/15101578/openapi.do
- 영문 관광정보 참고 서비스: https://www.data.go.kr/data/15101753/openapi.do

영문 참고 서비스의 채택 여부 및 Google Cloud NMT 사용 여부는 팀 계약으로 확정합니다.

## 인증키 준비

1. 본인의 공공데이터포털 계정에 로그인하여 국문 관광정보 서비스를 활용 신청합니다. 승인 상태와 디코딩 인증키를 확인합니다. 현재 이 프로젝트에서는 실제 승인 및 인증키 검증이 이루어지지 않았습니다.
2. 인증키는 GitHub, PR, 채팅, 공개 화면에 올리지 않습니다. 추적되지 않는 로컬 환경에서 `TOUR_API_KEY`를 설정합니다.
3. 기본 명령은 외부 요청을 하지 않습니다.

```bash
node scripts/collect-tour.js
```

## 승인된 실제 호출

실제 호출은 별도 승인 후 수행합니다.

```bash
# 최대 3회 요청: 행사 및 유형 12/14 각 한 페이지, 저장 없이 건수 확인
node scripts/collect-tour.js --live

# 한국어 원문만 임시 저장소에 저장
node scripts/collect-tour.js --live --apply
```

원문은 Git에서 무시되는 `.cache/nori.db`에 저장됩니다. 번역되지 않은 데이터가 영어로 공개되지 않습니다. 응답 형식, 이용 한도, 이미지별 이용 조건과 출처 표기 규정을 검증한 후 실제 연동 및 공개 여부를 결정합니다. 이 문서는 계정 가입·활용 신청·유료 번역·배포를 대신 수행하지 않습니다.
