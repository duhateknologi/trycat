import { ImageResponse } from "next/og";

export const alt = "Try CAT — Try out SKD CPNS 2026";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, color: "#fff", background: "linear-gradient(155deg,#22587a 0%,#193f58 70%,#12324a 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 44, fontWeight: 700 }}>
          Try CAT<div style={{ width: 14, height: 14, borderRadius: 9999, background: "#d9bf8c", marginLeft: 10 }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 28, letterSpacing: 4, color: "#d9bf8c" }}>LATIHAN SKD CPNS 2026</div>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.1, marginTop: 18 }}>Tahu subtes mana yang masih kurang.</div>
        </div>
        <div style={{ fontSize: 30, color: "rgba(255,255,255,0.85)" }}>110 soal · 100 menit · skor TWK, TIU, TKP · try-cat.web.id</div>
      </div>
    ),
    size,
  );
}
