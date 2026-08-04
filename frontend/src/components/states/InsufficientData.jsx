import StateBlock from './StateBlock.jsx';
// Distinct from "empty": there IS data, just not enough to draw conclusions from.
export default function InsufficientData({ message = 'Not enough activity yet to analyze this reliably. Solve a few more problems and re-sync.' }) {
  return <StateBlock glyph="~" title="Not enough data yet" message={message} />;
}
