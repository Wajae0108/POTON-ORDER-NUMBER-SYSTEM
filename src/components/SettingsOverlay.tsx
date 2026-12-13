import { useEffect, useState } from "react";
import { useOrderStore } from "../store";
import { ALERT_STYLES, getKoreanVoices, orderSentence, previewAlert, speak } from "./AudioController";

export function SettingsOverlay() {
  const open = useOrderStore((state) => state.settingsOpen);
  const muted = useOrderStore((state) => state.muted);
  const volume = useOrderStore((state) => state.volume);
  const voiceURI = useOrderStore((state) => state.voiceURI);
  const speechRate = useOrderStore((state) => state.speechRate);
  const alertStyle = useOrderStore((state) => state.alertStyle);
  const alertLevel = useOrderStore((state) => state.alertLevel);
  const setMuted = useOrderStore((state) => state.setMuted);
  const setVolume = useOrderStore((state) => state.setVolume);
  const setVoiceURI = useOrderStore((state) => state.setVoiceURI);
  const setSpeechRate = useOrderStore((state) => state.setSpeechRate);
  const setAlertStyle = useOrderStore((state) => state.setAlertStyle);
  const setAlertLevel = useOrderStore((state) => state.setAlertLevel);
  const close = useOrderStore((state) => state.toggleSettings);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // 브라우저에 따라 음성 목록이 늦게 로드되므로 변경 이벤트를 구독
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const refresh = () => setVoices(getKoreanVoices());
    refresh();
    if (typeof synth.addEventListener !== "function") return;
    synth.addEventListener("voiceschanged", refresh);
    return () => synth.removeEventListener("voiceschanged", refresh);
  }, []);

  if (!open) return null;

  return (
    <aside className="settings" aria-label="설정">
      <div className="settings-head">
        <div>
          <span className="settings-kicker">Settings</span>
          <h2>호출 설정</h2>
        </div>
        <button type="button" onClick={close}>
          닫기 · F10
        </button>
      </div>

      <label className="settings-row">
        <span>전체 볼륨</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(event) => setVolume(Number(event.target.value))}
        />
        <strong>{Math.round(volume * 100)}</strong>
      </label>

      <div className="settings-row is-stacked">
        <span>알림음</span>
        <div className="settings-segments">
          {ALERT_STYLES.map((item) => (
            <button
              type="button"
              className={alertStyle === item.id ? "is-active" : ""}
              onClick={() => {
                setAlertStyle(item.id);
                previewAlert(item.id);
              }}
              key={item.id}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <label className="settings-row">
        <span>알림음 크기</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={alertLevel}
          onChange={(event) => setAlertLevel(Number(event.target.value))}
          onPointerUp={() => previewAlert(alertStyle)}
          onKeyUp={() => previewAlert(alertStyle)}
        />
        <strong>{Math.round(alertLevel * 100)}</strong>
      </label>

      <div className="settings-row">
        <span>음성</span>
        <select value={voiceURI} onChange={(event) => setVoiceURI(event.target.value)}>
          <option value="">자동 (가장 좋은 한국어 음성)</option>
          {voices.map((voice) => (
            <option value={voice.voiceURI} key={voice.voiceURI}>
              {voice.name}
              {voice.localService ? "" : " (온라인 · 살짝 늦음)"}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="settings-toggle"
          onClick={() => speak(orderSentence("028"))}
        >
          듣기
        </button>
      </div>

      <label className="settings-row">
        <span>말 속도</span>
        <input
          type="range"
          min="0.7"
          max="1.5"
          step="0.05"
          value={speechRate}
          onChange={(event) => setSpeechRate(Number(event.target.value))}
        />
        <strong>{speechRate.toFixed(2)}</strong>
      </label>

      <div className="settings-row">
        <span>소리</span>
        <button type="button" className="settings-toggle" onClick={() => setMuted(!muted)}>
          {muted ? "음소거" : "켜짐"}
        </button>
      </div>

      <ul className="settings-keys">
        <li><b>숫자 + Enter</b> 호출</li>
        <li><b>Enter</b> 마지막 번호 다시 호출</li>
        <li><b>+ / Esc</b> 팝업 닫기</li>
        <li><b>-</b> 마지막 호출 취소</li>
        <li><b>.</b> 입력 지우기</li>
        <li><b>*</b> 기록 전체 삭제</li>
        <li><b>M</b> 음소거</li>
        <li><b>F11</b> 전체 화면</li>
      </ul>
    </aside>
  );
}
