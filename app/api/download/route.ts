import JSZip from "jszip";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { urls } = (await req.json()) as { urls: string[] };
    if (!Array.isArray(urls) || urls.length === 0) {
      return new Response("No URLs provided", { status: 400 });
    }

    const zip = new JSZip();

    const downloads = await Promise.all(
      urls.map(async (u, idx) => {
        const res = await fetch(u, { cache: "no-store" });
        if (!res.ok) throw new Error(`Failed to fetch: ${u}`);
        const arrayBuffer = await res.arrayBuffer();
        const contentType = res.headers.get("content-type") || "image/jpeg";
        const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : contentType.includes("gif") ? "gif" : "jpg";
        const name = `image_${String(idx + 1).padStart(3, "0")}.${ext}`;
        zip.file(name, arrayBuffer);
      })
    );

    void downloads; // await ensures completion above

    const zipBlob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });

    return new Response(zipBlob, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename=pinterest-images.zip`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e: any) {
    return new Response(e?.message || "Failed to build zip", { status: 500 });
  }
}
