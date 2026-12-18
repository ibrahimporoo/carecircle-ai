import { ImageResponse } from "next/og";

export const alt = "CareCircle AI – Familie, Alltag, Unterstützung";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          backgroundColor: "#134e4a",
          color: "#ffffff",
          padding: "80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "28px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "110px",
              height: "110px",
              borderRadius: "55px",
              border: "6px solid #5eead4",
            }}
          >
            <svg width="58" height="58" viewBox="0 0 24 24" fill="#ffffff">
              <path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.6 3.5 7 5.5 5 8 5c1.6 0 3.1.8 4 2.1C12.9 5.8 14.4 5 16 5c2.5 0 4.5 2 4.5 4.6 0 3.6-3.5 6.9-8.5 10.9Z" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: "72px", fontWeight: 700, lineHeight: 1.05 }}>CareCircle AI</div>
            <div style={{ fontSize: "30px", color: "#99f6e4", marginTop: "8px" }}>
              Familie · Alltag · Unterstützung
            </div>
          </div>
        </div>
        <div style={{ fontSize: "36px", lineHeight: 1.35, marginTop: "56px", maxWidth: "960px" }}>
          Tagesplan, Erinnerungen und ein KI-Assistent in einfacher Sprache – für Seniorinnen,
          Angehörige und Partner.
        </div>
        <div style={{ fontSize: "28px", color: "#ccfbf1", marginTop: "36px" }}>
          Deutsch · English · Arabic
        </div>
      </div>
    ),
    size,
  );
}
