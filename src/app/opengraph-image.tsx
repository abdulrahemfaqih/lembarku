import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = "Lembar - Penyimpan Jawaban Latihan Soal SKD";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#F4F7FD",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "64px",
          border: "16px solid #0B1F4D",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "32px",
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
            width="120"
            height="120"
          >
            <rect width="512" height="512" rx="112" fill="#1D4ED8" />
            <rect x="124" y="92" width="264" height="328" rx="28" fill="#FFFFFF" />
            <g fill="none" stroke="#1D4ED8" strokeWidth="14">
              <circle cx="180" cy="172" r="25" />
              <circle cx="180" cy="340" r="25" />
            </g>
            <rect x="222" y="234" width="132" height="44" rx="8" fill="#FFD84D" />
            <circle cx="180" cy="256" r="32" fill="#1D4ED8" />
            <g stroke="#1D4ED8" strokeWidth="22" strokeLinecap="round">
              <path d="M238 172h98M238 256h98M238 340h62" />
            </g>
          </svg>
        </div>
        <div
          style={{
            fontSize: 72,
            fontWeight: 800,
            color: "#0B1F4D",
            letterSpacing: "-0.02em",
            marginBottom: "16px",
          }}
        >
          {SITE_NAME}
        </div>
        <div
          style={{
            fontSize: 28,
            color: "#526079",
            textAlign: "center",
            maxWidth: "780px",
            lineHeight: 1.4,
          }}
        >
          Simpan jawaban latihan soal SKD dari buku secara rapi, jelas, dan otomatis.
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
