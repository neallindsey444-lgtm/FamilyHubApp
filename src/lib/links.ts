// Finds web links in what people type. Only http(s) links are ever opened.

const LINK = /(?:https?:\/\/|www\.)[^\s<>"]+/gi;

export interface TextPart {
  text: string;
  /** Set when this part is a link. */
  url?: string;
}

function toUrl(raw: string): string | null {
  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]\S*)?$/i.test(url) ? url : null;
}

/** Full stops and brackets after a link belong to the sentence, not the link. */
function trimEnd(raw: string): string {
  let s = raw.replace(/[.,!?;:'’”]+$/, '');
  while (s.endsWith(')') && s.split(')').length > s.split('(').length) s = s.slice(0, -1).replace(/[.,!?;:'’”]+$/, '');
  return s;
}

export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    const raw = trimEnd(m[0]);
    const url = toUrl(raw);
    if (!url) continue;
    if (m.index > at) parts.push({ text: text.slice(at, m.index) });
    parts.push({ text: raw, url });
    at = m.index + raw.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** The link in a pasted or shared message, or a bare address like "bbcgoodfood.com/recipes". */
export function cleanLink(typed: string): string | null {
  const t = typed.trim();
  const found = splitLinks(t).find((x) => x.url)?.url;
  if (found) return found;
  return /\s|:\/\/|@/.test(t) ? null : toUrl(t);
}

/** "www.bbcgoodfood.com/recipes/…" is shown as "bbcgoodfood.com". */
export function linkSite(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, '').split(/[/?#:]/)[0].toLowerCase();
}
