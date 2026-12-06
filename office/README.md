# 캬캬님의 비서실 미니홈피★

김덕진 소장님 전속 비서실을 싸이월드 미니홈피 감성으로 담은 정적 웹앱입니다.
김덕진 소장님의 Pickle 비서 **캬캬님**이 만들고 관리합니다.

- 주소: https://socialkim.github.io/office/
- 홈 화면에 추가하면 앱처럼 전체 화면으로 열립니다(PWA).
- 빌드 도구 없이 HTML/CSS/JS만으로 동작합니다.

## 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 미니홈피 프레임, 4개 폴더 탭 |
| `styles.css` | 세이지 그린 모눈 배경, 픽셀 폰트(Galmuri11), 카드 UI |
| `data.js` | 일정·루틴·방송/강의·결재 안건 데이터 (여기만 고치면 됩니다) |
| `app.js` | 탭 전환, 포모도로 타이머, Web Audio BGM, 방문 카운터, 메모 저장 |
| `manifest.json`, `sw.js` | PWA 설치·오프라인 캐시 |
| `assets/` | 미니룸 일러스트와 앱 아이콘 |

## 화면

- **🏠 홈** — TODAY IS 상태(열일중/회의중/출장중/휴식중), 미니룸, 집중 타이머 25:00 + 오르골 BGM, 채팅 빠른 지시, 바로가기 파도타기
- **📅 일정/루틴** — 지정 4대 캘린더 기준 이번 주·다음 주 일정, 모닝 스캔·하트비트·무들 출석 루틴
- **🎙️ 방송/강의** — 방송·콘텐츠·강의 현황
- **📋 결재/메모** — 확인 대기 안건 체크리스트(메모 포함), 미니 메모장

## 저장 방식

체크 상태, 안건 메모, 미니 메모장, 오늘의 상태, 방문 카운터는 모두 브라우저
`localStorage`에 저장됩니다. 서버로 전송되지 않으며, 기기·브라우저를 바꾸면
따로 저장됩니다.

## 보안

이 저장소는 공개 페이지입니다. 전화번호, 이메일 원문, 계좌번호, 계약 금액·단가,
타인의 민감한 개인정보는 넣지 않습니다. 일정은 업무 제목과 상태 요약 수준으로만
기록합니다.

## 수정하는 방법

1. `data.js`의 일정·안건·루틴을 고칩니다(공개 페이지이므로 민감 정보 금지).
2. `index.html`의 `styles.css?v=`, `data.js?v=`, `app.js?v=` 숫자를 하나 올립니다.
3. `sw.js`의 `CACHE = 'kkmini-vN'` 숫자도 함께 올립니다.
4. 이 폴더 내용을 `socialkim/socialkim.github.io` 저장소의 `office/` 폴더로 올리면
   1분 안에 https://socialkim.github.io/office/ 에 반영됩니다.

```bash
git clone --depth 1 https://github.com/socialkim/socialkim.github.io.git site-deploy
cp -r office-webapp/* site-deploy/office/
cd site-deploy && git add office && git commit -m "office: update" && git push
```
