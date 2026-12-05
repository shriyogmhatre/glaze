import { useId } from "react";

/** Original vector artwork for product placeholders and instructional diagrams. */
export function NailIllustration({
  colors = ["#c9a9c5", "#fffaF0", "#9b7298"],
  single = false,
}: {
  colors?: string[];
  single?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 400 320" aria-hidden="true" className="nail-illustration">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={colors[0] || "#c9a9c5"} />
          <stop offset=".55" stopColor={colors[1] || "#fffaf0"} />
          <stop offset="1" stopColor={colors[2] || colors[0] || "#9b7298"} />
        </linearGradient>
        <filter
          id={`${id}-shadow`}
          x="-70%"
          y="-50%"
          width="240%"
          height="220%"
        >
          <feDropShadow
            dx="0"
            dy="12"
            stdDeviation="9"
            floodColor="#313131"
            floodOpacity=".16"
          />
        </filter>
      </defs>
      {(single ? [2] : [0, 1, 2, 3, 4]).map((n) => (
        <g
          key={n}
          transform={`translate(${single ? 160 : 37 + n * 66},${single ? 68 : 100 - Math.sin((n / 4) * Math.PI) * 40}) rotate(${single ? -15 : (n - 2) * 8},25,80)`}
          filter={`url(#${id}-shadow)`}
        >
          <path
            d="M0 55C0 10 50 10 50 55L48 140C47 169 3 169 2 140Z"
            fill={`url(#${id})`}
            stroke="white"
            strokeOpacity=".55"
          />
          <path
            d="M8 60C8 26 20 27 20 37L17 117C16 135 8 132 8 116Z"
            fill="white"
            opacity=".35"
          />
          <path
            d="M4 57Q25 72 48 57"
            fill="none"
            stroke="white"
            strokeWidth="2"
            opacity=".45"
          />
        </g>
      ))}
    </svg>
  );
}
