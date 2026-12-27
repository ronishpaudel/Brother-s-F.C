/**
 * Lightweight, XSS-safe Markdown + MDX renderer for Brothers FC editorial pages.
 *
 * Supported Markdown:
 *   # / ## / ### / #### headings, paragraphs, **bold**, *italic*, ~~strike~~,
 *   `inline code`, [links](url), ![alt](url), > blockquotes, unordered/ordered lists,
 *   --- dividers, fenced code blocks.
 *
 * Supported MDX components:
 *   <Callout title="..." tone="crimson|dark">...</Callout>
 *   <Quote author="..." role="...">...</Quote>
 *   <ImageCard src="..." alt="..." caption="..." />
 *   <Badge>...</Badge>
 *   <Divider />
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (
    url.startsWith('/') ||
    url.startsWith('#') ||
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('mailto:') ||
    url.startsWith('tel:') ||
    url.startsWith('data:image/')
  ) {
    return url;
  }
  return '';
}

function parseAttrs(attrString) {
  const attrs = {};
  const re = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(attrString || '')) !== null) {
    attrs[m[1]] = m[2] ?? m[3] ?? '';
  }
  return attrs;
}

function renderInline(rawText) {
  const badges = [];
  let text = String(rawText || '').replace(
    /<Badge(?:\s+[^>]*)?>([\s\S]*?)<\/Badge>/gi,
    (_m, inner) => {
      const idx = badges.length;
      badges.push(`<span class="mdx-badge">${escapeHtml(inner.trim())}</span>`);
      return `@@MDX_BADGE_${idx}@@`;
    }
  );

  // Extract inline code before escaping/formatting
  const codes = [];
  text = text.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codes.length;
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `@@MDX_CODE_${idx}@@`;
  });

  // Escape HTML entities
  text = escapeHtml(text);

  // Inline images ![alt](url)
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, src) => {
    const safeSrc = sanitizeUrl(src);
    if (!safeSrc) return '';
    return `<span class="mdx-inline-img media-skeleton"><img src="${escapeHtml(safeSrc)}" alt="${alt}" loading="lazy" decoding="async" /></span>`;
  });

  // Links [label](url) -> highlighted crimson link pill/anchor
  const linkPlaceholders = [];
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) => {
    const safeHref = sanitizeUrl(href);
    if (!safeHref) return label;
    const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
    const rel = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    const idx = linkPlaceholders.length;
    linkPlaceholders.push(
      `<a class="mdx-link" href="${escapeHtml(safeHref)}"${rel}>${label}${isExternal ? '<span class="mdx-link__ext" aria-hidden="true">↗</span>' : ''}</a>`
    );
    return `@@MDX_LINK_${idx}@@`;
  });

  // Auto-detect bare URLs (https://..., http://..., www....) and highlight as clickable links
  text = text.replace(/(^|[\s(])((?:https?:\/\/|www\.)[^\s<)"']+)/g, (_m, lead, rawUrl) => {
    const cleanUrl = rawUrl.replace(/[.,;:!?]+$/, '');
    const trailing = rawUrl.slice(cleanUrl.length);
    const fullHref = cleanUrl.startsWith('www.') ? `https://${cleanUrl}` : cleanUrl;
    const safeHref = sanitizeUrl(fullHref);
    if (!safeHref) return `${lead}${rawUrl}`;
    const display = cleanUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    const idx = linkPlaceholders.length;
    linkPlaceholders.push(
      `<a class="mdx-link" href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(display)}<span class="mdx-link__ext" aria-hidden="true">↗</span></a>`
    );
    return `${lead}@@MDX_LINK_${idx}@@${trailing}`;
  });

  // Bold, italic, strikethrough
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  text = text.replace(/_([^_]+)_/g, '<em>$1</em>');
  text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // Restore links, inline code & badges
  text = text.replace(/@@MDX_LINK_(\d+)@@/g, (_m, i) => linkPlaceholders[Number(i)] || '');
  text = text.replace(/@@MDX_CODE_(\d+)@@/g, (_m, i) => codes[Number(i)] || '');
  text = text.replace(/@@MDX_BADGE_(\d+)@@/g, (_m, i) => badges[Number(i)] || '');

  return text;
}

function renderMarkdownBlocks(md) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      html.push(`<pre class="mdx-codeblock"><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      html.push('<hr class="mdx-hr" />');
      i += 1;
      continue;
    }

    // Standalone image line ![alt](src)
    const imgOnly = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgOnly) {
      const safeSrc = sanitizeUrl(imgOnly[2]);
      const alt = escapeHtml(imgOnly[1]);
      if (safeSrc) {
        html.push(
          `<figure class="mdx-figure"><div class="mdx-figure__media media-skeleton"><img src="${escapeHtml(safeSrc)}" alt="${alt}" loading="lazy" decoding="async" /></div>${
            alt ? `<figcaption class="mdx-figure__caption">${alt}</figcaption>` : ''
          }</figure>`
        );
      }
      i += 1;
      continue;
    }

    // Headings # to ####
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(4, Math.max(2, headingMatch[1].length + 1));
      html.push(`<h${level} class="mdx-h${headingMatch[1].length}">${renderInline(headingMatch[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      html.push(`<blockquote class="mdx-blockquote">${quoteLines.map((l) => `<p>${renderInline(l)}</p>`).join('')}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      html.push(`<ul class="mdx-list">${items.map((it) => `<li>${renderInline(it)}</li>`).join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      html.push(`<ol class="mdx-list mdx-list--ordered">${items.map((it) => `<li>${renderInline(it)}</li>`).join('')}</ol>`);
      continue;
    }

    // Paragraph (gather contiguous non-special lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !/^!\[([^\]]*)\]\(([^)]+)\)$/.test(lines[i].trim()) &&
      !/^@@MDX_BLOCK_\d+@@$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length) {
      html.push(`<p>${renderInline(paraLines.join(' '))}</p>`);
    } else if (/^@@MDX_BLOCK_\d+@@$/.test(trimmed)) {
      html.push(trimmed);
      i += 1;
    } else {
      i += 1;
    }
  }

  return html.join('\n');
}

export function renderMdxToHtml(source) {
  let text = String(source || '').replace(/\r\n/g, '\n');

  // Strip optional YAML frontmatter (--- ... ---) at top of MDX document
  text = text.replace(/^---\n[\s\S]*?\n---\n?/, '');

  const blocks = [];
  const stash = (markup) => {
    const idx = blocks.length;
    blocks.push(markup);
    return `\n\n@@MDX_BLOCK_${idx}@@\n\n`;
  };

  // <Divider />
  text = text.replace(/<Divider\s*\/?>/gi, () =>
    stash('<div class="mdx-divider" aria-hidden="true"></div>')
  );

  // <ImageCard src="..." alt="..." caption="..." />
  text = text.replace(/<ImageCard\s+([^>]*?)\/>/gi, (_m, attrStr) => {
    const attrs = parseAttrs(attrStr);
    const safeSrc = sanitizeUrl(attrs.src);
    if (!safeSrc) return '';
    const alt = escapeHtml(attrs.alt || attrs.caption || 'Brothers FC photo');
    const caption = attrs.caption ? `<figcaption class="mdx-figure__caption">${escapeHtml(attrs.caption)}</figcaption>` : '';
    return stash(
      `<figure class="mdx-figure"><div class="mdx-figure__media media-skeleton"><img src="${escapeHtml(safeSrc)}" alt="${alt}" loading="lazy" decoding="async" /></div>${caption}</figure>`
    );
  });

  // <Callout title="..." tone="crimson|dark">...</Callout>
  text = text.replace(/<Callout(\s+[^>]*)?>([\s\S]*?)<\/Callout>/gi, (_m, attrStr, inner) => {
    const attrs = parseAttrs(attrStr);
    const tone = attrs.tone === 'dark' ? 'mdx-callout--dark' : 'mdx-callout--crimson';
    const titleHtml = attrs.title ? `<p class="mdx-callout__title">${escapeHtml(attrs.title)}</p>` : '';
    const bodyHtml = renderMarkdownBlocks(inner.trim());
    return stash(`<aside class="mdx-callout ${tone}">${titleHtml}<div class="mdx-callout__body">${bodyHtml}</div></aside>`);
  });

  // <Quote author="..." role="...">...</Quote>
  text = text.replace(/<Quote(\s+[^>]*)?>([\s\S]*?)<\/Quote>/gi, (_m, attrStr, inner) => {
    const attrs = parseAttrs(attrStr);
    const citeParts = [attrs.author, attrs.role].filter(Boolean).map(escapeHtml);
    const citeHtml = citeParts.length ? `<footer class="mdx-quote__cite">— ${citeParts.join(' · ')}</footer>` : '';
    return stash(`<blockquote class="mdx-quote"><p>${renderInline(inner.trim())}</p>${citeHtml}</blockquote>`);
  });

  let rendered = renderMarkdownBlocks(text);
  rendered = rendered.replace(/@@MDX_BLOCK_(\d+)@@/g, (_m, i) => blocks[Number(i)] || '');
  return rendered;
}
