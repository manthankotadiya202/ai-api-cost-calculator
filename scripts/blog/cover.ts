/**
 * Branded 1200x630 cover card for a blog post (also used as its share image).
 * Rendered from SVG with resvg, so it needs no browser and no AI service.
 */
import { Resvg } from "@resvg/resvg-js";
import path from "node:path";

const FONTS = ["Regular", "Bold", "ExtraBold"].map((w) => path.join(import.meta.dirname, "fonts", `SchibstedGrotesk-${w}.ttf`));

const TYPE_STYLE: Record<string, { label: string; color: string }> = {
  news: { label: "AI NEWS DIGEST", color: "#3B5BFF" },
  report: { label: "WEEKLY PRICE REPORT", color: "#0FA968" },
  model: { label: "NEW MODEL", color: "#8B5CF6" },
  guide: { label: "GUIDE", color: "#FFB020" },
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Greedy word wrap by an approximate character budget per line. */
export function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > maxChars && line) {
      lines.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s+\S*$/, "") + "…";
    return kept;
  }
  return lines;
}

const COIN = (x: number, y: number, r: number, rot: number) => `
  <g transform="translate(${x} ${y}) rotate(${rot}) scale(${r / 32}) translate(-32 -32)">
    <circle cx="32" cy="32" r="30" fill="#FFB020"/>
    <circle cx="32" cy="32" r="30" fill="none" stroke="#D98200" stroke-width="3"/>
    <circle cx="32" cy="32" r="23" fill="#FFC94D" stroke="#F29A00" stroke-width="2"/>
    <path d="M32 11Q34.6 29.4 53 32Q34.6 34.6 32 53Q29.4 34.6 11 32Q29.4 29.4 32 11Z" fill="#1B1F4B"/>
  </g>`;

export function coverSvg(title: string, type: string, dateLabel: string): string {
  const style = TYPE_STYLE[type] ?? TYPE_STYLE.guide;
  const lines = wrap(title, 26, 4);
  const size = lines.length > 3 ? 56 : 64;
  const startY = 250 - ((lines.length - 1) * size * 1.08) / 2 + 40;
  const titleSvg = lines
    .map((l, i) => `<text x="80" y="${startY + i * size * 1.08}" font-size="${size}" font-weight="800" fill="#FFFFFF" letter-spacing="-1.5">${esc(l)}</text>`)
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="g1" cx="0.9" cy="0" r="0.7"><stop offset="0" stop-color="#FFB020" stop-opacity="0.28"/><stop offset="1" stop-color="#FFB020" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx="0" cy="1" r="0.7"><stop offset="0" stop-color="#3B5BFF" stop-opacity="0.45"/><stop offset="1" stop-color="#3B5BFF" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#1B1F4B"/>
  <rect width="1200" height="630" fill="url(#g1)"/>
  <rect width="1200" height="630" fill="url(#g2)"/>
  ${COIN(1010, 170, 70, -12)}${COIN(1100, 380, 42, 14)}${COIN(930, 420, 30, -20)}${COIN(1060, 540, 56, 6)}
  <rect x="80" y="64" rx="18" width="${style.label.length * 14.5 + 40}" height="36" fill="${style.color}"/>
  <text x="100" y="89" font-size="20" font-weight="700" fill="${type === "guide" ? "#1B1F4B" : "#FFFFFF"}" letter-spacing="2">${style.label}</text>
  ${titleSvg}
  <text x="80" y="560" font-size="26" font-weight="700" fill="#FFB020">aicostpertoken.com</text>
  <text x="372" y="560" font-size="24" fill="#FFFFFF" fill-opacity="0.7">${esc(dateLabel)}</text>
</svg>`;
}

export function renderCover(title: string, type: string, dateLabel: string): Buffer {
  const svg = coverSvg(title, type, dateLabel);
  const resvg = new Resvg(svg, {
    font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Schibsted Grotesk" },
    fitTo: { mode: "width", value: 1200 },
  });
  return resvg.render().asPng();
}
