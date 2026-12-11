import { useEffect, useRef } from "react";
import { useOrderStore } from "../store";

type AudioWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };

/** 벨 소리 후 음성 안내까지의 간격 */
const SPEAK_DELAY_MS = 450;

function createContext() {
  const AudioCtor = window.AudioContext || (window as AudioWindow).webkitAudioContext;
  return AudioCtor ? new AudioCtor() : null;
}

/** 종소리처럼 들리도록 배음을 섞은 한 음 */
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
    envelope.gain.exponentialRampToValueAtTime(Math.max(gain * level, 0.0002), start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  });
}

/** 띠-롱 (도 → 솔) */
function playChime(volume: number) {
  const context = createContext();
  if (!context) return false;
  const now = context.currentTime;
  bell(context, 1046.5, now, 0.46, volume * 0.065);
  bell(context, 783.99, now + 0.24, 0.62, volume * 0.07);
  window.setTimeout(() => void context.close(), 1_100);
  return true;
}

/** "28번 고객님, 음료가 준비되었습니다." 한국어 음성 안내 (브라우저 TTS, 미지원 기기에서는 건너뜀) */
function speakOrder(number: string, volume: number) {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
  const spoken = String(parseInt(number, 10) || number);
  const utterance = new SpeechSynthesisUtterance(`${spoken}번 고객님, 음료가 준비되었습니다.`);
  utterance.lang = "ko-KR";
  utterance.rate = 1.05;
  utterance.volume = Math.max(0, Math.min(1, volume));
  const korean = synth
    .getVoices()
    .filter((voice) => voice.lang.replace("_", "-").indexOf("ko") === 0);
  if (korean.length) utterance.voice = korean[0];
  synth.cancel();
  synth.speak(utterance);
}

// 일부 브라우저는 음성 목록을 늦게 불러오므로 미리 요청해 둠
if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
}

/** 팝업이 새로 뜰 때마다 벨 + 음성 안내 */
export function AudioController() {
  const current = useOrderStore((state) => state.current);
  const lastNonce = useRef(0);

  useEffect(() => {
    if (!current || current.nonce === lastNonce.current) return;
    lastNonce.current = current.nonce;
    const { muted, volume } = useOrderStore.getState();
    if (muted) return;

    const chimed = playChime(volume);
    const number = current.order.number;
    window.setTimeout(() => speakOrder(number, volume), chimed ? SPEAK_DELAY_MS : 0);
  }, [current]);

  return null;
}
