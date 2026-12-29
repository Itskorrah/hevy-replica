export interface TextPart { text: string; url?: string }

// Full addresses, and the ones people type without "https". Punctuation at the end belongs to the sentence.
const LINK = /(?:https?:\/\/|www\.)[^\s<>"]+/gi;

/** A name, a dot and an ending: "https://" alone leads nowhere. */
const HOST = /^(?:https?:\/\/)?[^\s/?#]+\.[^\s/?#]{2,}/i;

/** Splits a note into plain text and addresses that can be opened. */
export function linkParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let at = 0;
  for (const match of text.matchAll(LINK)) {
    let link = match[0].replace(/[.,;:!?'"]+$/, '');
    // A bracket that was opened before the address closes after it.
    if (link.endsWith(')') && !link.includes('(')) link = link.slice(0, -1).replace(/[.,;:!?]+$/, '');
    if (!HOST.test(link)) continue;
    if (match.index > at) parts.push({ text: text.slice(at, match.index) });
    parts.push({ text: link, url: /^www/i.test(link) ? `https://${link}` : link });
    at = match.index + link.length;
  }
  if (at < text.length || !parts.length) parts.push({ text: text.slice(at) });
  return parts;
}
