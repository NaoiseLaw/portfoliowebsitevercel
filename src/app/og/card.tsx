import { ImageResponse } from "next/og";

// The link-preview card. Callers pass text from the site's own content, never from the request.
export const renderCard = (title: string) =>
  new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#0B0B0F",
          color: "white",
          padding: "64px",
        }}
      >
        <div style={{ fontSize: 56, fontWeight: 700 }}>{title}</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
