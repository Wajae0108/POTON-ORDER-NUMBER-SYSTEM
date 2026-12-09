import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AlertStyle, DisplayTheme, Order, PerformanceMode } from "./types";

const padOrder = (value: string) => value.padStart(3, "0").slice(-3);

const starterOrders: Order[] = ["024", "025", "026", "027", "028"].map((number, index) => ({
  id: `starter-${number}`,
  number,
  createdAt: Date.now() - (5 - index) * 90_000,
}));

type OrderState = {
  history: Order[];
  queue: Order[];
  pendingInput: string;
  isAmbient: boolean;
  lastActivity: number;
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
  performanceMode: PerformanceMode;
  theme: DisplayTheme;
  announcement: { order: Order; nonce: number; recalled: boolean } | null;
  appendDigit: (digit: string) => void;
  backspace: () => void;
  clearInput: () => void;
  submit: () => void;
  landOrder: (id: string) => void;
  recall: () => void;
  cancelLatest: () => void;
  requestClear: () => void;
  confirmClear: () => void;
  cancelClear: () => void;
  setAmbient: (value: boolean) => void;
  markActivity: () => void;
  toggleSettings: () => void;
  setMuted: (value: boolean) => void;
  setVolume: (value: number) => void;
  setVoiceURI: (value: string) => void;
  setSpeechRate: (value: number) => void;
  setAlertStyle: (value: AlertStyle) => void;
  setAlertLevel: (value: number) => void;
  setPerformanceMode: (mode: PerformanceMode) => void;
  setTheme: (theme: DisplayTheme) => void;
  toggleTheme: () => void;
};

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      history: starterOrders,
      queue: [],
      pendingInput: "",
      isAmbient: false,
      lastActivity: Date.now(),
      clearConfirmation: false,
      settingsOpen: false,
      muted: false,
      volume: 0.72,
      voiceURI: "",
      speechRate: 1.05,
      alertStyle: "classic",
      alertLevel: 0.7,
      performanceMode: "auto",
      theme: "default",
      announcement: null,
      appendDigit: (digit) =>
        set((state) => ({
          pendingInput:
            state.pendingInput.length < 3 ? state.pendingInput + digit : state.pendingInput,
          lastActivity: Date.now(),
          isAmbient: false,
        })),
      backspace: () =>
        set((state) => ({
          pendingInput: state.pendingInput.slice(0, -1),
          lastActivity: Date.now(),
          isAmbient: false,
        })),
      clearInput: () => set({ pendingInput: "", lastActivity: Date.now(), isAmbient: false }),
      submit: () => {
        const raw = get().pendingInput;
        if (!raw) {
          get().recall();
          return;
        }
        const order: Order = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          number: padOrder(raw),
          createdAt: Date.now(),
        };
        set((state) => ({
          history: [...state.history, order].slice(-18),
          queue: [],
          pendingInput: "",
          announcement: { order, nonce: Date.now(), recalled: false },
          lastActivity: Date.now(),
          isAmbient: false,
        }));
      },
      landOrder: (id) => {
        const state = get();
        const order = state.queue.find((item) => item.id === id);
        if (!order) return;
        set({
          history: [...state.history, order].slice(-18),
          queue: state.queue.filter((item) => item.id !== id),
          announcement: { order, nonce: Date.now(), recalled: false },
          lastActivity: Date.now(),
          isAmbient: false,
        });
      },
      recall: () => {
        const order = get().history[get().history.length - 1];
        if (!order) return;
        set({
          announcement: { order, nonce: Date.now(), recalled: true },
          lastActivity: Date.now(),
          isAmbient: false,
        });
      },
      cancelLatest: () =>
        set((state) => ({
          history: state.history.slice(0, -1),
          lastActivity: Date.now(),
          isAmbient: false,
        })),
      requestClear: () =>
        set({ clearConfirmation: true, lastActivity: Date.now(), isAmbient: false }),
      confirmClear: () =>
        set({
          history: [],
          queue: [],
          pendingInput: "",
          clearConfirmation: false,
          lastActivity: Date.now(),
          isAmbient: false,
        }),
      cancelClear: () => set({ clearConfirmation: false }),
      setAmbient: (value) => set({ isAmbient: value }),
      markActivity: () => set({ lastActivity: Date.now(), isAmbient: false }),
      toggleSettings: () => set((state) => ({ settingsOpen: !state.settingsOpen })),
      setMuted: (value) => set({ muted: value }),
      setVolume: (value) => set({ volume: value }),
      setVoiceURI: (value) => set({ voiceURI: value }),
      setSpeechRate: (value) => set({ speechRate: value }),
      setAlertStyle: (value) => set({ alertStyle: value }),
      setAlertLevel: (value) => set({ alertLevel: value }),
      setPerformanceMode: (mode) => set({ performanceMode: mode }),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === "default" ? "christmas" : "default" })),
    }),
    {
      name: "poton-stack-v1",
      partialize: (state) => ({
        history: state.history,
        muted: state.muted,
        volume: state.volume,
        voiceURI: state.voiceURI,
        speechRate: state.speechRate,
        alertStyle: state.alertStyle,
        alertLevel: state.alertLevel,
        performanceMode: state.performanceMode,
        theme: state.theme,
      }),
    },
  ),
);
