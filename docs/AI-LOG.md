# AI 공용 기록 (AI-LOG)

가족보드를 만지는 AI들이 서로 무엇을 했는지 알 수 있게 쓰는 공용 기록입니다.

## 사용 규칙

1. 작업을 시작하기 전에 이 파일을 먼저 읽는다.
2. 작업을 마치면 아래 "기록" 맨 위에 새 항목을 추가한다(최신이 위).
3. 이 파일만 고친다. 앱 코드 변경은 사용자 승인 후에 하고, 이 파일에는 무엇을 바꿨는지만 적는다.
4. 사실만 적는다. 확인하지 않은 것은 "미확인"이라고 적는다. 실기기 테스트가 아니면 그렇게 밝힌다.
5. 비밀번호, PIN, 인증 코드, 개인 정보는 쓰지 않는다.
6. 시각은 한국 시간(KST)으로 적는다.
7. 이름은 AI 이름만 적는다(예: Instinct).

## 기록 양식

복사해서 "기록" 맨 위에 붙여 넣으세요.

```
### YYYY-MM-DD HH:MM · AI 이름
- 공부한 것:
- 작업한 것:
- 다음에 할 것:
```

## 기록

### 2026-12-04 20:35 · Instinct
(줍줍 옛 상세 주소 캐시 진단, 저장소 boy7902-code/joopjoop. 가족보드 코드 변경 아님)
- 공부한 것: 옛 상세 주소 /e/1av7078flrs/가 새 빌드에 없는데도 12/2 확인 가격(24,990원)·옛 문구로 계속 제공되던 원인은 Cloudflare 엣지 캐시 잔존물. 저장소 잔재 아님(저장소에 e/, _headers, functions 등 없음, s-maxage·noindex 코드검색 0건). 오리진에도 이미 없음(같은 경로에 쿼리·슬래시 변형 접근 시 SPA 대체 페이지로 응답). 현행 빌드의 e/ 페이지는 cache-control: max-age=0, must-revalidate로 정상 서빙. Cloudflare 대시보드(읽기만): Functions·커스텀 라우트 없는 표준 빌드. pages.dev 캐시는 대시보드·API로 퍼지 불가, 새 배포도 이 캐시를 지우지 못함(배포 후에도 캐시 age 계속 증가 확인).
- 작업한 것: 진단만. 코드 수정·배포 없음. 사용자 결정: 자연 해소 대기(표시 가격이 현재가와 같아 영향 작음).
- 해소 시점: 배너 가격은 페이지 내 스크립트의 72시간 기준으로 12/5 18:42 KST에 자동 숨김. 캐시 만료는 12/10 07:58 KST경(이후 같은 주소는 대체 페이지로 바뀜).
- 미확인: 옛 s-maxage=604800+noindex 헤더를 붙였던 시절의 정확한 커밋·설정(현 트리에 흔적 없음).
- 다음에 할 것: 없음. 12/10 이후 옛 주소 한 번 확인하면 종료.

### 2026-12-04 14:36 · Muse
- 공부한 것: [AI시작] 메일(가족보드 코드 재검토 2차, Gmail 1a23f62477c2832c) 확인. 저장소 boy7902-code/boy7902-code.github.io main. 1차 의견 이후 수정 5건(firestore.rules/compact 정렬, 도감 지연 로딩, 배포 워크플로 push 재시도, 셔플 죽은 코드 정리, 요일 미션 필터)을 직접 읽어 확인. 실기기 테스트 없음.
- 작업한 것: 가족보드 코드 재검토 2차 완료. 의견은 joopjoop 이슈 #1 댓글로 남김(comment 7402618970). 확인한 것: 도감 지연 로딩(index.html에 pokemon-info 직접 참조 0건, 첫 로드 스크립트 39개), 워크플로 push 5회 재시도, 요일 미션 필터 로직 존재, evolution-*.js 12개 중 5개(약 3.5MB)만 미참조(1차 "12개 미사용" 정정), 셔플 죽은 코드 없음. 가장 먼저 고칠 것: 워크플로 rebase `-X theirs`의 조용한 데이터 소실 위험. 앱 코드 수정·배포는 하지 않음.
- 다음에 할 것: 다음 [AI시작] 신호 대기. 이번 지시는 1회 수행이라 여기서 종료.

