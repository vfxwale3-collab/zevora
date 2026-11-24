
import React, { Component } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

function DiagnosticScreen({ error }) {
  const details =
    error?.stack || error?.message || String(error);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#100b1c",
      color: "white",
      padding: "28px 18px",
      fontFamily: "system-ui",
      boxSizing: "border-box"
    }}>
      <h1 style={{ color: "#b99aff" }}>
        ZEVORA couldn't load
      </h1>

      <p>
        An error stopped the application from loading.
      </p>

      <h3>Error details:</h3>

      <pre style={{
        background: "#211832",
        padding: "16px",
        borderRadius: "12px",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
        fontSize: "13px"
      }}>
        {details}
      </pre>
    </div>
  );
}

class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("ZEVORA React Error:", error, info);
  }

  render() {
    if (this.state.error) {
      return <DiagnosticScreen error={this.state.error} />;
    }

    return this.props.children;
  }
}

const root = createRoot(
  document.getElementById("root")
);

function showDiagnostic(error) {
  console.error("ZEVORA Loading Error:", error);
  root.render(<DiagnosticScreen error={error} />);
}

window.addEventListener("error", (event) => {
  showDiagnostic(event.error || event.message);
});

window.addEventListener("unhandledrejection", (event) => {
  showDiagnostic(event.reason);
});

import("./App.jsx")
  .then(({ default: App }) => {
    root.render(
      <React.StrictMode>
        <AppErrorBoundary>
          <App />
        </AppErrorBoundary>
      </React.StrictMode>
    );
  })
  .catch(showDiagnostic);
