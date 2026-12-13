import { useEffect, useRef } from "react";
import { useOrderStore } from "../store";
import type { AlertStyle } from "../types";

type AudioWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };

/**
 * 오디오 엔진은 하나만 만들어 계속 재사용 (호출마다 새로 만들면 구형 기기에서 켜지는 데 시간이 걸려 소리가 밀림)
 * 첫 터치/키 입력 때 미리 깨워 둠
 */
let sharedContext: AudioContext | null = null;

function getContext() {
  if (!sharedContext) {
    const AudioCtor = window.AudioContext || (window as AudioWindow).webkitAudioContext;
    if (!AudioCtor) return null;
    sharedContext = new AudioCtor();
  }
  return sharedContext;
}

/** 알림음 전용 출력 버스: 알림음 볼륨 → 컴프레서 → 스피커 (크게 올려도 찢어지지 않게) */
let alertBus: { context: AudioContext; master: GainNode } | null = null;

function createAlertBus(context: AudioContext, level: number) {
  const gain = Math.max(0, level) * 4; // 슬라이더 100% = 4배
  if (alertBus && alertBus.context === context) {
    alertBus.master.gain.value = gain;
    return;
  }
  const master = context.createGain();
  master.gain.value = gain;
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 12;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.2;
  master.connect(compressor);
  compressor.connect(context.destination);
  alertBus = { context, master };
}

const output = (context: AudioContext): AudioNode =>
  alertBus && alertBus.context === context ? alertBus.master : context.destination;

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
    envelope.gain.exponentialRampToValueAtTime(Math.max(gain * level, 0.0002), start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(output(context));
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
  oscillator.connect(filter);
  filter.connect(envelope);
  envelope.connect(output(context));
  oscillator.start(start);
  oscillator.stop(start + duration + 0.04);
}

export const ALERT_STYLES: { id: AlertStyle; label: string }[] = [
  { id: "classic", label: "띠-롱" },
  { id: "dingdong", label: "딩동댕" },
  { id: "fanfare", label: "팡파레" },
  { id: "coin", label: "코인" },
  { id: "marimba", label: "마림바" },
  { id: "sparkle", label: "반짝" },
];

/** 알림음을 예약하고, 소리가 끝나기까지 걸리는 시간(초)을 돌려줌 */
function scheduleAlert(context: AudioContext, style: AlertStyle, volume: number): number {
  createAlertBus(context, useOrderStore.getState().alertLevel);
  const t = context.currentTime + 0.02;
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
      // 띠-롱 (도 → 솔)
      bell(context, 1046.5, t, 0.5, volume * 0.14);
      bell(context, 783.99, t + 0.24, 0.8, volume * 0.15);
      return 1.1;
    }
  }
}

/** 알림음 하나를 재생하고 길이(초)를 돌려줌. 재생할 수 없으면 0 */
function playAlert(style: AlertStyle, volume: number): number {
  const context = getContext();
  if (!context) return 0;
  if (context.state === "suspended") void context.resume();
  return scheduleAlert(context, style, volume);
}

/** 설정 화면 미리듣기: 알림음 하나만 재생 (음소거 상태에서는 재생하지 않음) */
export function previewAlert(style: AlertStyle) {
  const { muted, volume } = useOrderStore.getState();
  if (muted) return;
  playAlert(style, volume);
}

/** 이 기기에 설치된 한국어 TTS 음성 목록 (고품질로 보이는 음성이 앞쪽) */
export function getKoreanVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  // 기기 안에 있는 음성(즉시 읽음)을 먼저, 인터넷을 거치는 음성(살짝 늦게 시작)은 뒤로
  const score = (voice: SpeechSynthesisVoice) =>
    (voice.localService ? 0 : 2) + (/google|natural|neural/i.test(voice.name) ? 0 : 1);
  return window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.replace("_", "-").toLowerCase().indexOf("ko") === 0)
    .sort((a, b) => score(a) - score(b));
}

