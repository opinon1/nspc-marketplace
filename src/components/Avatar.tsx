/** Initials avatar with a hue derived from the user id — no external images. */
export default function Avatar({
  id,
  name,
  big = false,
}: {
  id: string;
  name: string;
  big?: boolean;
}) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  const hue = hash % 360;
  const initials = name
    .split(/[\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span
      className={`avatar ${big ? 'big' : ''}`}
      style={{ background: `hsl(${hue} 22% 24%)`, color: `hsl(${hue} 45% 72%)` }}
      aria-hidden
    >
      {initials || '?'}
    </span>
  );
}
