"use client";

import { useEffect, useMemo, useState } from "react";

type PinItem = {
  id: string;
  title?: string | null;
  description?: string | null;
  link?: string | null;
  imageUrl: string;
  saveCount: number;
};

const LS_TOKEN_KEY = "pinterest_access_token";
const DEFAULT_PAGE_SIZE = 250;

export default function HomePage() {
  const [accessToken, setAccessToken] = useState("");
  const [boardId, setBoardId] = useState("");
  const [loading, setLoading] = useState(false);
  const [pins, setPins] = useState<PinItem[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [topN, setTopN] = useState<number>(50);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem(LS_TOKEN_KEY);
    if (savedToken) setAccessToken(savedToken);
  }, []);

  useEffect(() => {
    localStorage.setItem(LS_TOKEN_KEY, accessToken || "");
  }, [accessToken]);

  const sortedPins = useMemo(() => {
    return [...pins].sort((a, b) => (b.saveCount || 0) - (a.saveCount || 0));
  }, [pins]);

  const visiblePins = useMemo(() => {
    return sortedPins.slice(0, topN);
  }, [sortedPins, topN]);

  async function fetchPins() {
    setError(null);
    if (!accessToken.trim()) {
      setError("Access token is required.");
      return;
    }
    if (!boardId.trim()) {
      setError("Board ID is required.");
      return;
    }
    setLoading(true);
    setPins([]);
    setSelected({});
    try {
      const res = await fetch("/api/pins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken, boardId, pageSize: DEFAULT_PAGE_SIZE }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Request failed with ${res.status}`);
      }
      const data = (await res.json()) as { pins: PinItem[] };
      setPins(data.pins || []);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch pins");
    } finally {
      setLoading(false);
    }
  }

  function toggleSelectAll(on: boolean) {
    const next: Record<string, boolean> = {};
    for (const pin of visiblePins) next[pin.id] = on;
    setSelected(next);
  }

  function toggleOne(id: string) {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function downloadSelected() {
    const urls = visiblePins.filter((p) => selected[p.id]).map((p) => p.imageUrl);
    if (urls.length === 0) {
      setError("Select at least one image to download.");
      return;
    }
    setError(null);
    try {
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Download failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pinterest-images.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setError(e?.message || "Failed to download");
    }
  }

  return (
    <>
      <section>
        <div className="controls">
          <div>
            <label>Access Token</label>
            <input
              placeholder="Paste your Pinterest access token"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              type="password"
              autoComplete="off"
            />
            <div className="helper">Stored locally in your browser.</div>
          </div>
          <div>
            <label>Board ID</label>
            <input
              placeholder="e.g., 123456789012345678"
              value={boardId}
              onChange={(e) => setBoardId(e.target.value)}
            />
            <div className="helper">Use your own board ID.</div>
          </div>
          <div>
            <label>Top N</label>
            <select value={topN} onChange={(e) => setTopN(parseInt(e.target.value))}>
              {[10, 25, 50, 100, 150, 200, 250].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <div className="helper">Limits the number of items shown.</div>
          </div>
          <div style={{ alignSelf: "end" }}>
            <button className="primary" onClick={fetchPins} disabled={loading}>
              {loading ? "Loading..." : "Fetch Pins"}
            </button>
          </div>
        </div>
        {error && <div className="helper" style={{ color: '#f87171', marginTop: 8 }}>{error}</div>}
      </section>

      <section>
        <div className="toolbar">
          <button onClick={() => toggleSelectAll(true)}>Select all shown</button>
          <button onClick={() => toggleSelectAll(false)}>Clear selection</button>
          <button className="primary" onClick={downloadSelected}>
            Download selected as ZIP
          </button>
          <div className="helper">Sorted by saves descending.</div>
        </div>
        {visiblePins.length === 0 ? (
          <div className="empty">No pins loaded yet.</div>
        ) : (
          <div className="grid" style={{ marginTop: 12 }}>
            {visiblePins.map((pin) => (
              <div className="card" key={pin.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pin.imageUrl} alt={pin.title || pin.description || pin.id} />
                <div className="meta">
                  <span className="badge">Saves: {pin.saveCount ?? 0}</span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={!!selected[pin.id]}
                      onChange={() => toggleOne(pin.id)}
                    />
                    Select
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
