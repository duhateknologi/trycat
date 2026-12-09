const TAG = "(?:svg|g|path|circle|polygon|rect|line)";
const ATTR =
  "(?:xmlns|viewBox|width|height|x|y|x1|y1|x2|y2|cx|cy|r|d|points|transform|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin)";
const ATTRS = `(?:\\s+${ATTR}="(?:(?!url\\()[^"<>&])*")*\\s*`;
const SAFE = new RegExp(`^(?:\\s*(?:<${TAG}${ATTRS}/?>|</${TAG}>))+\\s*$`);

/** Daftar izin ketat: selain tag dan atribut tampilan di atas (termasuk teks) ditolak. */
export function isSafeSvg(svg: string) {
  return svg.startsWith("<svg") && svg.endsWith("</svg>") && SAFE.test(svg);
}
