import { type AvatarConfig, avatarKey, pick, shade, smoothPath, wavyBlob } from "@/features/avatar/figure";

type Props = {
  config: AvatarConfig;
  className?: string;
  label?: string;
  /** "head" zooms in on the face and hair (for option thumbnails). */
  crop?: "full" | "head";
};

type Point = [number, number];

/** Mirrors a shape drawn for the left side onto the right side (the figure is symmetric around x = 100). */
const mirror = (points: Point[]): Point[] => points.map(([x, y]) => [200 - x, y]);

// Every body part is a list of points turned into ONE smooth curve (smoothPath),
// so nothing has hard corners: arms taper into round hands, shoes are pebbles.
const TORSO: Point[] = [[70, 138], [100, 132], [130, 138], [142, 160], [144, 190], [132, 206], [100, 210], [68, 206], [56, 190], [58, 160]];
const SLEEVE: Point[] = [[74, 136], [60, 144], [50, 162], [55, 174], [70, 171], [80, 152]];
const ARM: Point[] = [[55, 166], [50, 182], [50, 198], [53, 208], [60, 213], [67, 208], [68, 196], [66, 180], [67, 168]];
const SHOE: Point[] = [[70, 251], [84, 244], [98, 248], [100, 258], [86, 263], [70, 261], [65, 256]];
const SHORTS: Point[] = [[68, 194], [132, 194], [137, 222], [124, 229], [104, 226], [100, 216], [96, 226], [76, 229], [63, 222]];
const PANTS: Point[] = [[70, 194], [130, 194], [128, 250], [106, 252], [100, 222], [94, 252], [72, 250]];
const SKIRT: Point[] = [[72, 194], [128, 194], [142, 232], [100, 240], [58, 232]];
const CAP: Point[] = [[44, 94], [46, 60], [70, 36], [100, 30], [130, 36], [154, 60], [156, 94], [146, 76], [126, 65], [106, 62], [88, 66], [66, 70], [52, 80]];
const LONG_BACK: Point[] = [[42, 74], [60, 40], [100, 30], [140, 40], [158, 74], [162, 150], [150, 176], [120, 178], [100, 164], [80, 178], [50, 176], [38, 150]];
const BOB_BACK: Point[] = [[42, 74], [60, 40], [100, 30], [140, 40], [158, 74], [160, 136], [140, 146], [60, 146], [40, 136]];
const BOB_FRONT: Point[] = [[44, 96], [46, 56], [72, 34], [100, 30], [128, 34], [154, 56], [156, 96], [150, 98], [146, 78], [128, 70], [72, 70], [54, 78], [50, 98]];

// Curly hair = ONE outline (wavyBlob) filled with curl clumps. Each clump has
// its own light and a thin darker edge, so you see defined curls, but they're
// clipped to the outline, so the hair still reads as one mass.
// Positions are fixed, so the avatar never "jumps" between renders.
const BACK_CLUMPS: Point[] = [[50, 78], [43, 100], [44, 124], [52, 146], [150, 78], [157, 100], [156, 124], [148, 146], [70, 156], [130, 156], [100, 160]];
const FRONT_CLUMPS: Point[] = [[60, 56], [78, 40], [100, 33], [122, 40], [140, 56], [68, 70], [90, 62], [112, 62], [132, 70], [100, 50], [80, 54], [120, 54]];

/**
 * The avatar as a soft "clay toy" figure, drawn with SVG.
 * The 3D feel comes from radial gradients (light top-left, darker edges), a
 * soft shadow under the head, and a tiny blur on the whole figure so edges
 * look moulded instead of cut. It renders on the server: no JavaScript.
 */
