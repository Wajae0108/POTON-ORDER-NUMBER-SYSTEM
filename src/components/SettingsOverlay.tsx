import { useOrderStore } from "../store";
import type { DisplayTheme, PerformanceMode } from "../types";

export function SettingsOverlay() {
  const open = useOrderStore((state) => state.settingsOpen);
  const muted = useOrderStore((state) => state.muted);
  const volume = useOrderStore((state) => state.volume);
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
