// ============================================================
// HTML → structured blocks parser for native rendering
// Supports: headings, paragraphs with inline links, lists,
// images, blockquotes, bold, italic
// ============================================================

export type BlockType = 'heading' | 'paragraph' | 'list' | 'image' | 'quote';

export interface InlineSegment {
  text: string;
  href?: string;
  bold?: boolean;
  italic?: boolean;
}

export interface ContentBlock {
  type: BlockType;
  segments?: InlineSegment[];
  level?: number;
  items?: InlineSegment[][];
  src?: string;
  ordered?: boolean;
}

const ENTITY_MAP: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&rsquo;': '\u2019',
  '&lsquo;': '\u2018',
  '&rdquo;': '\u201D',
  '&ldquo;': '\u201C',
  '&mdash;': '\u2014',
  '&ndash;': '\u2013',
  '&hellip;': '\u2026',
  '&eacute;': 'é',
  '&egrave;': 'è',
  '&agrave;': 'à',
  '&ccedil;': 'ç',
  '&ocirc;': 'ô',
  '&euml;': 'ë',
  '&uuml;': 'ü',
};

function decodeEntities(text: string): string {
  let result = text;
  for (const [entity, char] of Object.entries(ENTITY_MAP)) {
    result = result.split(entity).join(char);
  }
  result = result.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)));
  result = result.replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)));
  return result;
}

/** Parse inline HTML into segments preserving links, bold, italic */
export function parseInline(html: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  // Match <a>, <strong>/<b>, <em>/<i>, and plain text between them
  const inlineRegex = /<a\s[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>|<(strong|b|em|i)>([\s\S]*?)<\/\3>|([^<]+)|<[^>]+>/gi;
  let match: RegExpExecArray | null;

  while ((match = inlineRegex.exec(html)) !== null) {
    if (match[1] !== undefined && match[2] !== undefined) {
      // <a href="...">text</a>
      const text = decodeEntities(match[2].replace(/<[^>]+>/g, ''));
      if (text.trim()) segments.push({ text: text.trim(), href: match[1] });
    } else if (match[3] !== undefined && match[4] !== undefined) {
      // <strong>/<b>/<em>/<i>
      const tag = match[3].toLowerCase();
      const text = decodeEntities(match[4].replace(/<[^>]+>/g, ''));
      if (text.trim()) {
        segments.push({
          text: text.trim(),
          bold: tag === 'strong' || tag === 'b',
          italic: tag === 'em' || tag === 'i',
        });
      }
    } else if (match[5] !== undefined) {
      // Plain text — keep as-is (including whitespace)
      const text = decodeEntities(match[5]);
      if (text.trim()) segments.push({ text });
    }
  }

  // Ensure a space between consecutive segments where neither ends/starts with one
  for (let i = 1; i < segments.length; i++) {
    const prev = segments[i - 1].text;
    const curr = segments[i].text;
    if (prev.length > 0 && curr.length > 0 && !prev.endsWith(' ') && !curr.startsWith(' ')) {
      segments[i] = { ...segments[i], text: ' ' + curr };
    }
  }

  // Trim leading space on first, trailing on last
  if (segments.length > 0) {
    segments[0] = { ...segments[0], text: segments[0].text.replace(/^\s+/, '') };
    const last = segments.length - 1;
    segments[last] = { ...segments[last], text: segments[last].text.replace(/\s+$/, '') };
  }

  return segments;
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, '')).trim();
}

export function parseHtmlToBlocks(html: string): ContentBlock[] {
  if (!html) return [];

  const blocks: ContentBlock[] = [];
  let content = html.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const blockRegex = /<(h[1-6]|p|blockquote|ul|ol|img|div|figure)[^>]*>([\s\S]*?)<\/\1>|<img[^>]*\/?>/gi;
  let match: RegExpExecArray | null;
  let lastIndex = 0;

  while ((match = blockRegex.exec(content)) !== null) {
    const between = content.slice(lastIndex, match.index).trim();
    if (between && stripTags(between).length > 0) {
      blocks.push({ type: 'paragraph', segments: parseInline(between) });
    }
    lastIndex = match.index + match[0].length;

    const fullMatch = match[0];
    const tag = (match[1] ?? '').toLowerCase();

    // Self-closing img
    if (fullMatch.startsWith('<img')) {
      const srcMatch = fullMatch.match(/src=["']([^"']+)["']/i);
      if (srcMatch?.[1]) {
        blocks.push({ type: 'image', src: srcMatch[1] });
      }
      continue;
    }

    const inner = match[2] ?? '';

    if (tag.startsWith('h')) {
      const level = parseInt(tag[1], 10);
      const segments = parseInline(inner);
      if (segments.length > 0) blocks.push({ type: 'heading', segments, level: Math.min(level, 3) });
    } else if (tag === 'blockquote') {
      const segments = parseInline(inner);
      if (segments.length > 0) blocks.push({ type: 'quote', segments });
    } else if (tag === 'ul' || tag === 'ol') {
      const items: InlineSegment[][] = [];
      const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let liMatch;
      while ((liMatch = liRegex.exec(inner)) !== null) {
        const segs = parseInline(liMatch[1]);
        if (segs.length > 0) items.push(segs);
      }
      if (items.length > 0) {
        blocks.push({ type: 'list', items, ordered: tag === 'ol' });
      }
    } else if (tag === 'p' || tag === 'div') {
      // Check for embedded img
      const imgMatch = inner.match(/<img[^>]*src=["']([^"']+)["'][^>]*\/?>/i);
      if (imgMatch?.[1]) {
        blocks.push({ type: 'image', src: imgMatch[1] });
      }
      const segments = parseInline(inner);
      if (segments.length > 0) blocks.push({ type: 'paragraph', segments });
    } else if (tag === 'figure') {
      const imgMatch = inner.match(/<img[^>]*src=["']([^"']+)["'][^>]*\/?>/i);
      if (imgMatch?.[1]) {
        blocks.push({ type: 'image', src: imgMatch[1] });
      }
    }
  }

  const remaining = content.slice(lastIndex).trim();
  if (remaining && stripTags(remaining).length > 0) {
    blocks.push({ type: 'paragraph', segments: parseInline(remaining) });
  }

  return blocks;
}
