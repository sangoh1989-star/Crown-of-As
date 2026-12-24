# tools/ — 자동 점검 도구 (Node.js)

게임 실행에는 필요 없습니다. `index.html`은 지금처럼 빌드 도구 없이 `file://` 또는 GitHub Pages에서 그대로 동작하며,
아래 도구는 Node.js(18 이상)로 실제 게임 스크립트를 불러와 점검만 수행합니다.

| 스크립트 | 역할 |
| --- | --- |
| `check-static.js` | JavaScript 문법(`vm.Script`), `index.html`의 중복 id·로컬 참조·`?v=`, CSS 중괄호·글자 크기·절대 경로( `file://` 호환) 점검 |
| `audit-data.js` | `world-content.js`·`campaign.js`의 절차 데이터(왕국·마을·지역·지명 1,080·몬스터 320·장비 2,700여 종·물약)와 지형 사건 40종·광장 재회·왕국 인연·소문/의뢰 템플릿 무결성 감사 |
| `smoke-scenario.js` | 실제 스크립트를 Node vm + 최소 DOM 대역에서 굴려 유년기→성년→마을→광장→필드(심안)→전투(심안·이전 행동 다시·간략 로그)→저장/불러오기→결말·다회차 계승→장비 비교 시나리오 확인 |
| `simulate-combat.js` | 실제 전투 함수로 레벨 1~30 동레벨 몬스터 전투를 시뮬레이션(상점 장비 / 3티어 뒤처짐 / 갑옷 없음). `--check`로 설계서 기준 확인 |
| `run-all.js` | 위 네 가지를 차례로 실행 (`npm test`) |
| `lib/load-game.js` | 네 스크립트를 한 vm 컨텍스트에서 불러오는 공용 로더와 최소 DOM/storage 대역 |

```bash
node tools/run-all.js
# 또는
npm test
npm run balance
```

한계: DOM 대역은 레이아웃·CSS·실제 화면 그리기를 재현하지 않으므로, 실제 브라우저의 시각 배치·모바일 실기기·`file://` 더블클릭 실행은 별도로 확인해야 합니다.
