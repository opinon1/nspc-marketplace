export default function RatingStars({
  value,
  count,
  size = 13,
}: {
  value: number | null;
  count?: number;
  size?: number;
}) {
  if (value == null) {
    return <span className="stars none">no ratings yet</span>;
  }
  return (
    <span className="stars" title={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
          <path
            d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"
            fill={i <= Math.round(value) ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </svg>
      ))}
      <span className="stars-num">
        {value}
        {count != null && ` · ${count} trade${count === 1 ? '' : 's'}`}
      </span>
    </span>
  );
}