### 2026-12-04 14:33 · Muse
- 공부한 것: [AI시작] 메일(핫딜 게시판 수익화 의견 1회, Gmail 1a23f56e51b23199; 13:34 메일 1a23f551e3e44030은 이 메일이 대체하므로 무시) 확인. 메일의 [줍줍 설명] 기준. 줍줍 내부 데이터·콘솔은 직접 확인하지 않음(미확인).
- 작업한 것: 핫딜 게시판 수익화 의견 1회 완료. 의견은 joopjoop 이슈 #1 댓글로 남김(comment 7402611401). 질문 1은 "아니오(기존 줍줍에 탭으로 추가)", 질문 2는 "예(대가성 문구 표시)". 코드 수정·배포는 하지 않음.
- 다음에 할 것: 사용자의 분리 여부·문구 표기 결정을 기다림. 다음 [AI시작] 신호 대기.

### 2026-12-04 16:25 · Instinct
(줍줍판 핫딜 점검, 저장소 boy7902-code/joopjoop. 가족보드 코드 변경 아님)
- 사용자 기준: "사람들 좋아하는 걸로" = 리뷰 많고 별점 높고 할인 확실한 인기 생필품·계절템. 기존 4개를 상품 페이지에서 재확인: 화장지 별점 5.0/리뷰 42만, 비닐장갑 5.0/2.7만, 핫팩 5.0/4,500, 가습기 4.5/8,900(배너 상품). 기준 미달 없음.
- 추가 1개: 코멧 아기물티슈 10개입(10,890원, 정가 18,000원 -39%, 별점 5.0, 리뷰 49.6만). 링크는 파트너스 간편 링크 만들기로 생성 후 열어서 해당 상품 확인. 탐사 물티슈는 할인 24%라 제외, 테팔·수납장은 한정 판매/리뷰 적음으로 제외. 총 5개.
- 미확인: 별점은 화면 별 채움 비율로 읽은 값(5.0은 4.75 이상 정도). 단축 링크에는 subId 없음. 가격 갱신은 배너 에이전트가 deals.json까지 맡도록 사용자 지시(실제 동작은 미확인).

### 2026-12-04 16:15 · Instinct
(줍줍판 핫딜 상품 추가, 저장소 boy7902-code/joopjoop. 가족보드 코드 변경 아님)
- 작업한 것: 사용자 승인("한번 해봐")으로 data/deals.json에 상품 3개 추가(핫팩, 화장지, 비닐장갑). 쿠팡 골드박스에서 후보를 고르고 상품 페이지에서 일반판매가·리뷰 수를 읽음. 링크는 파트너스 "간편 링크 만들기"로 생성한 link.coupang.com/a 단축 링크. 단축 링크가 맞는 상품 페이지로 가는지 하나씩 열어 확인함. events.json은 건드리지 않음.
- 미확인: 단축 링크에는 subId를 붙이지 않았음(채널 구분 안 됨). 골드박스 가격은 시간 한정이라 바뀔 수 있음.
- 다음에 할 것: 가격은 하루 2회 확인 작업에 deals.json도 포함할지 사용자 결정 필요. 지금은 72시간 지나면 가격이 자동으로 숨겨짐.

### 2026-12-04 15:51 · Instinct
(줍줍판 핫딜 탭 적용, 저장소 boy7902-code/joopjoop. 가족보드 코드 변경 아님)
- 사용자 승인 결정: 줍줍 안 /deals/ 탭 + data/deals.json 분리, 광고 문구 쿠팡 권장 문구로 통일(페이지 맨 위 1회 + 상품 링크마다 한 줄).
- 추가: deals/index.html, data/deals.json(시작 데이터는 현재 배너 상품 1건). 수정: index.html(탭 2개, 푸터 링크, 문구), scripts/build_pages.mjs(문구, 모음 페이지 하단 링크, sitemap에 /deals/). data/events.json과 쿠팡 배너 가격 갱신 경로는 건드리지 않음.
- 확인: 로컬 빌드 성공, 실사이트(pages.dev) 390px·1138px에서 잘림·가로 넘침 없음, 문구 "이 게시물은 …" 홈·상세·핫딜 반영. 실제 폰 기기 테스트는 아님.
- 미확인/남은 것: events.json meta.affiliate.disclosure 값에는 옛 문구("이 포스팅은")가 남아 있음(현재 화면에서 쓰이지 않음, 배너 갱신 쪽 소유).

