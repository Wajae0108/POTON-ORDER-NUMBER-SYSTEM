import { Component, type ReactNode } from "react";

type State = { error: Error | null };

/** 렌더링 오류 시 하얀 화면 대신 안내를 띄우고 30초 뒤 자동으로 새로고침합니다. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch() {
    window.setTimeout(() => window.location.reload(), 30_000);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        style={{
          padding: 40,
          font: "20px/1.5 Arial, sans-serif",
          color: "#003C88",
          background: "#f5f7fc",
          height: "100%",
        }}
      >
        <b>Poton number 실행 오류</b>
        <br />
        {String(this.state.error.message || this.state.error)}
        <br />
        <small>30초 후 자동으로 다시 시작합니다.</small>
      </div>
    );
  }
}
