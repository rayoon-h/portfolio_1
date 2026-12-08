# portfolio_1
NVIDIA AI CAMPUS에서 제작해본 포트폴리오입니다

## 데스크톱 포트폴리오 사이트 사용법

바탕화면의 아이콘을 누르면 창이 열리는 포트폴리오 사이트입니다.
빌드 도구 없이 HTML·CSS·JS만으로 되어 있어, 파일을 그대로 올리면 동작합니다.

## 폴더 구조

```
index.html              ← 뼈대 (거의 고칠 일 없음)
css/style.css           ← 디자인
js/app.js               ← 화면 그리기 (아이콘, 창, 시계, 메뉴)
js/data.js              ← 설정 불러오기 (2단계 전환 때 여기만 고침)
data/desktop.json       ← ★ 내용과 꾸미기는 전부 여기서
assets/icons/           ← 아이콘 이미지
assets/wallpapers/      ← 배경 이미지 (직접 넣기)
assets/work/            ← 작업물 이미지 (직접 넣기)
```

## 내 컴퓨터에서 미리 보기

`index.html`을 더블클릭하면 브라우저 보안 때문에 설정 파일을 못 읽습니다.
폴더에서 간단한 서버를 켜고 보세요.

- 터미널: 이 폴더에서 `python3 -m http.server` → 브라우저에서 `http://localhost:8000`
- 또는 VS Code의 **Live Server** 확장 → `index.html`에서 "Open with Live Server"

## 내용 바꾸기: `data/desktop.json`

### 이름, 이메일
`site.name`, `site.title`, `site.email`을 고치세요. 메뉴의 "연락" 링크(`menu`)도 이메일에 맞게 바꿔 주세요.

### 배경화면
`wallpaper`를 셋 중 하나로 씁니다.

```json
"wallpaper": { "type": "color",    "value": "#6aaaf0" }
"wallpaper": { "type": "gradient", "value": "linear-gradient(180deg, #f2c40f 0%, #ff2a00 100%)" }
"wallpaper": { "type": "image",    "value": "assets/wallpapers/my-photo.jpg" }
```

### 아이콘 이미지 바꾸기
새 이미지(png, svg, gif 모두 가능)를 `assets/icons/`에 넣고 그 아이콘의 `image` 경로를 바꾸세요.
아이콘은 높이 88px(모바일 76px)로 맞춰지니, 정사각형에 가까운 투명 배경 이미지가 가장 잘 어울립니다.

### 아이콘 추가하기
`icons` 목록에 한 덩어리를 더 넣습니다. `action`은 세 가지입니다.

| action | 누르면 | 필요한 값 |
|---|---|---|
| `"window"` | 창이 열림 | `"window": "창 이름"` (아래 `windows`에 같은 이름이 있어야 함) |
| `"link"` | 새 탭으로 이동 (이름 옆에 ↗ 자동 표시) | `"href": "https://..."` |
| `"none"` | 아무 일 없음 (스티커 같은 장식) | 없음. `"tilt": -8`로 살짝 기울일 수 있음 |

예: 새 폴더 아이콘 + 창

```json
{ "id": "posters", "label": "Posters", "image": "assets/icons/folder.svg",
  "action": "window", "window": "posters" }
```
```json
"posters": { "title": "Posters", "size": "large", "type": "projects", "projects": [ ... ] }
```

- 순서는 목록 순서대로 나옵니다. 잠깐 숨기려면 `"hidden": true`를 넣으세요.

### 창 종류 (`windows`)
- `"type": "library"`: Selected Work처럼 분야 폴더 → 목록 → 상세로 들어가는 창 (위 설명 참고).
- `"type": "text"`: 글 창. `body`에 문단을 한 줄씩 씁니다. `{email}`은 이메일 링크로 바뀝니다.
- `"type": "projects"`: 프로젝트 창. `projects`마다 번호·제목·분류(`meta`)·날짜·설명·이미지를 넣습니다.
- `"type": "gallery"`: 썸네일 격자 창. `href`가 있으면 누를 때 그 링크가 새 탭으로 열립니다.
- `"size"`: `"small"`(글 창 크기) 또는 `"large"`.

### Selected Work (분야 폴더 → 프로젝트 목록 → 상세)
`windows["selected-work"]`가 작업물 창입니다. 들어가면 분야 폴더가 보이고, 폴더를 누르면 왼쪽 트리 + 프로젝트 카드, 카드를 누르면 상세가 나옵니다.

