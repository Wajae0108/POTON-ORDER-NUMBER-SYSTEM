import { useEffect, useRef } from "react";
import { useOrderStore } from "../store";
import type { AlertStyle, DisplayTheme } from "../types";

type AudioWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };

function createContext() {
  const AudioCtor = window.AudioContext || (window as AudioWindow).webkitAudioContext;
  return AudioCtor ? new AudioCtor() : null;
}

function tone(
  context: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  gain: number,
) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.025);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

/** 알림음 전용 출력 버스: 알림음 볼륨 → 컴프레서 → 스피커 (크게 올려도 찢어지지 않게) */
const alertBus = new WeakMap<AudioContext, AudioNode>();

function createAlertBus(context: AudioContext, level: number) {
  const master = context.createGain();
  master.gain.value = Math.max(0, level) * 4; // 슬라이더 100% = 4배
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 12;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.2;
  master.connect(compressor).connect(context.destination);
  alertBus.set(context, master);
}

const output = (context: AudioContext): AudioNode => alertBus.get(context) ?? context.destination;

function bell(
  context: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  gain: number,
) {
  // 밝고 맑게 들리되 거슬리지 않도록: 정수배 배음(2, 3배)만 쓰고, 금속성을 내는 비정수 배음은 제외
  const partials = [
    { ratio: 1, level: 1 },
    { ratio: 2, level: 0.42 },
    { ratio: 3, level: 0.14 },
    { ratio: 4, level: 0.05 },
  ];

  partials.forEach(({ ratio, level }) => {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency * ratio, start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain * level, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope).connect(output(context));
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  });
}

/** 통통 튀는 짧은 음. 파형 + 로우패스로 신나지만 귀가 아프지 않게 */
function pluck(
  context: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  gain: number,
  type: OscillatorType = "triangle",
  cutoff = 4800,
) {
  const oscillator = context.createOscillator();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), start + 0.006);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(filter).connect(envelope).connect(output(context));
  oscillator.start(start);
  oscillator.stop(start + duration + 0.04);
}

export const ALERT_STYLES: { id: AlertStyle; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "dingdong", label: "Ding-dong" },
  { id: "fanfare", label: "Fanfare" },
  { id: "coin", label: "Coin" },
  { id: "marimba", label: "Marimba" },
  { id: "sparkle", label: "Sparkle" },
];

/** 알림음을 예약하고, 소리가 끝나기까지 걸리는 시간(초)을 돌려줌 */
function scheduleAlert(
  context: AudioContext,
  style: AlertStyle,
  theme: DisplayTheme,
  volume: number,
): number {
  createAlertBus(context, useOrderStore.getState().alertLevel);
  const t = context.currentTime;
  switch (style) {
    case "dingdong": {
      // 딩-동-댕: 3음 상승
      bell(context, 783.99, t, 0.5, volume * 0.14);
      bell(context, 1046.5, t + 0.22, 0.5, volume * 0.15);
      bell(context, 1318.51, t + 0.44, 1.0, volume * 0.17);
      return 1.3;
    }
    case "fanfare": {
      // 빠른 상승 아르페지오 + 마지막 화음
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) =>
        pluck(context, freq, t + i * 0.09, 0.2, volume * 0.2, "triangle"),
      );
      [1046.5, 1318.51, 1567.98].forEach((freq) =>
        pluck(context, freq, t + 0.38, 0.75, volume * 0.14, "triangle"),
      );
      return 1.1;
    }
    case "coin": {
      // 게임 코인 소리 (퐁-핑)
      pluck(context, 987.77, t, 0.09, volume * 0.1, "square", 3600);
      pluck(context, 1318.51, t + 0.09, 0.5, volume * 0.1, "square", 3600);
      return 0.65;
    }
    case "marimba": {
      // 통통 튀는 5음 상승
      [1046.5, 1174.66, 1318.51, 1567.98, 1760].forEach((freq, i) =>
        pluck(context, freq, t + i * 0.085, 0.32, volume * 0.26, "sine", 6000),
      );
      bell(context, 2093, t + 0.45, 0.6, volume * 0.1);
      return 1.0;
    }
    case "sparkle": {
      // 반짝이는 빠른 상승 (띠리리링~)
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093].forEach((freq, i) =>
        pluck(context, freq, t + i * 0.055, 0.3, volume * 0.14, "sine", 7000),
      );
      bell(context, 2093, t + 0.36, 0.9, volume * 0.13);
      return 1.3;
    }
    default: {
      if (theme === "christmas") {
        bell(context, 783.99, t, 0.45, volume * 0.11);
        bell(context, 987.77, t + 0.16, 0.5, volume * 0.12);
        bell(context, 1174.66, t + 0.32, 0.75, volume * 0.13);
        return 1.1;
      }
      bell(context, 1046.5, t, 0.5, volume * 0.14);
      bell(context, 783.99, t + 0.24, 0.8, volume * 0.15);
      return 1.1;
    }
  }
}

