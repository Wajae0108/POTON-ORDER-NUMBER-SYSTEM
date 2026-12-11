import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AlertStyle, Call, Order } from "./types";

/** 이전 버전(번호판 화면)에서 저장한 소리·음성 설정을 처음 한 번 이어받음 */
type SoundSettings = {
  muted: boolean;
  volume: number;
  voiceURI: string;
  speechRate: number;
  alertStyle: AlertStyle;
  alertLevel: number;
};
const DEFAULT_SOUND: SoundSettings = {
  muted: false,
  volume: 0.85,
  voiceURI: "",
  speechRate: 1.05,
  alertStyle: "classic",
  alertLevel: 0.7,
};
function legacySound(): SoundSettings {
  try {
    const raw = window.localStorage.getItem("poton-stack-v1");
    const old = raw ? JSON.parse(raw).state : null;
    if (!old) return DEFAULT_SOUND;
    const pick = <K extends keyof SoundSettings>(key: K): SoundSettings[K] =>
      old[key] !== undefined ? old[key] : DEFAULT_SOUND[key];
    return {
      muted: pick("muted"),
      volume: pick("volume"),
      voiceURI: pick("voiceURI"),
      speechRate: pick("speechRate"),
      alertStyle: pick("alertStyle"),
      alertLevel: pick("alertLevel"),
    };
  } catch {
    return DEFAULT_SOUND;
  }
}

const padOrder = (value: string) => ("000" + value).slice(-3);
const HISTORY_LIMIT = 12;

type OrderState = {
  history: Order[];
  /** 지금 화면에 떠 있는 호출 */
  current: Call | null;
  /** 현재 팝업이 끝나면 이어서 띄울 호출 */
  queue: Call[];
  pendingInput: string;
  clearConfirmation: boolean;
  settingsOpen: boolean;
  muted: boolean;
  volume: number;
  /** TTS 음성 식별자(voiceURI). 빈 문자열이면 자동 선택 */
  voiceURI: string;
  speechRate: number;
  alertStyle: AlertStyle;
  /** 알림음 전용 볼륨(0~1). 전체 볼륨과 별개로 곱해짐 */
  alertLevel: number;
  appendDigit: (digit: string) => void;
  backspace: () => void;
  clearInput: () => void;
  submit: () => void;
  recall: () => void;
  dismissCurrent: () => void;
  cancelLatest: () => void;
  requestClear: () => void;
  confirmClear: () => void;
  cancelClear: () => void;
  toggleSettings: () => void;
  setMuted: (value: boolean) => void;
  setVolume: (value: number) => void;
  setVoiceURI: (value: string) => void;
  setSpeechRate: (value: number) => void;
  setAlertStyle: (value: AlertStyle) => void;
  setAlertLevel: (value: number) => void;
};

let nonceSeed = 0;
const makeCall = (order: Order, recalled: boolean): Call => ({
  order,
  recalled,
  nonce: Date.now() * 10 + (nonceSeed++ % 10),
});

/** 비어 있으면 바로 띄우고, 팝업이 떠 있으면 대기열 뒤에 붙임 */
const enqueue = (state: OrderState, call: Call) =>
  state.current ? { queue: state.queue.concat(call) } : { current: call };

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      history: [],
      current: null,
      queue: [],
      pendingInput: "",
      clearConfirmation: false,
      settingsOpen: false,
      ...legacySound(),
      appendDigit: (digit) =>
        set((state) => ({
          pendingInput:
            state.pendingInput.length < 3 ? state.pendingInput + digit : state.pendingInput,
        })),
      backspace: () => set((state) => ({ pendingInput: state.pendingInput.slice(0, -1) })),
      clearInput: () => set({ pendingInput: "" }),
      submit: () => {
        const state = get();
        if (!state.pendingInput) {
          state.recall();
          return;
        }
        const order: Order = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          number: padOrder(state.pendingInput),
          createdAt: Date.now(),
        };
        set({
          history: state.history.concat(order).slice(-HISTORY_LIMIT),
          pendingInput: "",
          ...enqueue(state, makeCall(order, false)),
        });
      },
      recall: () => {
        const state = get();
        const order = state.history[state.history.length - 1];
        if (!order) return;
        set(enqueue(state, makeCall(order, true)));
      },
      dismissCurrent: () =>
        set((state) => ({ current: state.queue[0] || null, queue: state.queue.slice(1) })),
      cancelLatest: () =>
        set((state) => {
          const removed = state.history[state.history.length - 1];
          if (!removed) return {};
          const isRemoved = (call: Call) => call.order.id === removed.id;
          const queue = state.queue.filter((call) => !isRemoved(call));
          // 지금 떠 있는 팝업이 취소한 번호면 바로 내리고 다음 호출로 넘어감
          if (state.current && isRemoved(state.current)) {
            return {
              history: state.history.slice(0, -1),
              current: queue[0] || null,
              queue: queue.slice(1),
            };
          }
          return { history: state.history.slice(0, -1), queue };
        }),
      requestClear: () => set({ clearConfirmation: true }),
      confirmClear: () =>
        set({
          history: [],
          current: null,
          queue: [],
          pendingInput: "",
          clearConfirmation: false,
        }),
      cancelClear: () => set({ clearConfirmation: false }),
      toggleSettings: () => set((state) => ({ settingsOpen: !state.settingsOpen })),
      setMuted: (value) => set({ muted: value }),
      setVolume: (value) => set({ volume: value }),
      setVoiceURI: (value) => set({ voiceURI: value }),
      setSpeechRate: (value) => set({ speechRate: value }),
      setAlertStyle: (value) => set({ alertStyle: value }),
      setAlertLevel: (value) => set({ alertLevel: value }),
    }),
    {
      name: "poton-video-v1",
      partialize: (state) => ({
        history: state.history,
        muted: state.muted,
        volume: state.volume,
        voiceURI: state.voiceURI,
        speechRate: state.speechRate,
        alertStyle: state.alertStyle,
        alertLevel: state.alertLevel,
      }),
    },
  ),
);