- **분야 추가:** `areas`에 `{ "id": "영어-소문자-하이픈", "name": "보이는 이름", "description": "한 줄 설명" }`를 넣습니다.
- **프로젝트 추가:** `projects`에 한 덩어리를 넣고 `area`에 분야의 `id`를 적습니다. 주요 항목:

| 항목 | 뜻 |
|---|---|
| `id` | 주소에 쓰이는 이름 (예: `vibecast` → `내사이트/#vibecast`로 바로 열림) |
| `number`, `name`, `subtitle` | 번호, 이름, 부제 |
| `icon`, `color` | 목록·상세에 쓰는 아이콘, 대표 색 |
| `kind`, `date`, `role` | 개인/팀, 기간, 맡은 역할 (`role`은 비워도 됨) |
| `summary` | 한 줄 소개 |
| `highlights` | 핵심 기술 목록. `[`로 시작하는 줄은 주황색(작성 필요)으로 보임 |
| `result` | 성과 한 줄 (비우면 안 보임) |
| `stack` | 기술 태그 |
| `links` | `[{ "label": "GitHub", "href": "https://..." }]` |
| `thumbnail` | 카드 썸네일 이미지 경로 (비우면 아이콘 + 색 배경) |
| `images` | 상세 아래 이미지 `[{ "src": "assets/work/...", "caption": "...", "ratio": "16/9" }]` |

- 순서는 `projects` 목록 순서대로 나옵니다.

### 성과 강조 (선택)
- `"award": "🏆 대회 · 55명 중 1위"` — 제목 아래 배지
- `"stats": [{"value": "+8,248.73%", "label": "최종 수익률", "accent": true}, ...]` — 요약 아래 큰 숫자 칸. `accent`는 빨간 강조

### 작업 이미지
이미지를 `assets/work/`에 넣고 `src`에 경로를 적으세요. `ratio`는 이미지 비율(가로/세로)입니다. 가로로 긴 화면 캡처는 `"wide": true`를 넣으면 두 칸을 다 써서 크게 보여요.
`src`가 비어 있으면 회색 자리표시로 보입니다.

```json
{ "src": "assets/work/poster-01.jpg", "caption": "포스터 앞면", "ratio": "4/5", "alt": "빨간 배경의 공연 포스터" }
```

## 꾸미기 미리보기 (`?admin`)

주소 끝에 `?admin`이나 `#edit-desktop`을 붙이면(예: `https://내사이트.com/?admin`) 메뉴바에 **꾸미기 (미리보기)**가 생깁니다.
배경 프리셋을 눌러 보고 아이콘을 숨겼다 켜 볼 수 있습니다.
**저장은 되지 않으니**, 마음에 들면 "JSON 복사"를 눌러 `desktop.json`의 `wallpaper`, `icons` 부분에 붙여 넣으세요.
방문자에게 이 기능을 아예 막으려면 `features.adminPreview`를 `false`로 바꾸세요.
배경 프리셋 목록은 `wallpaperPresets`에서 고칩니다.

## 인터넷에 올리기 (GitHub + Vercel 예시)

1. GitHub에서 새 저장소(repository)를 만들고 이 폴더의 파일을 모두 올립니다.
2. Vercel에 GitHub 계정으로 가입한 뒤 새 프로젝트를 만들고 그 저장소를 가져옵니다.
   Framework는 "Other"로 두고, 빌드 설정 없이 배포하면 됩니다.
3. 이후로는 GitHub에서 `desktop.json`을 고치거나 이미지를 올리기만 하면 1~2분 뒤 사이트에 자동 반영됩니다.

Netlify를 쓴다면 같은 방식으로 저장소를 연결하거나, 이 폴더를 Netlify 화면에 끌어다 놓아도 됩니다.

## 나중에 2단계(관리자 로그인)로 갈 때

1. Supabase 같은 서비스에 `desktop.json`과 같은 모양으로 데이터를 옮깁니다.
2. `js/data.js`의 `loadDesktop()`이 파일 대신 데이터베이스를 읽도록 바꿉니다.
3. `js/app.js`의 꾸미기 창(`renderSettings`)에 로그인과 "저장" 버튼을 붙입니다.

화면 코드와 디자인은 그대로 둡니다.
