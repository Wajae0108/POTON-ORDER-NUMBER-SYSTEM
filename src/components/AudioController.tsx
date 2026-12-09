import { useEffect, useRef } from "react";
import { useOrderStore } from "../store";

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

function bell(
  context: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  gain: number,
) {
  const partials = [
    { ratio: 1, level: 1 },
    { ratio: 2.01, level: 0.36 },
    { ratio: 3.92, level: 0.12 },
  ];

  partials.forEach(({ ratio, level }) => {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency * ratio, start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain * level, start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  });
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

/** "28번 고객님, 음료가 준비되었습니다." 한국어 음성 안내 (브라우저 TTS, 미지원 기기에서는 조용히 건너뜀) */
function speakOrder(number: string, volume: number) {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
  const spoken = String(parseInt(number, 10) || number);
  const utterance = new SpeechSynthesisUtterance(`${spoken}번 고객님, 음료가 준비되었습니다.`);
  utterance.lang = "ko-KR";
  utterance.rate = 0.95;
  utterance.volume = Math.max(0, Math.min(1, volume));
  const korean = synth.getVoices().filter((voice) => voice.lang.replace("_", "-").indexOf("ko") === 0);
  if (korean.length) utterance.voice = korean[0];
  synth.cancel();
  synth.speak(utterance);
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
    if (context) {
      const now = context.currentTime;
      if (theme === "christmas") {
        bell(context, 783.99, now, 0.38, volume * 0.05);
        bell(context, 987.77, now + 0.16, 0.42, volume * 0.055);
        bell(context, 1174.66, now + 0.32, 0.58, volume * 0.06);
      } else {
        bell(context, 1046.5, now, 0.46, volume * 0.065);
        bell(context, 783.99, now + 0.24, 0.62, volume * 0.07);
      }
      window.setTimeout(() => void context.close(), 1_100);
    }

    // 벨 소리가 끝난 뒤 음성 안내
    const number = announcement.order.number;
    window.setTimeout(() => speakOrder(number, volume), context ? 900 : 0);
  }, [announcement, muted, theme, volume]);

  return null;
}
