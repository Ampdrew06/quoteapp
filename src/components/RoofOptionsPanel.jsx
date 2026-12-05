import React from "react";

export default function RoofOptionsPanel({ title, children }) {
  return (
    <details style={{ marginTop: 14, border: "1px solid #d1d5db", borderRadius: 8 }}>
      <summary style={{ padding: "9px 12px", fontWeight: 600, color: "#334155", cursor: "pointer" }}>
        {title}
      </summary>
      <div style={{ padding: "0 10px 10px" }}>{children}</div>
    </details>
  );
}
