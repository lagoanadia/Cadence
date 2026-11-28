import { type AvatarConfig, buildSprite, HEIGHT, WIDTH } from "@/features/avatar/sprite";

type Props = {
  config: AvatarConfig;
  className?: string;
  label?: string;
};

/**
 * Draws the pixel avatar as an SVG: one tiny square per pixel.
 * SVG scales to any size and stays sharp, and it renders on the server,
 * so there's no JavaScript for it in the browser.
 */
export function Avatar({ config, className = "", label = "Your avatar" }: Props) {
  const grid = buildSprite(config);
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={`pixelated ${className}`} role="img" aria-label={label}>
      {grid.map((row, y) =>
        row.map((color, x) => (color ? <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={color} /> : null)),
      )}
    </svg>
  );
}
