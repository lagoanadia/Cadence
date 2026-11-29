import { type Avatar, avatarSvg } from "@/features/avatar/drawn";

type Props = {
  avatar: Avatar;
  /** Pixel size; leave it out to fill the parent (with a size-* class). */
  size?: number;
  uid: string;
  view?: string;
  plain?: boolean;
  className?: string;
};

// A drawn avatar in a circle. The SVG is built only from whitelisted
// choices (features/avatar/drawn.ts), so it's safe to inline.
export function AvatarFace({ avatar, size, uid, view, plain = false, className = "" }: Props) {
  return (
    <span
      className={`block shrink-0 overflow-hidden rounded-full [&>svg]:block [&>svg]:size-full ${className}`}
      style={size ? { width: size, height: size } : undefined}
      dangerouslySetInnerHTML={{ __html: avatarSvg(avatar, uid, view, plain) }}
    />
  );
}
