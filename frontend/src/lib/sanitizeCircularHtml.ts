import type { JobDetail } from "./types";

const COMPETITOR_IMG_HOST_RE =
  /https?:\/\/(?:i[0-3]\.wp\.com\/bdgovtjobnet[^"'?\s]*|[^"'?\s]*bdgovtjobnet[^"'?\s]*|[^"'?\s]*bdgovtjob\.net[^"'?\s]*)/gi;

function decodeHtmlAmp(value: string): string {
  return value.replace(/&(amp|#0*38|#x0*26);/gi, "&");
}

/**
 * Rewrites competitor-hosted circular image URLs to our own edge-cached image proxy
 * (`/api/image-proxy?u=...`) so zero `bdgovtjobnet6.wordpress.com` URLs appear in HTML or SEO tags.
 */
export function rewriteToOwnImageProxy(url: string | null | undefined): string {
  if (!url) return "";
  const cleaned = decodeHtmlAmp(url).trim();
  if (
    /(?:i[0-3]\.wp\.com\/bdgovtjob|bdgovtjobnet|bdgovtjob\.net)/i.test(cleaned)
  ) {
    return `/api/image-proxy?u=${encodeURIComponent(cleaned)}`;
  }
  return cleaned;
}

/**
 * Rewrites `<img src="...">` tags inside scraped circular HTML to route through our own image proxy.
 */
function rewriteHtmlImages(html: string): string {
  return html.replace(
    /(<img\b[^>]*?\bsrc=["'])([^"']+)(["'])/gi,
    (_full, prefix: string, src: string, suffix: string) =>
      `${prefix}${rewriteToOwnImageProxy(src)}${suffix}`
  );
}

const INTERNAL_ROUTE_MAP: [RegExp, string][] = [
  [/\/saved-jobs\/?/i, "/saved-jobs"],
  [/\/eligible-jobs\/?/i, "/eligible-jobs"],
  [/\/age-calculator\/?/i, "/age-calculator"],
  [/\/photo-resizer\/?/i, "/photo-resizer"],
  [/\/teletalk-sms\/?/i, "/teletalk-sms"],
  [/\/salary-calculator\/?/i, "/salary-calculator"],
  [/\/notice-board\/?/i, "/notice-board"],
  [/\/category\/government(?:-jobs(?:-circular)?)?\/?/i, "/category/government"],
  [/\/category\/bank(?:-jobs(?:-circular)?)?\/?/i, "/category/bank"],
  [/\/category\/private(?:-jobs(?:-circular)?)?\/?/i, "/category/private"],
  [/\/category\/ngo(?:-job(?:-circular)?s?)?\/?/i, "/category/ngo"],
  [/\/category\/defence(?:-jobs(?:-circular)?)?\/?/i, "/category/defence"],
  [/\/category\/(?:university|education)(?:-jobs(?:-circular)?)?\/?/i, "/category/education"],
  [/\/category\/pharma(?:-jobs(?:-circular)?)?\/?/i, "/category/pharma"],
  [/\/(?:application-form|sonod-maker|tools)\/?/i, "/tools"],
];

function mapCompetitorHrefToLocal(href: string): string | null {
  try {
    const parsed = new URL(decodeHtmlAmp(href));
    if (!/(?:^|\.)bdgovtjob\.net$/i.test(parsed.hostname)) return null;
    for (const [re, localPath] of INTERNAL_ROUTE_MAP) {
      if (re.test(parsed.pathname)) {
        return localPath;
      }
    }
    return null;
  } catch {
    return null;
  }
}

const COMPETITOR_LINK_RE =
  /<a\b([^>]*?)href=(["'])(https?:\/\/(?:www\.)?bdgovtjob\.net[^"']*)\2([^>]*)>([\s\S]*?)<\/a>/gi;

const COMPETITOR_COMMUNITY_RE =
  /<footer\b[^>]*class=(["'])[^"']*jc-footer[^"']*\1[^>]*>[\s\S]*?<\/footer>/gi;

const COMPETITOR_SOCIAL_HREF_RE =
  /<a\b[^>]*href=(["'])https?:\/\/(?:www\.)?(?:facebook\.com\/(?:bdgovtjobofficial|groups\/bdgovtjobnet)|t\.me\/bdgovtjob_official|whatsapp\.com\/channel\/0029Vb96PRf3AzNZzKqJ8H16)[^"']*\1[^>]*>[\s\S]*?<\/a>/gi;

function extractAttr(tag: string, name: string): string | null {
  const re = new RegExp(`${name}=["']([^"']+)["']`, "i");
  const match = tag.match(re);
  return match ? match[1] : null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getHostnameLabel(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

/**
 * Finds the best safe direct online application URL from the job metadata or circular HTML.
 * Ignores competitor links, social networks, PDF files, and anchor links.
 */
export function extractDirectApplyUrl(job: JobDetail): string | null {
  const html = job.content_html || "";
  const candidates: { url: string; score: number }[] = [];

  const addCandidate = (rawUrl: string, contextText = "") => {
    const url = decodeHtmlAmp(rawUrl.trim());
    if (!/^https?:\/\//i.test(url)) return;
    if (/\.pdf(?:$|\?)/i.test(url)) return;
    if (
      /(?:bdgovtjob\.net|facebook\.com|fb\.com|youtube\.com|t\.me|whatsapp\.com|wa\.me|twitter\.com|x\.com|instagram\.com|linkedin\.com|google\.com\/maps)/i.test(
        url
      )
    ) {
      return;
    }

    let score = 0;
    if (/\.teletalk\.com\.bd/i.test(url)) score += 10;
    if (/erecruitment\.bb\.org\.bd/i.test(url)) score += 10;
    if (/career|apply|recruit|jobs?\./i.test(url)) score += 5;
    if (/\.gov\.bd/i.test(url)) score += 3;
    if (/আবেদন|apply|online/i.test(contextText)) score += 6;
    if (/মূল ওয়েবসাইট|অফিসিয়াল ওয়েবসাইট|website/i.test(contextText)) score += 1;

    // Only consider strong apply links (or explicit teletalk/apply domains)
    if (score >= 5 || (job.is_online_apply && score >= 3)) {
      candidates.push({ url, score });
    }
  };

  // Scan anchor tags in content_html
  const anchorRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRe.exec(html)) !== null) {
    const href = match[1];
    const innerText = match[2].replace(/<[^>]+>/g, " ").trim();
    addCandidate(href, innerText);
  }

  // Also check explicit online apply URLs in plain text (e.g., https://xyz.teletalk.com.bd)
  const plainUrlRe = /https?:\/\/[a-z0-9.-]*(?:teletalk\.com\.bd|erecruitment\.bb\.org\.bd|apply\.[a-z0-9.-]+|career\.[a-z0-9.-]+)[^\s<"')]+/gi;
  while ((match = plainUrlRe.exec(html)) !== null) {
    addCandidate(match[0], "apply online");
  }

  // Fallback to job.source_url only if it is an online apply job and not competitor
  if (job.is_online_apply && job.source_url) {
    addCandidate(job.source_url, "apply online");
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].url;
}

/**
 * Rebuilds a clean, self-contained HTML PDF card for any scraped `.ppv` block
 * that lacks the original WordPress CSS/JS assets.
 */
function buildCleanPdfCard(
  title: string,
  pdfUrl: string,
  sizeLabel: string,
  sharePageUrl: string
): string {
  const host = getHostnameLabel(pdfUrl);
  const safeTitle = escapeHtml(title || "অফিসিয়াল নিয়োগ বিজ্ঞপ্তি (PDF)");
  const safeUrl = escapeHtml(pdfUrl);
  const safeSize = sizeLabel
    ? `<span class="bdg-pdf-size">${escapeHtml(sizeLabel)}</span>`
    : "";
  const encodedShareUrl = encodeURIComponent(sharePageUrl);
  const encodedTitle = encodeURIComponent(title || "নিয়োগ বিজ্ঞপ্তি");

  return `
<div class="bdg-pdf-card">
  <div class="bdg-pdf-card__head">
    <div class="bdg-pdf-card__icon" aria-hidden="true">PDF</div>
    <div class="bdg-pdf-card__info">
      <div class="bdg-pdf-card__title">${safeTitle}</div>
      <div class="bdg-pdf-card__meta">
        ${safeSize}
        ${host ? `<span class="bdg-pdf-host">উৎস: ${escapeHtml(host)}</span>` : ""}
      </div>
    </div>
  </div>
  <div class="bdg-pdf-card__actions">
    <a class="bdg-pdf-btn bdg-pdf-btn--primary" href="${safeUrl}" target="_blank" rel="nofollow noopener noreferrer" download>
      ↓ পিডিএফ ডাউনলোড করুন
    </a>
    <a class="bdg-pdf-btn bdg-pdf-btn--secondary" href="${safeUrl}" target="_blank" rel="nofollow noopener noreferrer">
      নতুন ট্যাবে খুলুন ↗
    </a>
  </div>
  <div class="bdg-pdf-card__share">
    <span class="bdg-pdf-share-label">শেয়ার করুন:</span>
    <a class="bdg-share-pill bdg-share-pill--wa" href="https://wa.me/?text=${encodedTitle}%20${encodedShareUrl}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
    <a class="bdg-share-pill bdg-share-pill--fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}" target="_blank" rel="noopener noreferrer">Facebook</a>
  </div>
</div>`.trim();
}

/**
 * Finds and replaces every balanced <div ...class="...targetClass...">...</div> block
 * so deeply nested divs (like WordPress `.ppv` PDF viewers) are replaced cleanly with
 * zero leftover markup and zero unbalanced HTML tags.
 */
function replaceBalancedDivBlocks(
  html: string,
  classNameRe: RegExp,
  replacer: (block: string, openingTag: string) => string
): string {
  const openRe = /<div\b[^>]*>/gi;
  let result = "";
  let cursor = 0;

  while (cursor < html.length) {
    openRe.lastIndex = cursor;
    const match = openRe.exec(html);
    if (!match) {
      result += html.slice(cursor);
      break;
    }

    const start = match.index;
    const openingTag = match[0];
    const cls = extractAttr(openingTag, "class") || "";

    if (!classNameRe.test(cls)) {
      result += html.slice(cursor, start + openingTag.length);
      cursor = start + openingTag.length;
      continue;
    }

    // Walk balanced <div> / </div> tags from `start`
    const divRe = /<\/?div\b[^>]*>/gi;
    divRe.lastIndex = start;
    let depth = 0;
    let end = -1;
    let divMatch: RegExpExecArray | null;
    while ((divMatch = divRe.exec(html)) !== null) {
      if (divMatch[0].startsWith("</")) {
        depth--;
        if (depth === 0) {
          end = divMatch.index + divMatch[0].length;
          break;
        }
      } else {
        depth++;
      }
    }

    if (end === -1) {
      // Unclosed div safety fallback — keep original and advance past opening tag
      result += html.slice(cursor, start + openingTag.length);
      cursor = start + openingTag.length;
      continue;
    }

    const fullBlock = html.slice(start, end);
    result += html.slice(cursor, start) + replacer(fullBlock, openingTag);
    cursor = end;
  }

  return result;
}

/**
 * Sanitizes scraped job HTML:
 * - Removes competitor community blocks and competitor outbound links
 * - Converts broken `.ppv` PDF viewer blocks into clean, responsive download cards
 * - Rewrites share URLs to point to bdgovtchakri.com
 */
export function sanitizeCircularHtml(
  rawHtml: string,
  pageUrl: string
): string {
  if (!rawHtml) return "";

  let html = rawHtml;

  // 1. Remove competitor community footer / hub blocks (they contain competitor FB/TG/WA links)
  html = html.replace(COMPETITOR_COMMUNITY_RE, "");
  html = replaceBalancedDivBlocks(html, /\bjc-community-hub\b/i, () => "");
  html = html.replace(COMPETITOR_SOCIAL_HREF_RE, "");

  // 2. Replace entire balanced `.jc-pdf-viewer-wrap` or `.ppv` blocks with one clean PDF card
  const convertPdfBlock = (block: string, openingTag: string): string => {
    const pdfUrl =
      extractAttr(openingTag, "data-url") ||
      block.match(/data-url=["'](https?:\/\/[^"']+)["']/i)?.[1] ||
      block.match(/href=["'](https?:\/\/[^"']+\.pdf[^"']*)["']/i)?.[1];
    if (!pdfUrl) return block;

    const title =
      extractAttr(openingTag, "data-name") ||
      block.match(/data-name=["']([^"']+)["']/i)?.[1] ||
      block.match(/class=["']ppv-head__name["'][^>]*>([^<]+)</i)?.[1]?.trim() ||
      "অফিসিয়াল নিয়োগ বিজ্ঞপ্তি (PDF)";
    const sizeLabel =
      block.match(/class=["']ppv-meta-size["'][^>]*>([^<]+)</i)?.[1]?.trim() || "";

    return buildCleanPdfCard(title, pdfUrl, sizeLabel, pageUrl);
  };

  html = replaceBalancedDivBlocks(html, /\bjc-pdf-viewer-wrap\b/i, convertPdfBlock);
  html = replaceBalancedDivBlocks(html, /\bppv\b/i, convertPdfBlock);

  // 3. Remove competitor share URLs or rewrite them to bdgovtchakri.com
  const encodedPageUrl = encodeURIComponent(pageUrl);
  html = html.replace(
    /https%3A%2F%2F(?:www\.)?bdgovtjob\.net[^"&'\s]*/gi,
    encodedPageUrl
  );

  // 4. Remap known internal tool/category links to our own routes; strip all other competitor links
  html = html.replace(
    COMPETITOR_LINK_RE,
    (_full, before: string, quote: string, href: string, after: string, inner: string) => {
      const localPath = mapCompetitorHrefToLocal(href);
      if (localPath) {
        const cleanAttrs = `${before} ${after}`
          .replace(/\btarget=["']_blank["']/gi, "")
          .replace(/\brel=["'][^"']*["']/gi, "")
          .trim();
        return `<a ${cleanAttrs} href=${quote}${localPath}${quote}>${inner}</a>`;
      }
      return `<span>${inner}</span>`;
    }
  );

  // 5. Rewrite competitor-hosted images (i0.wp.com / bdgovtjobnet*) to our own edge-cached proxy
  html = rewriteHtmlImages(html);

  // 6. Remove stray <br /> tags inside flex/button blocks
  html = html.replace(/<br\s*\/?>\s*(?=<span|<\/a>)/gi, " ");

  // 7. Strip any leftover raw competitor image host strings inside data attributes
  html = html.replace(COMPETITOR_IMG_HOST_RE, (matched) =>
    matched.startsWith("http") ? rewriteToOwnImageProxy(matched) : matched
  );

  return html;
}