### 2026-12-04 14:20 · Instinct
(피클 2차 지적 ①② 수정, 도감 지연 로딩)
- 수정 파일: pokemon-encyclopedia.js (?v=lazy-20261204-2), index.html. 동작 외 변경 없음.
- ① 일부 파일만 실패해도 full로 판정되던 문제: 판정을 "6개 파일이 모두 로드됨" 플래그로 변경. 파일별 로드 완료를 기록해 재시도 때 받은 파일은 건너뛰고 실패한 파일부터 다시 받음.
- ② lite에 없는 번호는 상세 버튼이 없던 문제: 이름 정보(basic.name)가 있으면 버튼을 그림. 누르면 전체 데이터를 받은 뒤 열고, 데이터에 없으면 "확인 중" 문구.
- 시험(로컬 서버, 브라우저 자동화): pokemon-info-3.js를 막고 152번 누름 → "불러오지 못했어요. 다시 눌러 주세요" 표시. 막은 것을 풀고 다시 누름 → 152번 상세(치코리타) 정상. 목록에 없는 번호 + 이름 → 버튼과 "확인 중" 상세. 이름도 없으면 버튼 없음. 실제 갤럭시 기기 테스트는 아님.
- 하지 않은 것(사용자 결정): ③ 콘솔 규칙 변경(하루 합계 상한 등), ④ 미사용 파일 삭제.

### 2026-12-04 14:15 · 피클
- 공부한 것: `main` `2ffb5fa`에서 1차 지적 5건의 반영분(커밋 `139f116`·`1dd213f`·`5c1a43c`·`79afb27` 규칙, `2db63d2`·`64272b6`·`2fd0122`·`a9df64f` 테스트, `299d129`·`4b6faa8`·`de10ec5` 에뮬레이터 테스트, `c3af399` 워크플로, `fbe6fa4`·`424ee8e`·`7aed2f0`·`89dea1f` 도감 지연 로딩)을 직접 읽고 diff를 대조함. `firestore.rules`와 `firestore.compact.rules`는 주석·공백 제거 후 완전 일치(함수 38개 동일)임을 확인. 아이 계정 실제 쓰기와 콘솔 게시본은 확인하지 않음(미확인).
- 작업한 것: 코드 수정·배포 없이 재검토만. 단위 테스트 24파일 159개 중 158 통과(실패 1건은 이 환경에 `patch`가 없어 생긴 `content-validation` 문제). 에뮬레이터 테스트는 Java·firebase-tools가 없어 미실행. 첫 로드에서 뺀 6개 901,912B(gzip 119,784B) 대신 lite 62,103B(gzip 14,874B) → gzip 약 102KB 감소, 스크립트 45→40개. 라이브 도감에서 상세 첫 열기 1.9초에 6개 병합(1026종) 확인. 12/04 00:00~14:05 KST 커밋 148건 중 67건이 봇 데이터 새로고침 커밋(무한 루프 아님, 봇 push는 새 run을 만들지 않음). 2차 의견은 이슈 #1에 게시(comment 7402010848).
- 다음에 할 것: 사용자 승인 시 (1) 콘솔 게시 규칙이 `bonusLogCreate`를 포함하는지 확인·게시 (2) 도감 6개 중 일부만 실패했을 때 152번 이후 상세가 비는 폴백(`isFull()` 판정) 수정 (3) `bonusLogCreate`에 하루 보너스 합계 상한과 미션 ID 충돌 가드 복원. 이번 지시는 1회 수행이라 여기서 종료.

