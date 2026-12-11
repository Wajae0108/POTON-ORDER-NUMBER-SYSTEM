import { AudioController } from "./components/AudioController";
import { CallPopup } from "./components/CallPopup";
import { ConfirmationOverlay } from "./components/ConfirmationOverlay";
import { KeyboardController } from "./components/KeyboardController";
import { RecentCalls } from "./components/RecentCalls";
import { SettingsOverlay } from "./components/SettingsOverlay";
import { StaffStatus } from "./components/StaffStatus";
import { VideoLoop } from "./components/VideoLoop";
import { useOrderStore } from "./store";

export default function App() {
  const calling = useOrderStore((state) => state.current !== null);

  return (
    <main className={`stage ${calling ? "is-calling" : ""}`}>
      <KeyboardController />
      <AudioController />

      <VideoLoop />
      <div className="stage-shade" />
      <div className="stage-dim" />

      <img className="brand" src="/brand/logo-white.png" alt="Poton Coffee" />

      <RecentCalls />
      <StaffStatus />
      <CallPopup />
      <ConfirmationOverlay />
      <SettingsOverlay />
    </main>
  );
}
