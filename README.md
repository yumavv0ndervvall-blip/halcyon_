# PERSONA ARCHIVE

CherryMango님의 ARCH 세계관 기반 비공식 2차 창작 페르소나 아카이브.
이 사이트는 AI의 도움을 받아 제작되었습니다.

## 폴더 구조

```
index.html  relations.html  prompt.html                  ← 메뉴 페이지
alpha.html  rearguard.html  sfs.html                     ← 유닛 설정
roster/
  index.html                                             ← 로스터 (주소: /roster)
  kain.html  lexi.html  (앞으로 만들 프로필들)            ← 캐릭터 프로필 (주소: /roster/kain)

data/
  characters.js   ★ 캐릭터 명부 — 로스터·관계도·메이커가 모두 여기서 읽음
  relations.js    인물 관계도 내용 (relations-maker 로 만듦)
  prompts.js      프롬프트 아카이브 기록

assets/
  css/halcyon.css     사이트 전체 디자인
  js/halcyon.js       메뉴·푸터·커서·전환·이미지 확대·프로필 렌더링
  js/secrets.js       비밀 설정 백로그 연출 (글리치 · 눈보라 · 북극성)
  js/relations.js     관계도 그리기

tools/                ← 메뉴에 없음 (주소로만 접속, 나만 사용)
  profile-maker.html
  relations-maker.html

images/               ← 종류별 폴더
  profile/      로스터·관계도 얼굴 (_pf) · 프로필 상단 이미지 (_sg)
  prompt/       프롬프트 아카이브 (_frs 썸네일 · _fr 원본)
  unit/         유닛 페이지 멤버 이미지 (_unit)
  backlog/      백로그 이미지 (_backlog · _backlog_secret)
  themesong/    테마송 커버 (_song)
  _unused/      지금 사이트에서 안 쓰는 이미지 (보관용)
```

## 자주 하는 작업

### 새 캐릭터를 로스터에 추가
1. `images/profile/{id}_pf.png` 업로드 (세로 650×950 권장)
2. `data/characters.js` 의 `list` 에 한 줄 추가
   ```js
   { id: "rem", name: "렘", code: "REM", group: "vanguard", attr: "lightning", grade: "S급 번개", page: "" },
   ```
   → 로스터, 관계도, 메이커 인물 목록에 자동으로 나타납니다.

### 프로필 페이지 만들기 / 고치기
1. `https://…/halcyon_/tools/profile-maker` 접속
2. 새로 만들기, 또는 상단 **기존 프로필 불러오기**로 이미 올린 페이지를 불러와 수정
3. **HTML 내보내기** → 받은 `{이름}.html` 을 저장소의 `roster/` 폴더에 업로드
4. `data/characters.js` 에서 그 캐릭터의 `page` 에 `roster/파일이름` 을 적기 (예: `page: "roster/rem"`)
   → 로스터 카드가 열람 가능(파란 점)으로 바뀝니다.

- 섹션과 정보표 항목은 드래그하거나 ↑↓로 순서를 바꿀 수 있어요.
- 백로그에서 **비밀 설정 연출**(글리치 / 눈보라 / 북극성)을 고르면
  ① 해제 전 내용 · ② 해제 후 내용 · 트리거를 따로 적는 칸이 열리고,
  **▶ 미리보기에서 연출 실행**으로 바로 확인할 수 있습니다.
- 작성 중인 내용은 브라우저에 자동 저장됩니다.
- **프리셋**: 상단 `프리셋` 버튼으로 지금 내용을 이름 붙여 저장 · 불러오기 · 덮어쓰기 할 수 있어요. 다른 컴퓨터로 옮길 땐 프리셋 파일로 내보내기/가져오기.
- **이미지 업로드**: 이미지·음원 칸 옆 `업로드`로 파일을 고르면 미리보기에 바로 보여요. 경로 칸에는 올려야 할 이름(예: `images/profile/rem_pf.png`)이 자동으로 들어가니, 그 이름으로 저장소에 파일을 올리면 됩니다.
- **로스터 미리보기**: 로스터 카드 모양과 클릭 연출을 미리 볼 수 있고, `data/characters.js` 에 넣을 한 줄을 만들어 줍니다.

### 인물 관계도 고치기
1. `…/tools/relations-maker` 접속
2. 관계선 · 인물 시점 · 묶음 소개 · 그룹 · 관계 유형 탭에서 편집 (오른쪽에 실시간 미리보기)
3. **relations.js 내보내기** → `data/relations.js` 에 덮어쓰기

### 프롬프트 기록 추가
`data/prompts.js` 배열 끝에 같은 형식으로 추가하고 이미지를 `images/prompt/` 에 올리기.

### 메뉴 바꾸기
`assets/js/halcyon.js` 맨 위 `NAV` 배열. (모든 페이지에 자동 반영)

## 이미지 파일 이름 규칙

| 용도 | 폴더 / 파일 이름 |
|---|---|
| 로스터 · 관계도 얼굴 | `images/profile/{id}_pf.png` |
| 프로필 상단 이미지 | `images/profile/{id}_sg.png` |
| 프롬프트 | `images/prompt/{id}_frs.png`(썸네일) · `{id}_fr.png`(원본) |
| 유닛 페이지 멤버 | `images/unit/{id}_unit.png` |
| 백로그 | `images/backlog/{id}_backlog.png` (비밀 이미지: `{id}_backlog_secret.png`) |
| 테마송 커버 | `images/themesong/{id}_song.png` |

## 업데이트가 바로 안 보일 때
GitHub Pages 는 CSS·JS 를 잠시 캐시합니다. 디자인 파일을 바꿨다면 각 HTML 의 `?v=6` 를 `?v=7` 처럼 올리거나, 몇 분 뒤 새로고침하세요.
