// Reads the current theme's token colors from CSS variables so charts match the theme
// (and adapt to dark mode). Tokens are stored as "R G B" channels -> wrap in rgb().
export function themeColors() {
  const cs = typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : null;
  const v = (n, fb) => (cs ? `rgb(${cs.getPropertyValue(n).trim() || fb})` : `rgb(${fb})`);
  return {
    brand: v('--brand', '99 91 246'),
    strong: v('--strong', '34 168 118'),
    stretch: v('--stretch', '214 145 40'),
    weak: v('--weak', '220 60 70'),
    line: v('--line', '228 230 235'),
    muted: v('--muted', '96 105 120'),
    ink: v('--ink', '15 18 26'),
  };
}
export function bandColor(value, c = themeColors()) {
  return value >= 70 ? c.strong : value >= 50 ? c.stretch : c.weak;
}
