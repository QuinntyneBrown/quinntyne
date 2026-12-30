// Spin • Original SVG artwork • MIT License • Copyright (c) 2026 Quinntyne Brown
import React from "react";

export function Coast({
  distance: meters = 0,
  moving = false,
  speed = 0,
  rise = 0,
  still = false,
}) {
  // Interpolate between telemetry samples without advancing the workout clock.
  const [distance, draw] = React.useState(meters);
  React.useEffect(() => {
    if (!moving || still) return;
    let frame = 0;
    let last = performance.now();
    function animate(now: number) {
      const delta = Math.min(100, now - last);
      last = now;
      draw((d) => d + (speed * delta) / 3600);
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [moving, still, speed]);
  const bend = still ? 0 : Math.sin(distance / 140) * 62;
  const horizon = 208 - (still ? 0 : rise * 2);
  const x = 310 + bend;
  return (
    <svg
      className="land"
      role="img"
      aria-label="Ibiza Sunset Strip, a winding road above the sea"
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#66549d" />
          <stop offset=".32" stopColor="#ee7780" />
          <stop offset=".58" stopColor="#ffb75f" />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="#ff9074" />
          <stop offset="1" stopColor="#43377c" />
        </linearGradient>
        <linearGradient id="asphalt" x2=".25" y2="1">
          <stop stopColor="#bd6479" />
          <stop offset="1" stopColor="#272344" />
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#sky)" />
      <circle cx="439" cy="146" r="101" fill="#ffbf79" opacity=".25" />
      <circle cx="439" cy="146" r="74" fill="#ffe69a" />
      <path
        fill="#ffd6a3"
        opacity=".6"
        d="M220 128l190 -4 -60 5zM470 99l170 -6v5zM47 66l226 5H95z"
      />
      <rect y="184" width="640" height="216" fill="url(#water)" />
      {Array.from({ length: 30 }, (_, i) => (
        <rect
          key={i}
          x={390 + i + Math.sin(i * 14) * 17}
          y={185 + 4 * i}
          width={103 - i * 3}
          height="2"
          rx="1"
          fill="#ffd986"
        />
      ))}
      <path
        fill="#99537a"
        d="M640 137L597 144 564 164 530 169 502 185H640M0 78L174 122 233 158 326 170 364 185H0"
      />
      <path fill="#563764" d="M0 86L122 123 161 160 245 174 304 204H0" />
      <path fill="#32254c" d="M0 126L215 199 354 218 449 278 640 326V400H0" />
      <path fill="#201d39" d="M0 172L226 224 640 389V400H0" />
      <g fill="#231d3d">
        {[65, 114, 151, 205, 234, 254].map((a, i) => (
          <path
            key={a}
            transform={`translate(${a} ${194 + 4 * i}) scale(${1.3 - 0.2 * i})`}
            d="M-3 5V-15Q-24 -23 0 -150Q24 -23 3 -15V5Z"
          />
        ))}
      </g>
      <path
        fill="#ffc18b"
        d={`M${x} ${horizon} Q550 255 625 400H-55Q146 278 ${x} ${horizon}`}
      />
      <path
        fill="url(#asphalt)"
        d={`M${x} ${horizon} Q530 255 588 400H-13Q146 284 ${x} ${horizon}`}
      />
      {Array.from({ length: 9 }, (_, i) => {
        const t = ((i + (still ? 0 : (distance / 10) % 1)) / 9) ** 2;
        const cx = x + (280 - x) * t + 52 * Math.sin(t * Math.PI);
        return (
          <path
            key={i}
            fill="#ffe6b6"
            d={`M${cx} ${horizon + (400 - horizon) * t}l${-22 * t} ${23 * t}h${15 * t}l${14 * t} ${-23 * t}Z`}
          />
        );
      })}
      <path
        fill="none"
        stroke="#231d3d"
        strokeWidth="3"
        d="M148 82q7 -3 11 4q4 -7 12 -6M192 58q5 -1 8 4q4 -7 10 -5"
      />
    </svg>
  );
}
