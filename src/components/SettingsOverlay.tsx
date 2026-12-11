import { useOrderStore } from "../store";

export function SettingsOverlay() {
  const open = useOrderStore((state) => state.settingsOpen);
  const muted = useOrderStore((state) => state.muted);
  const volume = useOrderStore((state) => state.volume);
  const setMuted = useOrderStore((state) => state.setMuted);
  const setVolume = useOrderStore((state) => state.setVolume);
  const close = useOrderStore((state) => state.toggleSettings);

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
        <span>볼륨</span>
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
