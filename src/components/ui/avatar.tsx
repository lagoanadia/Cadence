import { type AvatarConfig, pick, shade } from "@/features/avatar/figure";

type Props = {
  config: AvatarConfig;
  className?: string;
  label?: string;
};

type Point = [number, number];

// Flat illustration: every part is one flat color. Overlapping circles of the
// SAME color melt into a single shape, which is how the curly hair stays one
// soft, bumpy mass instead of separate balls.
const CURLY_BACK: Point[] = [[54, 70], [70, 52], [92, 44], [116, 46], [136, 58], [150, 78], [46, 96], [156, 102], [44, 122], [158, 126], [50, 146], [152, 148]];
const CURLY_FRONT: Point[] = [[68, 70], [86, 60], [106, 58], [126, 64], [140, 78], [60, 84], [100, 64]];
const CURL_MARKS: Point[] = [[70, 72], [96, 62], [124, 68], [50, 104], [150, 110], [54, 132], [148, 134]];

/** The avatar as a flat portrait (head and shoulders), drawn in SVG on the server. */
export function Avatar({ config, className = "", label = "Your avatar" }: Props) {
  const skin = pick(config, "skin");
  const hair = pick(config, "hairColor");
  const top = pick(config, "top");
  const style = pick(config, "hairStyle");
  const isF = pick(config, "body") === "f";
  const ink = "#1f1a17";

  return (
    <svg viewBox="20 30 160 170" className={className} role="img" aria-label={label}>
      {/* Hair behind the head */}
      {style === "curly" && CURLY_BACK.map(([x, y]) => <circle key={`b${x}-${y}`} cx={x} cy={y + 8} r="21" fill={hair} />)}
      {style === "long" && <path d="M52 92 Q50 40 100 38 Q150 40 148 92 L152 176 Q100 186 48 176 Z" fill={hair} />}
      {style === "bob" && <path d="M50 96 Q48 40 100 38 Q152 40 150 96 L152 138 Q100 146 48 138 Z" fill={hair} />}

      {/* Shoulders and neck */}
      <path d="M30 212 Q32 160 100 154 Q168 160 170 212 Z" fill={top} />
      <path d="M86 150 L86 132 L114 132 L114 150 Q100 160 86 150 Z" fill={shade(skin, -0.12)} />

      {/* Ears and head */}
      <ellipse cx="60" cy="108" rx="8" ry="11" fill={skin} />
      <ellipse cx="140" cy="108" rx="8" ry="11" fill={skin} />
      <ellipse cx="100" cy="104" rx="40" ry="44" fill={skin} />

      {/* Hair on top */}
      {style === "curly" && CURLY_FRONT.map(([x, y]) => <circle key={`f${x}-${y}`} cx={x} cy={y + 4} r="15" fill={hair} />)}
      {style === "curly" &&
        CURL_MARKS.map(([x, y]) => (
          <path key={`m${x}-${y}`} d={`M${x - 6} ${y + 2} q2 -8 9 -6 q6 2 2 8`} stroke={shade(hair, 0.28)} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        ))}
      {(style === "short" || style === "bun") && <path d="M58 98 Q56 56 100 54 Q144 56 142 98 Q132 76 112 74 Q96 66 86 76 Q66 78 58 98 Z" fill={hair} />}
      {style === "bun" && <circle cx="100" cy="48" r="16" fill={hair} />}
      {style === "long" && <path d="M58 100 Q58 58 100 56 Q142 58 142 100 Q128 74 100 72 Q104 86 72 94 Q64 96 58 100 Z" fill={hair} />}
      {style === "bob" && <path d="M58 100 Q56 56 100 54 Q144 56 142 100 L138 84 Q100 76 62 84 Z" fill={hair} />}

      {/* Face */}
      {pick(config, "eyes") === "round" && (
        <>
          <circle cx="84" cy="106" r="4.5" fill={ink} />
          <circle cx="116" cy="106" r="4.5" fill={ink} />
        </>
      )}
      {pick(config, "eyes") === "happy" &&
        [84, 116].map((cx) => <path key={cx} d={`M${cx - 5} 108 Q${cx} 101 ${cx + 5} 108`} stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />)}
      {pick(config, "eyes") === "sleepy" &&
        [84, 116].map((cx) => <path key={cx} d={`M${cx - 5} 105 Q${cx} 110 ${cx + 5} 105`} stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />)}
      {isF && (
        <>
          <path d="M79 102 L76 99" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <path d="M121 102 L124 99" stroke={ink} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      <ellipse cx="76" cy="122" rx="8" ry="5" fill="#ff9a8a" opacity="0.45" />
      <ellipse cx="124" cy="122" rx="8" ry="5" fill="#ff9a8a" opacity="0.45" />
      <path d="M92 126 Q100 133 108 126" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />

      {pick(config, "glasses") === "round" && (
        <g stroke={ink} strokeWidth="3" fill="none">
          <circle cx="84" cy="106" r="12" />
          <circle cx="116" cy="106" r="12" />
          <path d="M96 105 H104" />
        </g>
      )}
      {pick(config, "glasses") === "square" && (
        <g stroke={ink} strokeWidth="3" fill="none">
          <rect x="71" y="97" width="26" height="19" rx="5" />
          <rect x="103" y="97" width="26" height="19" rx="5" />
          <path d="M97 105 H103" />
        </g>
      )}
    </svg>
  );
}
