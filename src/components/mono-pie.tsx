type Slice = {
  key: string;
  label: string;
  value: number;
  fill: string;
};

function polar(cx: number, cy: number, radius: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function arcPath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polar(cx, cy, radius, endAngle);
  const end = polar(cx, cy, radius, startAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${large} 0 ${end.x} ${end.y} L ${cx} ${cy} Z`;
}

export function MonoPie({ slices }: { slices: Slice[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const cx = 48;
  const cy = 48;
  const radius = 46;
  if (total === 0) {
    return (
      <svg viewBox="0 0 96 96" className="size-36" aria-hidden>
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="var(--background)"
          stroke="var(--foreground)"
          strokeWidth="2"
        />
      </svg>
    );
  }

  let angle = 0;
  const paths = slices
    .filter((slice) => slice.value > 0)
    .map((slice) => {
      const sweep = (slice.value / total) * 360;
      const start = angle;
      const end = angle + sweep;
      angle = end;
      if (sweep >= 359.99) {
        return (
          <circle
            key={slice.key}
            cx={cx}
            cy={cy}
            r={radius}
            fill={slice.fill}
            stroke="var(--foreground)"
            strokeWidth="1.5"
          />
        );
      }
      return (
        <path
          key={slice.key}
          d={arcPath(cx, cy, radius, start, end)}
          fill={slice.fill}
          stroke="var(--foreground)"
          strokeWidth="1.5"
        />
      );
    });

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
      <svg viewBox="0 0 96 96" className="size-36 shrink-0" aria-hidden>
        {paths}
      </svg>
      <ul className="flex flex-col gap-1 text-sm">
        {slices.map((slice) => (
          <li key={slice.key} className="flex items-center gap-2">
            <span
              className="size-3 rounded-sm border border-foreground"
              style={{ background: slice.fill }}
            />
            <span>
              {slice.label} · {slice.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
