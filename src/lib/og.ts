/**
 * Lightweight Open Graph fetcher for getting a product title + image from any URL.
 * Server-side only.
 */
export type OgPreview = {
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

export async function fetchOg(url: string): Promise<OgPreview> {
  const empty: OgPreview = { title: null, description: null, image: null, siteName: null };
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return empty;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return empty;

  const res = await fetch(parsed.toString(), {
    headers: {
      "user-agent": UA,
      accept: "text/html,application/xhtml+xml",
      "accept-language": "id-ID,id;q=0.9,en;q=0.8",
    },
    redirect: "follow",
    next: { revalidate: 3600 },
  }).catch(() => null);
  if (!res || !res.ok) return empty;
  const ct = res.headers.get("content-type") ?? "";
  if (!ct.includes("text/html")) return empty;
  const html = await res.text();
  // Cap parsing to first 200KB to dodge huge SPAs
  const head = html.slice(0, 200_000);
  return {
    title: pickMeta(head, ["og:title", "twitter:title"]) ?? extractTitle(head),
    description: pickMeta(head, ["og:description", "twitter:description", "description"]),
    image: pickMeta(head, ["og:image", "twitter:image"]),
    siteName: pickMeta(head, ["og:site_name"]),
  };
}

function pickMeta(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const re = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escapeRe(key)}["'][^>]+content=["']([^"']+)["']`,
      "i",
    );
    const m = html.match(re);
    if (m && m[1]) return decodeEntities(m[1]);
    const re2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escapeRe(key)}["']`,
      "i",
    );
    const m2 = html.match(re2);
    if (m2 && m2[1]) return decodeEntities(m2[1]);
  }
  return null;
}

function extractTitle(html: string): string | null {
  const m = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return m && m[1] ? decodeEntities(m[1]).trim() : null;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}
