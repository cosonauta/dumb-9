export function text(value, max) {
  return typeof value === 'string' && value.trim() && value.length <= max;
}

// Embedded illustrations are displayed only as images, never inserted into HTML.
// Accept flat SVG drawings without active content or external resources.
export function drawing(value) {
  if (!text(value?.alt, 100) || !text(value.svg, 12000)) return false;
  const svg = value.svg.trim();
  if (!/^<svg\s/.test(svg) || !svg.endsWith('</svg>') ||
      !/\sxmlns=["']http:\/\/www.w3.org\/2000\/svg["']/.test(svg) ||
      !/\sviewBox=["'][^"']+["']/.test(svg) ||
      /[&\\]|<[^>]*\s(?:on\w+|(?:\w+:)?href|style)\s*=|url\s*\(/i.test(svg)) return false;
  if (svg.replace(/<(?:svg|rect|circle|path|ellipse|line|polygon|polyline|g)\s[^<>]*>|<g>|<\/(?:svg|rect|circle|path|ellipse|line|polygon|polyline|g)>/g, '').trim()) return false;
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'svg') return false;
  }
  return true;
}