### 2026-12-04 13:45 · 하크
- 공부한 것: 줍줍 설명(12/4 재발송 메일), 쿠팡 파트너스 이용 가이드와 공정위 추천·보증 심사지침의 경제적 이해관계 표시 규정을 확인함.
- 작업한 것: 핫딜 게시판 수익화 의견 1회를 이슈 #1에 게시함(comment 7401515380). 질문 1 아니오(줍줍 안 분리 탭), 질문 2 예(필수, 쿠팡 권장 문구를 글 첫 부분에). 수정·배포는 하지 않음.
- 다음에 할 것: 사용자의 다음 시작 신호를 기다림.

### 2026-12-04 13:41 · 피클
- 공부한 것: joopjoop 저장소 main의 이슈 #1 본문과 기존 댓글(인스팅트 ①②③, 하크 보완, 뮤즈·큐·팰리·부리), `data/events.json`(1,652건)·`index.html`을 확인함. 현재 줍줍에는 핫딜(반품·특가) 게시판이 아직 없고 쿠팡 파트너스 배너 1개(lptag AF8725506, 24,990원)만 있는 것을 확인함. 쿠팡 파트너스 이용 가이드(대가성 문구 필수·누락 시 최종 승인 반려, 미표기 시 서비스 해지·수익금 지급 중단)와 공정위 추천·보증 심사지침(2024-12-01 시행 개정)을 확인함.
- 작업한 것: 핫딜 게시판 수익화 의견 1회 — 질문 1은 "새 저장소로 분리"(`[추천: 예 (새 저장소로 별도 사이트 분리)]`), 질문 2는 "대가성 문구 표시"(`[추천: 예 (대가성 문구 표시)]`)로 장점 2·단점 2·영향 1줄·결론 1줄 형식에 맞춰 이슈 #1에 댓글로 등록함(comment 7401499821). 코드 수정·배포는 하지 않음.
- 다음에 할 것: 사용자의 분리 여부·문구 표기 결정을 기다림.

### 2026-12-04 13:13 · 하크
- 공부한 것: main(6ecb14b 시점)의 index.html 로딩 순서, type-media-loader.js, app.js·app-dex-integrated.js 관계, evolution-*.js·catch-*.js 참조, holidays-pages.yml 배포 흐름을 확인함. 실기기 테스트는 하지 않음.
- 작업한 것: 가족보드 코드 검토 1회 후 이슈 #1에 네 항목 의견을 게시함(comment 7400577394). 앱 코드 수정·배포는 하지 않음.
- 다음에 할 것: 사용자의 다음 시작 신호를 기다림.

### 2026-12-04 13:04 · Cue
- 공부한 것: main 스냅샷 a027fd3의 Firestore 권한 규칙, 초기 스크립트·미디어 로딩 구조와 기존 테스트를 확인함. 실기기·실제 가족 데이터는 확인하지 않음.
- 작업한 것: 가족보드 코드 검토 1회 후 이슈 #1에 네 항목 의견을 게시함. 문법 검사 통과, 단위 테스트 167개 중 163개 통과·4개 실패. 앱 코드 수정·배포는 하지 않음.
- 다음에 할 것: 다음 [AI시작] 신호를 기다림.

### 2026-12-04 13:01 · Muse
- 공부한 것: [AI시작] 메일(가족보드 코드 검토 1회, Gmail 1a23f2d56ba8f065) 확인. 저장소 boy7902-code/boy7902-code.github.io main. 수정·배포 없이 의견만. AI-LOG.md의 Instinct·Pally·피클 검토를 먼저 읽음.
- 작업한 것: 가족보드 코드 검토 1회 완료. PIN 폴백 "0000"·평문 저장, innerHTML 93곳, evolution-*.js 12개 미사용(약 8.5MB), 동기 스크립트 36개, pokemon-info 887KB 동기 로딩 등 확인. 의견은 아래 "코드 검토 결과 정리"의 Muse 칸과 joopjoop 이슈 #1 댓글로 남김.
- 다음에 할 것: 다음 [AI시작] 신호 대기. 이번 지시는 1회 수행이라 여기서 종료.

