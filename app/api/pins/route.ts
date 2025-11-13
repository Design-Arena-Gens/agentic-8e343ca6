import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { accessToken, boardId, pageSize } = (await req.json()) as {
      accessToken: string;
      boardId: string;
      pageSize?: number;
    };

    if (!accessToken || !boardId) {
      return new Response("Missing accessToken or boardId", { status: 400 });
    }

    const size = Math.min(Math.max(pageSize ?? 250, 1), 250);

    const url = new URL(`https://api.pinterest.com/v5/boards/${encodeURIComponent(boardId)}/pins`);
    url.searchParams.set("page_size", String(size));

    const resp = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      // Next proxy fetch; allow outgoing
      cache: "no-store",
    });

    if (!resp.ok) {
      const text = await resp.text();
      return new Response(text || `Pinterest API error (${resp.status})`, { status: 502 });
    }

    const json = await resp.json();
    const items: any[] = Array.isArray(json?.items) ? json.items : Array.isArray(json?.data) ? json.data : [];

    const pins = items
      .map((pin: any) => {
        const id: string = String(pin.id ?? pin.pin_id ?? pin.url ?? Math.random());
        const title: string | undefined = pin.title ?? pin.note ?? pin.description ?? undefined;
        const description: string | undefined = pin.description ?? pin.alt_text ?? undefined;
        const link: string | undefined = pin.link ?? pin.url ?? undefined;

        const saveCount:
          | number
          | undefined =
          typeof pin.save_count === "number"
            ? pin.save_count
            : typeof pin?.counts?.saves === "number"
            ? pin.counts.saves
            : typeof pin?.aggregate_pin_stats?.saves === "number"
            ? pin.aggregate_pin_stats.saves
            : typeof pin?.saves === "number"
            ? pin.saves
            : undefined;

        const imageUrl =
          pin?.media?.images?.orig?.url ??
          pin?.media?.images?.originals?.url ??
          pin?.images?.orig?.url ??
          pin?.images?.original?.url ??
          pin?.image_large_url ??
          pin?.image_url ??
          pin?.media?.image_url ??
          pin?.media?.images?.["736x"]?.url ??
          pin?.media?.images?.["474x"]?.url ??
          pin?.media?.images?.["170x"]?.url ??
          undefined;

        if (!imageUrl) return null;

        return { id, title, description, link, imageUrl, saveCount: Number(saveCount ?? 0) };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => (b.saveCount ?? 0) - (a.saveCount ?? 0));

    return Response.json({ pins });
  } catch (e: any) {
    return new Response(e?.message || "Unexpected error", { status: 500 });
  }
}
