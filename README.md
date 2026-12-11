<div align="center">

# ☕ POTON COFFEE · Poton number

**매장 영상이 흐르다가, 음료가 준비되면 번호 팝업과 음성 안내로 알려주는 픽업 디스플레이**

</div>

---

## ✨ 주요 기능

| | 기능 | 설명 |
|:-:|---|---|
| 🎬 | **영상 루프** | `public/videos`의 영상이 순서대로 반복 재생돼요 (영상 사이 크로스페이드) |
| 🔢 | **번호 팝업** | 번호를 입력하고 Enter를 누르면 영상 위로 포톤 블루 팝업이 떠요 (약 9초) |
| 🔊 | **벨 + 음성 안내** | "띠-롱" 후 "28번 고객님, 음료가 준비되었습니다." (브라우저 TTS) |
| 📋 | **대기열** | 여러 번호를 연달아 부르면 순서대로 하나씩 띄워요 |
| 🧾 | **최근 호출** | 팝업을 놓친 손님을 위해 오른쪽 아래에 최근 번호 5개를 보여줘요 |
| 📱 | **웹앱 · 구형 브라우저 지원** | 홈 화면에 추가해 전체 화면으로 쓰고, 오래된 DID/태블릿 브라우저에서도 동작해요 |

---

## ⌨️ 단축키 (숫자패드만으로 운영 가능)

| 키 | 동작 |
|---|---|
| `0` – `9` | 번호 입력 (최대 3자리) |
| `Enter` | 호출 · 입력이 비어 있으면 **마지막 번호 다시 호출** |
| `Backspace` | 한 글자 지우기 |
| `.` / `Delete` | 입력 지우기 |
| `+` / `Esc` | 지금 떠 있는 팝업 닫기 |
| `-` | 마지막 호출 취소 |
| `*` | 호출 기록 전체 삭제 (Enter 확정 · `.` 취소) |
| `M` | 음소거 |
| `F10` | 설정 (볼륨 · 소리) |
| `F11` / 화면 터치 | 전체 화면 |

---

## 🎬 영상 바꾸기

1. 영상을 **H.264(MP4)** 로 준비해요. (HEVC/H.265는 구형 기기에서 재생되지 않아요)
2. `public/videos/`에 넣고, [src/components/VideoLoop.tsx](src/components/VideoLoop.tsx)의 `PLAYLIST` 목록을 수정해요.

---

## 🚀 개발

```bash
pnpm install   # 의존성 설치 (pnpm이 없다면 npx pnpm@10 install)
pnpm dev       # 개발 서버 → http://localhost:8443
pnpm build     # 프로덕션 빌드 → dist/
```

GitHub `main`에 푸시하면 Vercel이 자동으로 배포해요.

---

## 🗂️ 구조

```
src/
├── App.tsx                      # 화면 구성
├── store.ts                     # 호출 기록 · 대기열 · 설정 (localStorage 저장)
└── components/
    ├── VideoLoop.tsx            # 영상 순환 재생
    ├── CallPopup.tsx            # 번호 팝업
    ├── AudioController.tsx      # 벨 소리 + 음성 안내
    ├── RecentCalls.tsx          # 최근 호출 번호
    ├── StaffStatus.tsx          # 입력 중 번호 · 음소거 표시
    ├── KeyboardController.tsx   # 단축키
    ├── SettingsOverlay.tsx      # F10 설정
    └── ConfirmationOverlay.tsx  # 기록 삭제 확인
```
