// Illustrated placeholder "photos" for the landing page. Pure SVG, so no image
// files or licences. Swap for real portfolio images (next/image) when ready.

type SceneProps = { className?: string };

function Svg({
  children,
  viewBox,
  className,
}: {
  children: React.ReactNode;
  viewBox: string;
  className?: string;
}) {
  return (
    <svg
      role="img"
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      {children}
    </svg>
  );
}

export function MountainSunset({ className }: SceneProps) {
  return (
    <Svg viewBox="0 0 300 400" className={className}>
      <title>Mountains at sunset</title>
      <defs>
        <linearGradient id="ms-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2a7a" />
          <stop offset="0.5" stopColor="#c2417a" />
          <stop offset="1" stopColor="#fb923c" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill="url(#ms-sky)" />
      <circle cx="170" cy="230" r="46" fill="#fde68a" opacity="0.95" />
      <circle cx="170" cy="230" r="70" fill="#fde68a" opacity="0.18" />
      <path
        d="M0 290 L70 210 L120 262 L185 180 L300 300 L300 400 L0 400Z"
        fill="#5b2a6e"
      />
      <path
        d="M0 330 L60 270 L130 322 L210 250 L300 335 L300 400 L0 400Z"
        fill="#3a1d55"
      />
      <path
        d="M0 372 L90 330 L170 366 L300 320 L300 400 L0 400Z"
        fill="#1f1038"
      />
    </Svg>
  );
}

export function OceanDusk({ className }: SceneProps) {
  return (
    <Svg viewBox="0 0 400 300" className={className}>
      <title>Ocean at dusk</title>
      <defs>
        <linearGradient id="od-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e1b4b" />
          <stop offset="0.7" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#f9a8d4" />
        </linearGradient>
        <linearGradient id="od-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d28d9" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#od-sky)" />
      <circle cx="200" cy="150" r="30" fill="#fff7ed" />
      <rect y="165" width="400" height="135" fill="url(#od-sea)" />
      <g stroke="#fde8f3" strokeLinecap="round" opacity="0.8">
        <path d="M170 176h60" strokeWidth="3" />
        <path d="M178 188h44" strokeWidth="3" />
        <path d="M184 201h32" strokeWidth="2.5" />
        <path d="M190 214h20" strokeWidth="2" />
      </g>
      <g stroke="#ffffff" strokeLinecap="round" opacity="0.18">
        <path d="M30 200h50M300 190h60M60 240h70M280 250h80" strokeWidth="2" />
      </g>
    </Svg>
  );
}

export function PineForest({ className }: SceneProps) {
  const tree = (x: number, y: number, s: number, fill: string) => (
    <path
      d={`M${x} ${y} l${-22 * s} ${50 * s} h${14 * s} l${-18 * s} ${40 * s} h${18 * s} v${14 * s} h${16 * s} v${-14 * s} h${18 * s} l${-18 * s} ${-40 * s} h${14 * s}Z`}
      fill={fill}
    />
  );
  return (
    <Svg viewBox="0 0 300 400" className={className}>
      <title>Pine forest in mist</title>
      <defs>
        <linearGradient id="pf-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a7f3d0" />
          <stop offset="1" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill="url(#pf-sky)" />
      <circle cx="220" cy="90" r="34" fill="#ecfdf5" opacity="0.9" />
      {tree(70, 170, 1.1, "#0f5f5a")}
      {tree(190, 190, 0.9, "#0b4f4b")}
      {tree(250, 230, 0.8, "#0a4a45")}
      {tree(30, 250, 1, "#08403c")}
      {tree(140, 260, 1.25, "#052e2b")}
      <rect y="360" width="300" height="40" fill="#021c1a" />
    </Svg>
  );
}

export function CityNight({ className }: SceneProps) {
  const buildings: [number, number, number][] = [
    [10, 150, 40],
    [55, 110, 36],
    [98, 170, 44],
    [148, 90, 38],
    [192, 140, 42],
    [240, 120, 34],
    [280, 165, 40],
    [325, 100, 36],
    [366, 150, 40],
  ];
  return (
    <Svg viewBox="0 0 400 300" className={className}>
      <title>City skyline at night</title>
      <defs>
        <linearGradient id="cn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1026" />
          <stop offset="1" stopColor="#3730a3" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#cn-sky)" />
      <g fill="#fff" opacity="0.8">
        <circle cx="40" cy="30" r="1.4" />
        <circle cx="120" cy="55" r="1.2" />
        <circle cx="210" cy="25" r="1.6" />
        <circle cx="300" cy="50" r="1.2" />
        <circle cx="360" cy="22" r="1.5" />
      </g>
      <circle cx="320" cy="48" r="16" fill="#fef9c3" />
      {buildings.map(([x, h, w]) => (
        <g key={x}>
          <rect x={x} y={300 - h} width={w} height={h} fill="#111936" />
          {Array.from({ length: Math.floor(h / 22) }).map((_, r) =>
            [0, 1].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={x + 8 + c * (w / 2 - 2)}
                y={300 - h + 10 + r * 22}
                width="8"
                height="10"
                rx="1"
                fill={(r + c + x) % 3 === 0 ? "#fde68a" : "#312e81"}
              />
            )),
          )}
        </g>
      ))}
    </Svg>
  );
}
