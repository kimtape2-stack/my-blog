# 2048 게임 검증 결과

검증일: 2026-06-26
검증 방법: PLAN.md 대비 코드 리뷰 + Claude Preview(실제 브라우저)로 동작 확인

## 1. 코드 검토

- **이동 알고리즘**: `game.js`의 `move()`가 PLAN.md 설계대로 회전/전치 기반으로 구현됨.
  - up: transpose만, down: transpose+reverse, right: reverse만, left: 그대로 → 공통 `moveLeft()` 로직(압축 → 병합 → 패딩) 적용 후 역변환. PLAN.md의 방향별 매핑과 정확히 일치.
  - `slideAndMergeRow()`에서 병합은 왼쪽부터 한 번만 일어나도록 `i += 2`로 인덱스를 건너뛰어 처리 → **같은 턴에 재병합되는 버그 없음** (예: `[2,2,2,2]` → `[4,4]`로 정상 처리, 4개가 한 번에 합쳐지지 않음).
  - 이동 전/후 보드를 `boardsEqual`로 비교해 `moved` 판정, 변화 없으면 타일 스폰 스킵 → 정확.
- **게임 종료 판정**: `isGameOver()`(= `isBoardFull() && !hasAnyMove()`)가 보드가 가득 찼고 인접 동일값 쌍이 없을 때만 true. 빈 칸이 있으면 즉시 false 반환. 로직 정확.
- **외부 라이브러리 사용 여부**: `index.html`에 `<script src="game.js">`, `<script src="ui.js">`만 로드, CDN/외부 패키지 없음. `style.css`도 자체 CSS 변수만 사용. 블로그 본체 CSS와 독립적으로 동작. PLAN.md 요구사항 충족.
- **점수/최고점수**: `score += gained`로 누적, `ui.js`의 `render()`에서 `score > best`일 때만 `localStorage.setItem('2048-best-score', ...)` 호출. try/catch로 localStorage 접근 실패 시 degrade 처리됨.
- **모바일 터치**: `touchstart/touchmove/touchend` 리스너 등록, `touchmove`에서 `preventDefault()`로 스크롤 방지, 임계값(30px) 기반 방향 판정 — PLAN.md 설계와 일치.

코드 검토 결과 **명백한 버그 없음**.

## 2. 브라우저 동작 검증 (Claude Preview)

정적 서버(`npx serve`, port 5600)로 `app/2048/index.html`을 띄워 실제 확인.

- **초기 로드**: 보드에 타일 2개(값 2) 정상 스폰. 콘솔 에러 없음.
- **키보드 이동**: `ArrowLeft/Up/Right/Down`을 `KeyboardEvent`로 dispatch하여 4방향 모두 테스트.
  - Left: `[2,0,2,0]` 형태 두 타일이 `[4,0,0,0]`으로 정상 병합.
  - Up/Right/Down 연속 이동에도 보드가 매번 올바르게 재배치됨 (`Game2048.getBoard()`로 직접 확인).
- **점수 갱신 및 localStorage**: 병합 후 SCORE/BEST 박스에 점수가 정상 반영(예: 4점). `localStorage.getItem('2048-best-score')` 값이 `"4"`로 저장됨을 확인.
- **New Game 버튼**: 클릭 시 `Game2048.reset()` 호출 → 보드가 새 타일 2개로 초기화, score가 0으로 리셋됨을 확인.
- **게임 종료 판정 (실전)**: 새 게임 시작 후 상/하/좌/우를 반복 dispatch하여 실제로 게임오버 상태(보드가 가득 차고 더 이상 이동 불가)에 도달. `Game2048.isOver()`가 `true`로 바뀌고, `#game-over` 오버레이의 `hidden` 클래스가 자동으로 제거되어 "Game Over" 화면이 실제로 표시됨을 스크린샷으로 확인 (SCORE/BEST 868로 동일하게 갱신).
- **다시하기 버튼**: Game Over 상태에서 `#retry` 클릭 시 보드/점수가 정상 초기화되고 오버레이가 다시 숨겨짐을 확인.
- **모바일 반응형**: `preview_resize`로 375x812(모바일 프리셋), 320x600(더 좁은 폭)에서 확인 — 헤더, 점수판, 버튼, 4x4 보드, 안내 텍스트 모두 가로 폭에 맞춰 정상 표시되고 레이아웃 깨짐 없음. `window.resize` 이벤트에서 `render()`가 재호출되어 타일의 px 좌표가 새 보드 크기에 맞게 재계산됨을 확인 (좁은 화면에서도 타일이 보드 칸에 정확히 위치).
- **콘솔 로그**: 전체 시나리오(초기 로드, 이동, 게임오버, 재시작, 리사이즈) 동안 콘솔 에러/경고 없음.

## 3. 발견한 문제 및 수정 내역

검증 과정에서 **버그를 발견하지 못함**. 코드 수정 없음 (`app/2048/` 내 파일 변경 없음).

## 4. 화면 상태 (스크린샷 기반)

- 초기 화면: 어두운 배경에 네온 핑크/그린 포인트 컬러, SCORE/BEST 박스, New Game 버튼, 4x4 빈 보드 + 타일 2개(값 2) 정상 표시.
- 이동/병합 후: 타일 값과 위치가 보드 상태와 일치, 점수 박스 숫자 갱신.
- Game Over 화면: 보드 위에 반투명 오버레이 + "Game Over" 텍스트 + "다시하기" 버튼이 중앙에 표시됨 (다만 화면 스크롤 위치에 따라 보드 하단부 타일과 겹쳐 보이는 경우가 있었으나, 이는 뷰포트 높이가 짧아 스크롤이 필요한 데스크톱 480px 폭 캡처에서만 발생한 시각적 현상이며 오버레이 자체는 `position:absolute; inset:0`으로 보드 전체를 정확히 덮고 있어 기능상 문제는 아님).
- 모바일(375px, 320px) 화면: 헤더 링크/타이틀, 점수판 2열, 버튼, 보드, 안내문 모두 화면 폭에 맞게 축소되어 정상 표시.

## 5. 최종 결론

코드 검토와 실제 브라우저(Claude Preview) 동작 검증을 모두 통과했다. 이동/병합 알고리즘, 점수 및 최고점수 localStorage 연동, 새 게임/다시하기 버튼, 게임 종료 판정, 모바일 반응형 레이아웃 모두 PLAN.md 설계대로 정확히 동작하며 콘솔 에러도 없다.

**배포 가능.**
