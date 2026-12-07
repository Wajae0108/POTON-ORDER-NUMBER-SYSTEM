<div align="center">

# ☕ POTON COFFEE · Order Display

**완성된 주문 번호를 큼직한 타이포그래피와 3D 블록으로 알려주는 카페 픽업 디스플레이**

<br />

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r187-000000?style=flat-square&logo=threedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)

</div>

---

## ✨ 주요 기능

| | 기능 | 설명 |
|:-:|---|---|
| 🔢 | **숫자패드 호출** | 키보드나 숫자패드로 번호를 입력하고 Enter를 누르면 바로 호출돼요 |
| 🧱 | **3D 주문 스택** | 호출된 주문이 물리 엔진(Rapier)으로 떨어져 차곡차곡 쌓여요 |
| 📋 | **픽업 보드** | 최근 호출 번호를 보드와 하단 히스토리에 보여줘요 (최대 18건) |
| 🔔 | **호출음** | Web Audio로 만든 벨 소리. 테마마다 멜로디가 달라요 |
| 🎄 | **크리스마스 테마** | `/` 키 하나로 기본 ↔ 크리스마스 테마를 전환해요 |
| 🌙 | **대기 모드** | 60초 동안 입력이 없으면 앰비언트 화면으로 바뀌어요 |
| ⚡ | **성능 프로필** | 기기 사양에 맞춰 렌더링 품질을 자동 조절해요 (`LIVE / 60` · `ECO / 30`) |
| 💾 | **상태 저장** | 주문 기록, 볼륨, 테마, 성능 설정이 브라우저에 저장돼 새로고침해도 유지돼요 |

---

## ⌨️ 단축키

### 주문 호출

| 키 | 동작 |
|---|---|
| `0` – `9` | 주문 번호 입력 (최대 3자리, 앞자리는 0으로 채움) |
| `Enter` | 입력한 번호 호출 · 입력이 비어 있으면 **마지막 번호 재호출** |
| `Backspace` | 한 글자 지우기 |
| `Delete` / 숫자패드 `.` | 입력 지우기 |
| `-` | 마지막 호출 취소 |
| `*` | 전체 기록 삭제 (Enter로 확인 · Delete로 취소) |

### 디스플레이

| 키 | 동작 |
|---|---|
| `/` 또는 `C` | 테마 전환 (기본 ↔ 크리스마스) |
| `M` | 음소거 켜기/끄기 |
| `F10` | 설정 패널 열기/닫기 |
| `F11` | 전체 화면 |

> 💡 숫자패드만으로 호출 작업을 모두 할 수 있게 되어 있어요. 숫자 · `Enter` · `.` · `-` · `*` · `/`

---

## 🚀 시작하기

**필요한 것:** Node.js 22 이상, pnpm 10

```bash
# 의존성 설치 (pnpm이 없다면 npx pnpm@10 install)
pnpm install

# 개발 서버 실행 → http://localhost:8443
pnpm dev

# 프로덕션 빌드 → dist/
pnpm build

# 빌드 결과 미리보기
pnpm preview
```

포트는 `PORT` 환경 변수로 바꿀 수 있어요.

---

## 🗂️ 프로젝트 구조

```
src/
├── App.tsx                      # 화면 레이아웃 (상단 바 · 3D 씬 · 픽업 보드 · 히스토리)
├── store.ts                     # Zustand 전역 상태 + localStorage 저장
├── types.ts                     # Order · DisplayTheme · PerformanceMode 타입
├── index.css                    # 전역 스타일 + 테마 스타일
└── components/
    ├── BlockScene.tsx           # React Three Fiber 3D 씬
    ├── OrderBlock.tsx           # 주문 번호가 새겨진 3D 블록
    ├── CalledNumbersBoard.tsx   # 픽업 번호 보드
    ├── OrderHistory.tsx         # 하단 호출 히스토리
    ├── KeyboardController.tsx   # 전역 단축키 처리
    ├── AudioController.tsx      # 호출음 · 충돌음
    ├── AmbientMode.tsx          # 60초 대기 모드 전환
    ├── PerformanceManager.tsx   # 렌더링 프로필 (auto · quality · efficient)
    ├── SettingsOverlay.tsx      # F10 설정 패널
    └── ConfirmationOverlay.tsx  # 기록 삭제 확인창
```

---

## ⚙️ 설정 패널 (`F10`)

- **Output volume:** 호출음 볼륨 (0–100)
- **Sound output:** 음소거 / 활성
- **Display theme:** `default` · `christmas`
- **Render profile**
  - `auto`: CPU 코어가 4개 이하이거나 '동작 줄이기'가 켜져 있으면 절전 모드
  - `quality`: 그림자와 고해상도로 렌더링
  - `efficient`: 저사양 기기에 맞춘 절전 렌더링

---

## ☁️ 배포

[vercel.json](vercel.json)이 들어 있어서 Vercel에 바로 배포할 수 있어요. 모든 경로를 `index.html`로 보내는 SPA 설정이 되어 있어요.

<div align="center">
<br />

**POTON COFFEE** ●

</div>