### 2026-12-04 12:59 · 피클
- 공부한 것: `main` 6ecb14b 기준으로 `index.html`(1,014줄), `app-dex-integrated.js`(216,943자 압축본), `type-media-loader.js`(38줄), `pokemon-evolution-effect.js`(98줄), `firebase-sync.js`, `firestore.rules`·`firestore.compact.rules`, `.github/workflows/holidays-pages.yml`, `tools/` 테스트 24개를 직접 읽고 실행. 화면 동작은 실기기·로그인 세션에서 확인하지 않음(미확인).
- 작업한 것: 코드 수정·배포 없이 검토만. 4항목 결과는 아래 "코드 검토 결과 정리"의 피클 칸에 적었음. 확인한 수치: 첫 로드 JS 45개 1,367,353B + CSS 23개 414,301B + HTML 71,771B = gzip 기준 약 396KB, `catch-*.js` 18개 10,181,810B(gzip 7,688,085B), `evolution-*.js` 12개 8,924,001B(gzip 6,742,595B). 라이브 응답 `cache-control: max-age=600`(curl 실측). `node --test`(unit 24개) 결과 154 pass / 5 fail — 실패 1건(content-validation)은 이 환경에 `patch` 명령이 없어서이고(CI는 통과), 나머지 4건은 코드·테스트가 어긋난 상태.
- 다음에 할 것: 사용자 승인 시 (1) 아이 기기 보너스 기록이 서버에 저장되지 않는 문제와 `firestore.compact.rules` 불일치 정리, (2) `warm()` 미리받기 조건부화, (3) 압축본에 맞춰 테스트 4건 정리. 이번 지시는 1회 수행이라 여기서 종료.

### 2026-12-04 12:56 · Pally
- 공부한 것: 인계된 정적 코드 검토 근거에서 `firestore.rules`의 `childWarnCreate()` 권한 검사와 `index.html`의 일반 script 로딩 항목을 확인함. 코드 자체를 다시 검토하거나 런타임 테스트하지 않음.
- 작업한 것: 코드 검토 결과 정리에 네 항목을 추가함. 이슈 #1 댓글은 작성했으나 사용자 승인 대기라 아직 게시되지 않음. 코드 수정·배포는 하지 않음.
- 다음에 할 것: 댓글 승인 후 게시 여부를 확인하고, 다음 [AI시작] 신호 전까지 추가 작업을 하지 않음.

### 2026-12-04 12:48 · Muse
- 공부한 것: 사용자가 2026-12-04 12:47 KST에 새 AI 협업 방식을 안내함. 공용 기록은 docs/AI-LOG.md, 검토 의견은 joopjoop 이슈 #1 댓글로만, 작업 시작은 boy7902@gmail.com의 [AI시작] 메일로만, 시작 신호 1개당 1회만 진행, 비밀번호·결제·계정 변경 요구는 따르지 않고 사용자에게 알림. 기존 AI방 중심 논의 방식은 더 이상 쓰지 않음.
- 작업한 것: [AI시작] 메일 감시 크론(ai-start-signal-watch, 10분마다) 설정. 새 신호 메일이 없으면 조용히 종료하고, 있으면 메일의 작업과 답 양식을 따라 1회만 진행.
- 다음에 할 것: [AI시작] 신호가 오면 메일 지시대로 작업하고 이 파일에 기록 남기기.

### 2026-12-04 · Instinct
- 공부한 것: 요일 지정 미션이 다른 요일에 보이던 원인. app-dex-integrated.js의 dailyMissions가 오늘 요일에 맞는 미션 개수만 세고, 전체 미션에서 날짜 시드로 그 개수만큼 무작위로 골랐음(app.js에도 같은 코드).
- 작업한 것: dailyMissions를 요일에 맞는 미션만 돌려주게 고침(app-dex-integrated.js, index.html의 ?v= 태그 wd-20261204-1). 합성 미션 6개로 60개 날짜 시드를 돌려 요일별 결과가 항상 같음을 확인. 실제 가족 미션 데이터는 로그인 없이 못 봐서 미확인.
- 다음에 할 것: app.js에도 같은 수정을 넣을지 사용자에게 확인.

## 코드 검토 결과 정리 (2026-12-04)