/** 설정 화면 미리듣기: 알림음 하나만 재생 (음소거 상태에서는 재생하지 않음) */
export function previewAlert(style: AlertStyle) {
  const { muted, volume, theme } = useOrderStore.getState();
  if (muted) return;
  const context = createContext();
  if (!context) return;
  const seconds = scheduleAlert(context, style, theme, volume);
  window.setTimeout(() => void context.close(), (seconds + 0.3) * 1000);
}

export function playCeramicImpact(intensity = 0.5) {
  const { muted, volume } = useOrderStore.getState();
  if (muted) return;
  const context = createContext();
  if (!context) return;
  const now = context.currentTime;
  tone(context, 680, now, 0.09, volume * 0.04 * intensity);
  tone(context, 1140, now + 0.018, 0.13, volume * 0.025 * intensity);
  window.setTimeout(() => void context.close(), 350);
}

/** 이 기기에 설치된 한국어 TTS 음성 목록 (고품질로 보이는 음성이 앞쪽) */
export function getKoreanVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  const score = (voice: SpeechSynthesisVoice) =>
    /google/i.test(voice.name) ? 0 : /natural|neural|online/i.test(voice.name) ? 1 : 2;
  return window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.replace("_", "-").toLowerCase().indexOf("ko") === 0)
    .sort((a, b) => score(a) - score(b));
}

/** 설정에서 고른 음성을 우선 사용하고, 없으면(다른 기기 등) 자동으로 가장 좋은 한국어 음성 */
function pickVoice(voiceURI: string): SpeechSynthesisVoice | undefined {
  const voices = getKoreanVoices();
  return voices.find((voice) => voice.voiceURI === voiceURI) ?? voices[0];
}

/** 브라우저 TTS로 문장을 읽음 (미지원 기기에서는 조용히 건너뜀) */
export function speak(text: string) {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
  const { volume, voiceURI, speechRate } = useOrderStore.getState();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ko-KR";
  utterance.rate = speechRate;
  utterance.volume = Math.max(0, Math.min(1, volume));
  const voice = pickVoice(voiceURI);
  if (voice) utterance.voice = voice;
  synth.cancel();
  synth.speak(utterance);
}

/** "28번 고객님, 음료가 준비되었습니다." 한국어 음성 안내 */
function speakOrder(number: string) {
  const spoken = String(parseInt(number, 10) || number);
  speak(`${spoken}번 고객님, 음료가 준비되었습니다.`);
}

// 일부 브라우저는 음성 목록을 늦게 불러오므로 미리 요청해 둠
if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
}

export function AudioController() {
  const announcement = useOrderStore((state) => state.announcement);
  const muted = useOrderStore((state) => state.muted);
  const volume = useOrderStore((state) => state.volume);
  const theme = useOrderStore((state) => state.theme);
  const lastNonce = useRef(0);

  useEffect(() => {
    if (!announcement || announcement.nonce === lastNonce.current) return;
    lastNonce.current = announcement.nonce;
    if (muted) return;

    const context = createContext();
    let seconds = 0;
    if (context) {
      seconds = scheduleAlert(context, useOrderStore.getState().alertStyle, theme, volume);
      window.setTimeout(() => void context.close(), (seconds + 0.4) * 1000);
    }

    // 알림음 여운이 남아 있을 때쯤 음성 안내 시작
    const number = announcement.order.number;
    window.setTimeout(() => speakOrder(number), seconds * 550);
  }, [announcement, muted, theme, volume]);

  return null;
}
