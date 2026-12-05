/** Helpers for downloading an on-screen SVG chart as a standalone SVG or a 2x PNG. */

const SVG_NS = 'http://www.w3.org/2000/svg';

const INLINE_PROPS = [
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray',
  'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight',
  'text-anchor',
];

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** File-name-safe stem: letters, digits and underscores, at most 60 characters. */
export function fileStem(...parts: string[]): string {
  return parts
    .join('_')
    .replace(/[^\p{L}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

/**
 * A standalone copy of the chart: computed styles are inlined so CSS variables and classes survive
 * outside the page, with a background and optional heading lines above the chart.
 */
export function buildStandaloneSvg(
  svg: SVGSVGElement,
  heading: string[] = []
): { clone: SVGSVGElement; w: number; h: number } {
  const w = svg.viewBox.baseVal.width;
  const chartH = svg.viewBox.baseVal.height;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const src = [svg, ...Array.from(svg.querySelectorAll('*'))];
  const dst = [clone, ...Array.from(clone.querySelectorAll('*'))];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el);
    const target = dst[i] as SVGElement;
    target.removeAttribute('class');
    target.setAttribute('style', INLINE_PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'));
  });
  const rootStyle = getComputedStyle(document.documentElement);
  const bg = rootStyle.getPropertyValue('--surface').trim() || '#ffffff';
  const textMain = rootStyle.getPropertyValue('--text').trim() || '#1e1c1a';
  const textMuted = rootStyle.getPropertyValue('--text-muted').trim() || '#5d5561';
  const fontFamily = getComputedStyle(svg).getPropertyValue('font-family') || 'system-ui, sans-serif';

  const body = document.createElementNS(SVG_NS, 'g');
  while (clone.firstChild) body.appendChild(clone.firstChild);

  const head = document.createElementNS(SVG_NS, 'g');
  let headH = 0;
  heading.forEach((line, i) => {
    const text = document.createElementNS(SVG_NS, 'text');
    text.setAttribute('x', '16');
    text.setAttribute('y', String(22 + i * 18));
    const style = i === 0
      ? `fill:${textMain};font-family:${fontFamily};font-size:14px;font-weight:600`
      : `fill:${textMuted};font-family:${fontFamily};font-size:12px`;
    text.setAttribute('style', style);
    // Rough fit to the width: about 7 px per character at 14 px
    const max = Math.floor((w - 32) / (i === 0 ? 7.4 : 6.4));
    text.textContent = line.length > max ? `${line.slice(0, max - 1)}…` : line;
    head.appendChild(text);
    headH = 22 + i * 18 + 12;
  });
  body.setAttribute('transform', `translate(0 ${headH})`);

  const h = chartH + headH;
  const bgRect = document.createElementNS(SVG_NS, 'rect');
  bgRect.setAttribute('width', String(w));
  bgRect.setAttribute('height', String(h));
  bgRect.setAttribute('fill', bg);
  clone.append(bgRect, head, body);
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('viewBox', `0 0 ${w} ${h}`);
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  clone.removeAttribute('style');
  return { clone, w, h };
}

export function downloadSvg(svg: SVGSVGElement, name: string, heading: string[] = []): void {
  const { clone } = buildStandaloneSvg(svg, heading);
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
  downloadBlob(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }), `${name}.svg`);
}

export function downloadPng(svg: SVGSVGElement, name: string, heading: string[] = [], scale = 2): void {
  const { clone, w, h } = buildStandaloneSvg(svg, heading);
  clone.setAttribute('width', String(w * scale));
  clone.setAttribute('height', String(h * scale));
  const xml = new XMLSerializer().serializeToString(clone);
  const svgUrl = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(svgUrl);
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${name}.png`);
    }, 'image/png');
  };
  img.src = svgUrl;
}
