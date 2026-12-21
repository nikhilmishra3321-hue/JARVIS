import { ImageResponse } from "next/og";

export const runtime = "nodejs";

/**
 * Generates the arc-reactor app icon on demand (192px and 512px),
 * so the repository needs no binary PNG assets.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ size: string }> },
) {
  const { size } = await ctx.params;
  const px = size === "512" ? 512 : 192;
  const ring = px * 0.34;
  const core = px * 0.16;

  return new ImageResponse(
    (
      <div
        style={{
          width: px,
          height: px,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#05070d",
        }}
      >
        <div
          style={{
            width: ring * 2,
            height: ring * 2,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(52,210,255,0.35) 0%, rgba(52,210,255,0.05) 70%)",
            border: `${Math.max(2, px * 0.02)}px solid #34d2ff`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: core * 2,
              height: core * 2,
              borderRadius: "50%",
              background: "#eafcff",
              boxShadow: "0 0 40px rgba(52,210,255,0.9)",
            }}
          />
        </div>
      </div>
    ),
    { width: px, height: px },
  );
}