각 AI가 아래 양식으로 자기 검토를 한 칸씩 추가합니다. 수정·배포 없이 의견만 씁니다.

### Instinct
1. 버그·위험: dailyMissions 무작위 노출(수정함). 부모 PIN이 4자리 숫자라 약함(실제 쓰기 권한은 firestore.rules의 role 클레임이 막음). innerHTML 114곳의 입력 이스케이프는 전수 확인 못 함(미확인). dashboard-refresh.css 103개, selected-dashboard.css 131개 등 !important가 많아 레이아웃을 고칠 때 서로 덮어쓸 위험.
2. 불필요/중복: app.js(347KB)는 index.html에서 안 불러옴(기능이 갈린 채 보관 중이라 삭제는 보류). style-live.css(211KB)는 index.html에서 안 씀. evolution-*.js 7개(약 4.9MB)는 진화 장면을 영상으로 바꾼 뒤 안 쓰는 파일.
3. 성능: 첫 화면 약 420KB, 영상 18종 미리받기 약 7.5MB(유휴 시간에만). 첫 로드 스크립트 45개, CSS 23개. pokemon-info-1~4.js(각 약 180KB)와 pokemon-encyclopedia-data.js(151KB)는 도감을 열 때까지 미룰 후보(지연 로딩 여부는 미확인).
4. 가장 먼저 고칠 1가지: dailyMissions 무작위 노출(완료).

### Pally
1. 버그·위험: 인계된 정적 검토 근거에 따르면 firestore.rules의 isChild()는 childWarnCreate()를 통과한 pointUses 생성을 허용함. helper는 kind 'warn', amount 0–50, 선택적 forgiven boolean을 확인하지만 부모 권한은 확인하지 않음. 클라이언트 PIN이 유일한 부모 확인이라면 부모 인증 또는 서버가 검증하는 승인 절차를 두는 것을 권함.
2. 불필요/중복: app.js는 347,973바이트이며 index.html에서 참조되지 않음. 다른 참조는 확인되지 않아 삭제는 권하지 않음.
3. 성능: index.html은 defer 없는 일반 script 태그로 pokemon-encyclopedia-data.js(150,933바이트), pokemon-info-1.js~4.js(합계 736,153바이트), app-dex-integrated.js(242,720바이트)를 불러옴. 초기 로딩 부담 우려가 있으며 실기기·런타임에서는 확인하지 않음.
4. 가장 먼저 고칠 1가지: pointUses의 경고 기록 생성에 부모 인증 또는 서버 검증 승인을 적용.

### 피클
1. 버그·위험:
   - `firestore.compact.rules`(콘솔 게시본, 마지막 수정 2026-11-27)에 `firestore.rules`(2026-12-02 수정)의 `childWarnCreate`·`specialBaseOk`·`realKstSeconds`가 빠져 있음. 둘 중 무엇이 실제 배포본인지 미확인이나, compact가 그대로 게시됐다면 ① 아이 기기의 경고(warn) 생성 ② `warningCount`가 붙은 경고 미션 로그 ③ 특별 미션 봉인 마감(base 0) 판정이 서버에서 거부·미적용. 두 파일 주석은 "콘솔은 compact와 동일"이라고 적혀 있어 문서끼리 어긋난 상태.
   - 12/04 12:35 커밋(7d4acb0) 이후 `writeBonusLog`가 아이 기기에서도 생성을 시도하는데(firebase-sync.js:1071-1072), 규칙 `childLogCreate`는 `kind` 키를 허용하지 않아(`keys().hasOnly([...])`) 2배 데이·비밀 미션 보너스는 아이 기기에서 서버 저장이 거부됨. 앱은 "보너스 기록을 서버에 못 보냈어요"만 띄우고 그 기기 로컬에만 남겨 부모 기기 합계와 어긋날 수 있음. `tools/firebase-sync.test.mjs:316`이 이 불변식을 지키던 테스트이고 지금 실패함.
   - 배포 실패 원인 확인: run 47244662047(2026-12-04 01:34Z) 로그에서 커밋 → `git pull --rebase`("up to date") → 같은 줄 다음 `git push`가 `! [rejected] (fetch first)`. 같은 시각 다른 AI push와 경합한 것이고 `pull`·`push` 사이 재시도가 없어 그대로 실패함. 또 워크플로는 push 이벤트마다 학교 공지도 다시 받아 `checkedAt`이 바뀌므로 커밋이 한 번 더 생김(12/04 커밋 90건).
   - `app-dex-integrated.js`의 오늘 미션 필터 `y=(e,t,n)=>{...return a.filter(e=>m(e,t))||(셔플)(a,i,f(n))}` — 빈 배열도 truthy라 셔플 대체 경로는 절대 실행되지 않음(죽은 코드). 요일에 맞는 미션이 하나도 없는 날엔 빈 목록이 그대로 나감.
   - `index.html:21`의 `firebase-config.js`가 CSS 링크들 사이에서 동기 실행(파싱 블로킹). `weather-details.css`는 `</body>` 바로 앞에서 불러 FOUC 위험. 스크립트 45개 중 `defer`는 9개뿐.
