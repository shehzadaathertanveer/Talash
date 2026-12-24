import { getGlyph } from '../utils/glyphs.js';

const CategoryIcon = ({ category, size = 18, strokeWidth = 2, className = '' }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {getGlyph(category).map((d, index) => (
      <path key={index} d={d} />
    ))}
  </svg>
);

export default CategoryIcon;
