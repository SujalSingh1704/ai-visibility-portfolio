import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";

export const alt = `${profile.name} — ${profile.jobTitle}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#121214",
          color: "#ecebe8",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 30, color: "#8ea8ff", letterSpacing: 2 }}>{profile.jobTitle.toUpperCase()}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700 }}>{profile.name}</div>
          <div style={{ fontSize: 36, color: "#a7a49c", marginTop: 16 }}>{profile.headline}</div>
        </div>
        <div style={{ fontSize: 28, color: "#a7a49c" }}>SEO · GEO · ADO · SCO · Governed multi-agent AI</div>
      </div>
    ),
    size,
  );
}
