import { type AvatarConfig, avatarKey, pick, shade } from "@/features/avatar/figure";

type Props = {
  config: AvatarConfig;
  className?: string;
  label?: string;
};

/**
 * The avatar as a soft "clay toy" figure, drawn with SVG shapes.
 * The 3D feel comes from radial gradients: a light spot at the top-left and a
 * darker edge, like light falling on a matte toy. It renders on the server, so
 * no JavaScript is sent for it.
 */
export function Avatar({ config, className = "", label = "Your avatar" }: Props) {
  const k = `av${avatarKey(config)}`;
  const skin = pick(config, "skin");
  const hair = pick(config, "hairColor");
  const top = pick(config, "top");
  const bottom = pick(config, "bottom");
  const shoes = pick(config, "shoes");
  const style = pick(config, "hairStyle");
  const isF = pick(config, "body") === "f";
  const ink = "#2a1d17";
  const g = (name: string) => `url(#${k}-${name})`;

  return (
    <svg viewBox="0 0 200 280" className={className} role="img" aria-label={label}>
      <defs>
        <Clay id={`${k}-skin`} color={skin} />
        <Clay id={`${k}-hair`} color={hair} />
        <Clay id={`${k}-top`} color={top} />
        <Clay id={`${k}-bottom`} color={bottom} />
        <Clay id={`${k}-shoes`} color={shoes} />
        <Clay id={`${k}-bag`} color="#c8743a" />
      </defs>

      {/* Ground shadow */}
      <ellipse cx="100" cy="266" rx="48" ry="7" fill="rgba(30,50,25,0.13)" />

      {/* Hair that falls BEHIND the head */}
      {style === "long" && <rect x="44" y="62" width="112" height="112" rx="40" fill={g("hair")} />}
      {style === "bob" && <rect x="44" y="60" width="112" height="78" rx="34" fill={g("hair")} />}
      {style === "curly" &&
        [
          [50, 120],
          [150, 120],
          [46, 100],
          [154, 100],
          [56, 138],
          [144, 138],
        ].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="15" fill={g("hair")} />)}

      {/* Legs and shoes */}
      <rect x="79" y="200" width="17" height="52" rx="8" fill={g("skin")} />
      <rect x="104" y="200" width="17" height="52" rx="8" fill={g("skin")} />
      <rect x="70" y="243" width="30" height="19" rx="9.5" fill={g("shoes")} />
      <rect x="100" y="243" width="30" height="19" rx="9.5" fill={g("shoes")} />
      <rect x="72" y="256" width="26" height="4" rx="2" fill={shade(shoes, -0.12)} />
      <rect x="102" y="256" width="26" height="4" rx="2" fill={shade(shoes, -0.12)} />

      {/* Bottoms */}
      {pick(config, "bottomStyle") === "shorts" && (
        <>
          <rect x="72" y="188" width="56" height="38" rx="12" fill={g("bottom")} />
          <rect x="99" y="208" width="2" height="18" fill={shade(bottom, -0.25)} />
        </>
      )}
      {pick(config, "bottomStyle") === "pants" && (
        <>
          <rect x="74" y="188" width="52" height="60" rx="12" fill={g("bottom")} />
          <rect x="99" y="210" width="2" height="38" fill={shade(bottom, -0.25)} />
        </>
      )}
      {pick(config, "bottomStyle") === "skirt" && <path d="M76 188 H124 L138 228 Q100 238 62 228 Z" fill={g("bottom")} />}

      {/* Arms (behind the torso) */}
      <rect x="52" y="150" width="17" height="56" rx="8.5" fill={g("skin")} />
      <rect x="131" y="150" width="17" height="56" rx="8.5" fill={g("skin")} />

      {/* Torso and sleeves */}
      <rect x={isF ? 68 : 64} y="136" width={isF ? 64 : 72} height="64" rx="20" fill={g("top")} />
      <rect x="50" y="140" width="24" height="28" rx="11" fill={g("top")} />
      <rect x="126" y="140" width="24" height="28" rx="11" fill={g("top")} />
      <rect x="92" y="128" width="16" height="12" rx="5" fill={shade(skin, -0.08)} />

      {/* Cross-body bag */}
      {pick(config, "accessory") === "bag" && (
        <>
          <path d="M80 140 L132 186" stroke="#a85a28" strokeWidth="5" strokeLinecap="round" />
          <rect x="118" y="178" width="30" height="26" rx="8" fill={g("bag")} />
          <path d="M118 186 Q133 194 148 186" stroke={shade("#c8743a", -0.25)} strokeWidth="2" fill="none" />
        </>
      )}

      {/* Ears and head */}
      <circle cx="47" cy="96" r="11" fill={g("skin")} />
      <circle cx="153" cy="96" r="11" fill={g("skin")} />
      <circle cx="100" cy="88" r="54" fill={g("skin")} />

      {/* Hair on top of the head */}
      {style === "bob" ? (
        <path d="M46 98 C44 38 156 38 154 98 L148 98 C146 80 138 70 126 68 L74 68 C62 70 54 80 52 98 Z" fill={g("hair")} />
      ) : (
        <path d="M46 92 C44 40 156 40 154 92 C148 74 128 62 112 64 C104 56 92 58 86 66 C70 64 52 74 46 92 Z" fill={g("hair")} />
      )}
      {style === "curly" &&
        [-160, -135, -110, -85, -60, -35, -15].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return <circle key={deg} cx={100 + Math.cos(rad) * 48} cy={86 + Math.sin(rad) * 46} r="15" fill={g("hair")} />;
        })}
      {style === "bun" && <circle cx="100" cy="30" r="17" fill={g("hair")} />}

      {/* Face */}
      <path d="M72 84 Q80 79 88 84" stroke={shade(hair, -0.1)} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M112 84 Q120 79 128 84" stroke={shade(hair, -0.1)} strokeWidth="3" fill="none" strokeLinecap="round" />
      {pick(config, "eyes") === "round" &&
        [80, 120].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy="99" rx="5.5" ry="6.5" fill={ink} />
            <circle cx={cx - 1.8} cy="96.5" r="1.8" fill="#fff" />
          </g>
        ))}
      {pick(config, "eyes") === "happy" &&
        [80, 120].map((cx) => <path key={cx} d={`M${cx - 7} 101 Q${cx} 92 ${cx + 7} 101`} stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />)}
      {pick(config, "eyes") === "sleepy" &&
        [80, 120].map((cx) => <path key={cx} d={`M${cx - 7} 98 Q${cx} 104 ${cx + 7} 98`} stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />)}
      {isF && (
        <>
          <path d="M73 95 L69 92" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M127 95 L131 92" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      <ellipse cx="68" cy="112" rx="9" ry="5" fill="#ff8f7a" opacity="0.4" />
      <ellipse cx="132" cy="112" rx="9" ry="5" fill="#ff8f7a" opacity="0.4" />
      <ellipse cx="100" cy="108" rx="5" ry="3.8" fill={shade(skin, -0.1)} />
      <path d="M94 118 Q100 122.5 106 118" stroke={ink} strokeWidth="2.8" fill="none" strokeLinecap="round" />

      {/* Glasses */}
      {pick(config, "glasses") === "round" && (
        <g stroke="#1d1a1a" strokeWidth="3.5" fill="rgba(255,255,255,0.12)">
          <circle cx="80" cy="99" r="14" />
          <circle cx="120" cy="99" r="14" />
          <path d="M94 98 Q100 94 106 98" fill="none" />
        </g>
      )}
      {pick(config, "glasses") === "square" && (
        <g stroke="#1d1a1a" strokeWidth="3.5" fill="rgba(255,255,255,0.12)">
          <rect x="65" y="88" width="30" height="22" rx="6" />
          <rect x="105" y="88" width="30" height="22" rx="6" />
          <path d="M95 97 H105" fill="none" />
        </g>
      )}
    </svg>
  );
}

type ClayProps = {
  id: string;
  color: string;
};

/** A soft radial gradient: light top-left, base color, slightly darker edge. */
function Clay({ id, color }: ClayProps) {
  return (
    <radialGradient id={id} cx="35%" cy="28%" r="80%">
      <stop offset="0" stopColor={shade(color, 0.32)} />
      <stop offset="0.55" stopColor={color} />
      <stop offset="1" stopColor={shade(color, -0.22)} />
    </radialGradient>
  );
}