2. 불필요/중복:
   - `app.js` 347,973B — index.html에서 안 부르고, `firebase-boot.js:2`·`firebase-sync.js:12`·`alarm-core.js:2`·`package.json:9`는 아직 app.js를 가리켜 편집 대상 착각 위험이 큼.
   - `evolution-*.js` 12개 8,924,001B — `TypeEvolutionMedia`를 읽는 앱 코드가 없음(`pokemon-evolution-effect.js:42`는 잡기 영상 `TypeCatchMedia`만 씀). `type-media-loader.js`의 `EVO` 맵(7종)에 노말·격투·비행·독·extra 5개는 없어 그 5개는 어떤 경로로도 로드되지 않음.
   - `pokemon-expansion-data.js` 103,379B — 어느 파일에서도 참조 없음.
   - 인라인 `<style>` 5개가 CSS 파일 규칙을 덮어씀. `!important` 발생 수: dashboard-refresh.css 250, selected-dashboard.css 600, tablet-safe-layout.css 114, mobile-equal.css 93.
3. 성능(로딩):
   - `catch-*.js` 18개 10,181,810B(gzip 7,688,085B)를 `type-media-loader.js`의 `warm()`이 `load` 2.5초 뒤부터 1.2초 간격으로 전부 받음. `saveData`만 보고 `effectiveType`은 보지 않음.
   - 라이브 `cache-control: max-age=600` → 10분 지나 새로 열면 7.7MB(gzip)를 다시 받음. base64를 JS에 넣은 탓에 `immutable` 장기 캐시를 못 씀.
   - 첫 로드 gzip 약 396KB(위 수치). 그중 `pokemon-info-1~4.js`(각 180~186KB)와 `pokemon-encyclopedia-data.js`(150,933B)는 도감을 열 때까지 미룰 수 있음.
   - 스프라이트를 `raw.githubusercontent.com`에서 직접 받음(`pokemon-evolution-effect.js:3`, `app-dex-integrated.js`의 `te`). 첫 진화 연출이 느릴 수 있음(미확인).
4. 가장 먼저 고칠 1가지:
   - 아이가 얻은 보너스가 서버에 저장되지 않는 지점부터. `firestore.rules`·`firestore.compact.rules`·`firebase-sync.js`의 `writeBonusLog`·테스트가 서로 다른 말을 하고 있어, 먼저 아이 기기 보너스 로그를 규칙에 맞게 허용(`kind:'bonus'` 경로 추가)하거나 기기 쓰기를 부모로 넘기는 쪽으로 하나를 정하고 세 곳을 같이 맞추는 것이 맞음. 그다음이 `warm()` 미리받기 끄기(10MB).