/** 설정에서 고른 음성을 우선 사용하고, 없으면(다른 기기 등) 자동으로 가장 좋은 한국어 음성 */
function pickVoice(voiceURI: string): SpeechSynthesisVoice | undefined {
  const voices = getKoreanVoices();
  return voices.filter((voice) => voice.voiceURI === voiceURI)[0] || voices[0];
}

/**
 * 브라우저 TTS로 문장을 읽음 (미지원 기기에서는 조용히 건너뜀)
 * interrupt=false면 앞 안내가 끝난 뒤 이어서 읽음 (팝업이 짧아 연속 호출 시 음성이 잘리지 않도록)
 */
export function speak(text: string, interrupt = true) {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
  const { volume, voiceURI, speechRate } = useOrderStore.getState();
  const requestedAt = Date.now();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ko-KR";
  utterance.rate = speechRate;
  utterance.volume = Math.max(0, Math.min(1, volume));
  const voice = pickVoice(voiceURI);
  if (voice) utterance.voice = voice;
  // 앞 음성이 없을 때만 지연을 재서 다음 호출 때 그만큼 일찍 요청 (기기마다 TTS 반응 속도가 달라서)
  const measurable = interrupt || (!synth.speaking && !synth.pending);
  utterance.onstart = () => {
    if (!measurable) return;
    const lag = Math.min(1500, Date.now() - requestedAt);
    speechLag = Math.round(speechLag * 0.6 + lag * 0.4);
  };
  if (interrupt) synth.cancel();
  synth.resume(); // 크롬에서 음성이 일시정지 상태로 멈춰 있는 버그 대비
  synth.speak(utterance);
}

/** 이 기기에서 speak() 요청부터 실제로 소리가 나기까지 걸리는 시간 (ms, 실제 측정값으로 계속 보정) */
let speechLag = 300;

/** 무음으로 한 번 읽혀서 TTS 엔진을 미리 깨워 둠 (첫 호출이 늦게 나오는 것 방지) */
function warmUpSpeech() {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined" || synth.speaking) return;
  // 공백만 읽혀서 혹시 볼륨 0을 무시하는 기기에서도 소리가 나지 않게
  const utterance = new SpeechSynthesisUtterance(" ");
  utterance.lang = "ko-KR";
  utterance.volume = 0;
  const voice = pickVoice(useOrderStore.getState().voiceURI);
  if (voice) utterance.voice = voice;
  synth.speak(utterance);
}

/** "28번 고객님, 음료가 준비되었습니다." */
export const orderSentence = (number: string) =>
  `${String(parseInt(number, 10) || number)}번 고객님, 음료가 준비되었습니다.`;

// 일부 브라우저는 음성 목록을 늦게 불러오므로 미리 요청해 둠
if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
}

/** 팝업이 새로 뜰 때마다 알림음 + 음성 안내 */
export function AudioController() {
  const current = useOrderStore((state) => state.current);
  const lastNonce = useRef(0);

  // 첫 터치/키 입력 때 오디오·TTS를 미리 깨워 둠 (브라우저는 사용자 입력 전엔 소리를 막음)
  useEffect(() => {
    const unlock = () => {
      const context = getContext();
      if (context && context.state === "suspended") void context.resume();
      warmUpSpeech();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    if (!current || current.nonce === lastNonce.current) return;
    lastNonce.current = current.nonce;
    const { muted, volume, alertStyle } = useOrderStore.getState();
    if (muted) return;

    const seconds = playAlert(alertStyle, volume);
    // 알림음 여운이 남아 있을 때쯤 음성이 "실제로" 나오도록, 기기의 TTS 지연만큼 미리 요청
    const sentence = orderSentence(current.order.number);
    const wait = Math.max(0, seconds * 550 - speechLag);
    window.setTimeout(() => speak(sentence, false), wait);
  }, [current]);

  return null;
}