export function Avatar({ config, className = "", label = "Your avatar", crop = "full" }: Props) {
  const k = `av${avatarKey(config)}`;
  const skin = pick(config, "skin");
  const hair = pick(config, "hairColor");
  const top = pick(config, "top");
  const bottom = pick(config, "bottom");
  const style = pick(config, "hairStyle");
  const bottomStyle = pick(config, "bottomStyle");
  const isF = pick(config, "body") === "f";
  const ink = "#2a1d17";
  const g = (name: string) => `url(#${k}-${name})`;
  const both = (points: Point[], fill: string) => (
    <>
      <path d={smoothPath(points)} fill={fill} />
      <path d={smoothPath(mirror(points))} fill={fill} />
    </>
  );

  return (
    <svg viewBox={crop === "head" ? "28 14 144 144" : "0 0 200 280"} className={className} role="img" aria-label={label}>
      <defs>
        <Clay id={`${k}-skin`} color={skin} />
        <Clay id={`${k}-hair`} color={hair} />
        <Clay id={`${k}-top`} color={top} />
        <Clay id={`${k}-bottom`} color={bottom} />
        <Clay id={`${k}-shoes`} color={pick(config, "shoes")} />
        <Clay id={`${k}-bag`} color="#c8743a" />
        <filter id={`${k}-soft`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="0.45" />
        </filter>
        <filter id={`${k}-shadow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      <ellipse cx="100" cy="266" rx="46" ry="6" fill="rgba(30,50,25,0.16)" filter={`url(#${k}-shadow)`} />

      <g filter={`url(#${k}-soft)`}>
        {/* Hair behind the head */}
        {style === "curly" && (
          <Curls id={`${k}-back`} outline={wavyBlob(100, 94, 66, 70, 12, 0.24)} clumps={BACK_CLUMPS} hair={hair} fill={g("hair")} />
        )}
        {style === "long" && <path d={smoothPath(LONG_BACK)} fill={g("hair")} />}
        {style === "bob" && <path d={smoothPath(BOB_BACK)} fill={g("hair")} />}

        {/* Legs, shoes, bottoms */}
        <rect x="80" y="212" width="16" height="42" rx="8" fill={g("skin")} />
        <rect x="104" y="212" width="16" height="42" rx="8" fill={g("skin")} />
        {both(SHOE, g("shoes"))}
        {bottomStyle === "shorts" && <path d={smoothPath(SHORTS)} fill={g("bottom")} />}
        {bottomStyle === "pants" && <path d={smoothPath(PANTS)} fill={g("bottom")} />}
        {bottomStyle === "skirt" && <path d={smoothPath(SKIRT)} fill={g("bottom")} />}

        {/* Arms, torso, sleeves */}
        {both(ARM, g("skin"))}
        <path d={smoothPath(TORSO)} fill={g("top")} />
        {both(SLEEVE, g("top"))}
        {/* Soft shadow the head casts on the shirt */}
        <ellipse cx="100" cy="140" rx="30" ry="7" fill="rgba(0,0,0,0.22)" filter={`url(#${k}-shadow)`} />

        {pick(config, "accessory") === "bag" && (
          <>
            <path d="M80 140 Q108 160 130 186" stroke="#a85a28" strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d={smoothPath([[118, 182], [134, 176], [150, 182], [150, 202], [134, 208], [118, 202]])} fill={g("bag")} />
            <path d="M118 188 Q134 196 150 188" stroke={shade("#c8743a", -0.25)} strokeWidth="2" fill="none" />
          </>
        )}

        {/* Ears and head */}
        <ellipse cx="45" cy="94" rx="10" ry="12" fill={g("skin")} />
        <ellipse cx="155" cy="94" rx="10" ry="12" fill={g("skin")} />
        <ellipse cx="100" cy="88" rx="56" ry="52" fill={g("skin")} />

        {/* Hair on top of the head */}
        {style === "curly" ? (
          <Curls id={`${k}-front`} outline={wavyBlob(100, 50, 50, 28, 9, 0.22)} clumps={FRONT_CLUMPS} hair={hair} fill={g("hair")} />
        ) : style === "bob" ? (
          <path d={smoothPath(BOB_FRONT)} fill={g("hair")} />
        ) : (
          <path d={smoothPath(CAP)} fill={g("hair")} />
        )}
        {style === "bun" && <circle cx="100" cy="26" r="17" fill={g("hair")} />}

        {/* Face */}
        <path d="M71 84 Q80 79 89 84" stroke={shade(hair, -0.1)} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M111 84 Q120 79 129 84" stroke={shade(hair, -0.1)} strokeWidth="3" fill="none" strokeLinecap="round" />
        {pick(config, "eyes") === "round" &&
          [80, 120].map((cx) => (
            <g key={cx}>
              <ellipse cx={cx} cy="100" rx="6" ry="7" fill={ink} />
              <circle cx={cx - 2} cy="97" r="2" fill="#fff" />
            </g>
          ))}
        {pick(config, "eyes") === "happy" &&
          [80, 120].map((cx) => <path key={cx} d={`M${cx - 7} 102 Q${cx} 93 ${cx + 7} 102`} stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />)}
        {pick(config, "eyes") === "sleepy" &&
          [80, 120].map((cx) => <path key={cx} d={`M${cx - 7} 99 Q${cx} 105 ${cx + 7} 99`} stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />)}
        {isF && (
          <>
            <path d="M73 96 L69 93" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M127 96 L131 93" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        <ellipse cx="67" cy="114" rx="10" ry="6" fill="#ff8f7a" opacity="0.35" filter={`url(#${k}-shadow)`} />
        <ellipse cx="133" cy="114" rx="10" ry="6" fill="#ff8f7a" opacity="0.35" filter={`url(#${k}-shadow)`} />
        <ellipse cx="100" cy="110" rx="5.5" ry="4" fill={shade(skin, -0.1)} />
        <path d="M95 120 Q100 123.5 105 120" stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />

        {pick(config, "glasses") === "round" && (
          <g stroke="#1d1a1a" strokeWidth="3.5" fill="rgba(255,255,255,0.12)">
            <circle cx="80" cy="100" r="14" />
            <circle cx="120" cy="100" r="14" />
            <path d="M94 99 Q100 95 106 99" fill="none" />
          </g>
        )}
        {pick(config, "glasses") === "square" && (
          <g stroke="#1d1a1a" strokeWidth="3.5" fill="rgba(255,255,255,0.12)">
            <rect x="65" y="89" width="30" height="22" rx="7" />
            <rect x="105" y="89" width="30" height="22" rx="7" />
            <path d="M95 98 H105" fill="none" />
          </g>
        )}
      </g>
    </svg>
  );
}

type CurlsProps = {
  id: string;
  outline: string;
  clumps: Point[];
  hair: string;
  fill: string;
};

/** One hair mass: the outline, then rounded curl clumps clipped inside it. */
function Curls({ id, outline, clumps, hair, fill }: CurlsProps) {
  return (
    <>
      <clipPath id={id}>
        <path d={outline} />
      </clipPath>
      <path d={outline} fill={shade(hair, -0.15)} />
      <g clipPath={`url(#${id})`}>
        {clumps.map(([x, y], i) => (
          <g key={`${x}-${y}`} transform={`rotate(${(i * 37) % 60 - 30} ${x} ${y})`}>
            <ellipse cx={x} cy={y} rx="15" ry="12.5" fill={fill} stroke={shade(hair, -0.35)} strokeWidth="1.2" strokeOpacity="0.55" />
            {/* A small curl-shaped highlight */}
            <path d={`M${x - 6} ${y + 1} q2 -7 8 -5 q5 2 2 7`} stroke={shade(hair, 0.35)} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.5" />
          </g>
        ))}
      </g>
    </>
  );
}

type ClayProps = {
  id: string;
  color: string;
};

/** A soft radial gradient: light top-left, base color, darker edge, like light on a matte toy. */
function Clay({ id, color }: ClayProps) {
  return (
    <radialGradient id={id} cx="35%" cy="28%" r="85%">
      <stop offset="0" stopColor={shade(color, 0.3)} />
      <stop offset="0.5" stopColor={color} />
      <stop offset="1" stopColor={shade(color, -0.28)} />
    </radialGradient>
  );
}