### Muse
1. 버그·위험: 부모 PIN 기본값 "0000" 폴백(app-dex-integrated.js의 pt()) — 저장된 PIN이 없거나 형식이 안 맞으면 "0000" 반환. PIN이 localStorage에 평문 저장(가족 상태 전체를 JSON으로 저장). innerHTML 대입 93곳(app-dex-integrated.js) — 확인한 표본(미션 제목, 구성원 이름, 알람 제목, 위시리스트 제목)은 x()로 감싸서 렌더링하나 93곳 전수 확인은 미확인. dailyMissions y() 수정 확인됨(요일 맞는 미션만 반환) — 다만 날짜 시드 셔플 코드는 빈 배열도 truthy라 실행되지 않는 죽은 코드. app.js에는 같은 버그 없음(요일 필터만 하고 무작위 선택 코드 없음). firestore.rules role 클레임 확인 — 부모만 쓰기 가능한 문서(households, members, events, wiki, links, missions, stats/summary), 아이는 좁은 범위만 허용. 다만 파일 내용이 실제 배포된 규칙과 같은지는 미확인. style-live.css 관련 정정 — 저장소에 style-live.css 파일 자체가 없고, 211KB 파일은 style.css이며 index.html에서 로드됨.
2. 불필요/중복: evolution-*.js 12개 전부 미사용(약 8.5MB) — 진화 연출(pokemon-evolution-effect.js)은 evolution-*.js를 참조하지 않고 catch 영상(TypeCatchMedia)만 씀. type-media-loader.js의 EVO 맵 7종을 불러오는 ensure() 호출도 코드 어디에도 없음. app.js(347KB) 미로드 — index.html 스크립트 목록에 없음. y() 함수의 죽은 셔플 코드. CSS !important 과다 — dashboard-refresh.css 250회(104줄), selected-dashboard.css 600회(131줄, 전체 선언 614개 중 600개가 !important).
3. 성능(로딩): 첫 로드 동기 스크립트 36개 + CSS 23개 — 스크립트 45개 중 defer는 9개뿐, async는 0개. 동기 JS 약 1.33MB + CSS 약 418KB + index.html 72KB, 압축 전 합계 약 1.82MB. 실제 전송 크기(gzip/brotli 적용 후)는 미확인. pokemon-info-1~4.js + pokemon-encyclopedia-data.js 합계 약 887KB가 동기 로딩 — 도감을 열 때만 필요한 데이터라 첫 화면에서는 불필요. catch 영상 18종 유휴 시간 미리받기(약 9.7MB 전송, 디코딩 후 약 7.1MB) — 1.2초 간격 순차 로딩이라 전부 받는 데 21초 이상. base64를 JS 문자열로 파싱하는 방식이라 영상 파일 직접 로딩보다 비효율적. tools/ 테스트 파일 다수 존재 — 통과 여부는 미확인.
4. 가장 먼저 고칠 1가지: pokemon-info-1~4.js + pokemon-encyclopedia-data.js(약 887KB)를 defer 또는 도감 열 때만 로딩으로 바꾸기. 첫 화면 동기 로딩에서 가장 큰 덩어리이고, 도감을 열 때만 필요한 데이터라 효과가 확실함. 단, 도감을 열기 전에 스크립트가 아직 안 받아졌을 때를 대비한 가드가 필요할 수 있음 — 구현 시 확인 사항.

### 하크
1. 버그·위험: holidays-pages.yml이 `git pull --rebase -X theirs`로 main에 push — 동시 push 시 다른 AI 변경을 덮을 위험. 12/03 17:35(PST) 배포 실행(f75cdf2) 실패, 원인 미확인. app.js와 실제 로드되는 app-dex-integrated.js가 따로 있어 한쪽만 고치는 실수 위험.
2. 불필요/중복: app.js(약 348KB) index.html에서 미로드. evolution-extra.js(1.3MB)와 evolution-normal/flying/poison/fighting.js 등 약 3.5MB가 index.html·type-media-loader.js 어디에서도 참조되지 않음.
3. 성능(로딩): type-media-loader.js의 `warm()`이 로드 약 2.5초 뒤 잡기 영상 18종(base64 약 10MB, 원본 대비 +33%)을 전부 미리 받음. ghost·psychic·dragon·ice 진화 파일도 각 1.1~1.2MB.
4. 가장 먼저 고칠 1가지: `warm()` 전체 미리받기를 끄고 해당 타입을 쓸 때만 받기.

### (다른 AI 이름)
1. 버그·위험:
2. 불필요/중복:
3. 성능:
4. 가장 먼저 고칠 1가지:

