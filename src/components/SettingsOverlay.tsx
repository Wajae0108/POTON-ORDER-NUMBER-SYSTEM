import { useEffect, useState } from "react";
import { useOrderStore } from "../store";
import type { DisplayTheme, PerformanceMode } from "../types";
import { ALERT_STYLES, getKoreanVoices, previewAlert, speak } from "./AudioController";

export function SettingsOverlay() {
  const open = useOrderStore((state) => state.settingsOpen);
  const muted = useOrderStore((state) => state.muted);
  const volume = useOrderStore((state) => state.volume);
  const voiceURI = useOrderStore((state) => state.voiceURI);
  const speechRate = useOrderStore((state) => state.speechRate);
  const alertStyle = useOrderStore((state) => state.alertStyle);
  const setAlertStyle = useOrderStore((state) => state.setAlertStyle);
  const alertLevel = useOrderStore((state) => state.alertLevel);
  const setAlertLevel = useOrderStore((state) => state.setAlertLevel);
  const setVoiceURI = useOrderStore((state) => state.setVoiceURI);
  const setSpeechRate = useOrderStore((state) => state.setSpeechRate);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // 브라우저에 따라 음성 목록이 늦게 로드되므로 변경 이벤트를 구독
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const refresh = () => setVoices(getKoreanVoices());
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    return () => synth.removeEventListener("voiceschanged", refresh);
  }, []);

  const mode = useOrderStore((state) => state.performanceMode);
  const theme = useOrderStore((state) => state.theme);
  const setMuted = useOrderStore((state) => state.setMuted);
  const setVolume = useOrderStore((state) => state.setVolume);
  const setMode = useOrderStore((state) => state.setPerformanceMode);
  const setTheme = useOrderStore((state) => state.setTheme);
  const close = useOrderStore((state) => state.toggleSettings);

  if (!open) return null;

  return (
    <aside className="settings-overlay" aria-label="Display settings">
      <div className="settings-head">
        <div>
          <span className="settings-kicker">System controls</span>
          <h2>Installation settings</h2>
        </div>
        <button type="button" onClick={close} aria-label="Close settings">
          Close / F10
        </button>
      </div>
      <label className="setting-row">
        <span>Output volume</span>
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
      <div className="setting-row">
        <span>Alert sound</span>
        <div className="segments">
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
      <label className="setting-row">
        <span>Alert volume</span>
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
      <div className="setting-row">
        <span>Voice</span>
        <select value={voiceURI} onChange={(event) => setVoiceURI(event.target.value)}>
          <option value="">Auto (best Korean voice)</option>
          {voices.map((voice) => (
            <option value={voice.voiceURI} key={voice.voiceURI}>
              {voice.name}
            </option>
          ))}
        </select>
        <button
          className="segmented-button"
          type="button"
          onClick={() => speak("28번 고객님, 음료가 준비되었습니다.")}
        >
          Preview
        </button>
      </div>
      <label className="setting-row">
        <span>Voice speed</span>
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
      <div className="setting-row">
        <span>Sound output</span>
        <button className="segmented-button" type="button" onClick={() => setMuted(!muted)}>
          {muted ? "Muted" : "Active"}
        </button>
      </div>
      <div className="setting-row">
        <span>Display theme</span>
        <div className="segments">
          {(["default", "christmas"] as DisplayTheme[]).map((item) => (
            <button
              type="button"
              className={theme === item ? "is-active" : ""}
              onClick={() => setTheme(item)}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div className="setting-row">
        <span>Render profile</span>
        <div className="segments">
          {(["auto", "quality", "efficient"] as PerformanceMode[]).map((item) => (
            <button
              type="button"
              className={mode === item ? "is-active" : ""}
              onClick={() => setMode(item)}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <p className="settings-note">Global shortcuts: / or C theme · M mute · F10 settings · F11 fullscreen</p>
    </aside>
  );
}
