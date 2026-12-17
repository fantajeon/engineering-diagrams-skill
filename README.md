# Engineering Diagrams · Signal Sheet

`engineering-diagrams`는 하드웨어 구조, 알고리즘, 수학 함수를 **브라우저에서 직접 조작할 수 있는 도면**으로 만드는 스킬입니다. React 19로 만든 편집기와 예제가 HTML 파일 하나에 들어 있어, 파일을 만든 뒤에는 인터넷이나 별도 서버 없이 열 수 있습니다.

## 설치와 실행

[Node.js 20 이상](https://nodejs.org/)과 Git을 준비하세요. AI 에이전트에서 사용하려면 방법 1, 편집기만 실행하려면 방법 2를 선택하세요.

### 방법 1. 에이전트에 스킬 설치

사용할 프로젝트 폴더에서 다음 명령을 실행하고 설치할 에이전트를 선택하세요.

```sh
npx skills add fantajeon/engineering-diagrams-skill --skill engineering-diagrams --project
```

- **Codex**만 사용한다면 명령 끝에 `--agent codex`를 붙이세요.
- **Claude Code**만 사용한다면 `--agent claude-code`를 붙이세요.
- **모든 프로젝트**에서 쓰려면 `--project` 대신 `--global`을 사용하세요.

`npx skills list --project`에서 `engineering-diagrams`가 보이는지 확인하세요. 전역으로 설치했다면 `npx skills list --global`을 사용합니다. 설치 후 에이전트의 새 대화에서 이렇게 요청해 보세요.

> engineering-diagrams로 7, 2, 8, 1, 6, 3, 5를 퀵 정렬하는 과정을 보여 줘. 피벗이 확정될 때마다 멈춰 볼 수 있는 HTML로 만들어 줘.

### 방법 2. 저장소에서 편집기 직접 실행

아래 명령은 **환기 장치 조작 패널**을 첫 화면으로 하는 HTML을 만듭니다. 저장소에 React UI 번들이 포함되어 있어 예제를 만들 때는 `npm install`이 필요 없습니다.

```sh
git clone https://github.com/fantajeon/engineering-diagrams-skill.git
cd engineering-diagrams-skill
node skills/engineering-diagrams/scripts/build.mjs "조작 패널 · 환기 장치" out/Signal-Sheet
```

`out/Signal-Sheet.html`을 더블클릭해 브라우저에서 여세요. 왼쪽 위 **예제 선택** 메뉴에서 다른 도면으로 전환할 수 있습니다. 명령줄에서 예제와 부품 목록을 확인하려면 다음 명령을 실행하세요.

```sh
node skills/engineering-diagrams/scripts/build.mjs list
```

## 샘플 화면

### 환기 장치 조작 패널

**전원**을 누르면 표시등이 켜집니다. 세로 손잡이를 위로 끌면 흡기 댐퍼가 올라가고, 다이얼을 돌리면 팬이 회전합니다. **조작법**을 누르면 도면 위에 설명이 뜹니다.

![전원이 켜지고 댐퍼 높이가 82%, 팬 회전각이 299도로 설정된 조작 패널](docs/images/controls.jpg)

### 퀵 정렬

**퀵 정렬 → 다음 분할**을 누르면 첫 피벗 `5`가 네 번째 칸에 고정됩니다. 숫자를 눌러 해당 단계에서의 역할을 확인하거나, 왼쪽 다이얼로 비교와 교환 과정을 앞뒤로 살펴보세요.

![첫 분할 후 피벗 5를 기준으로 왼쪽에 2, 1, 3과 오른쪽에 6, 8, 7이 놓인 퀵 정렬 화면](docs/images/quicksort.jpg)

### CoWoS-S 반도체 패키지

**반도체 패키지 · CoWoS-S → 분해도**에서 기판, 인터포저, SoC, HBM3의 위치를 확인하세요. 화면을 끌어 시점을 바꾸거나 왼쪽에서 적층 수와 분해 간격을 조절할 수 있습니다. 치수와 사양은 구조 설명용 예시입니다.

![기판 위에 실리콘 인터포저, SoC와 두 HBM3 스택을 분리해 표시한 패키지 분해도](docs/images/cowos.jpg)

### 단위원과 삼각함수

**단위원 · sin / cos**에서 아래 시간 막대를 움직이면 단위원 위의 점과 그래프의 두 점이 함께 이동합니다. 같은 각도에서 가로 좌표가 `cos θ`, 세로 좌표가 `sin θ`에 대응합니다.

![각도 112.5도에서 단위원의 점과 사인 및 코사인 곡선의 값을 연결한 화면](docs/images/unit-circle.jpg)

## 저장과 공유

- **HTML 저장**: 편집 가능한 도면과 조작 설정, 주석을 보관합니다. 다시 열면 조작부는 설정한 초깃값에서 시작합니다.
- **SVG 내보내기**: 현재 화면의 도면을 정적 벡터 이미지로 저장합니다.
- **모션 SVG**: 타임라인의 전체 동작을 12fps로 재생합니다. 마우스로 직접 조작한 과정은 녹화하지 않습니다.

빌드 명령은 HTML과 함께 `.svg`, `.motion.svg` 파일도 만듭니다. 단계형 예제에서 빌드한 정적 SVG는 마지막 단계를 보여 줍니다. 특정 단계가 필요하면 HTML에서 그 단계로 이동한 뒤 **SVG 내보내기**를 누르세요. 도면에 적용하지 않은 주석과 설명 팝업은 SVG에 포함되지 않습니다.

## React 편집기 개발

화면 구성과 입력 처리는 [src/editor.jsx](src/editor.jsx), SVG 도면과 타임라인 계산은 [kit/diagram.mjs](skills/engineering-diagrams/kit/diagram.mjs)에 있습니다. [kit/editor.js](skills/engineering-diagrams/kit/editor.js)는 React와 도면 엔진을 연결하고 부품 편집, 주석, 파일 저장을 처리합니다.

React UI를 수정할 때만 저장소 루트에서 다음 명령을 실행하세요.

```sh
npm ci
npm run build:ui
npm run check:ui
npm test
node skills/engineering-diagrams/scripts/build.mjs "퀵 정렬" out/preview
```

`out/preview.html`을 열어 변경 사항을 확인하세요. `npm run build:ui`는 React와 React DOM을 포함한 `skills/engineering-diagrams/kit/react-ui.js`를 생성합니다. 배포할 때는 JSX 소스와 번들을 함께 커밋하세요. HTML을 열 때 CDN이나 개발 서버에 연결하지 않습니다.
