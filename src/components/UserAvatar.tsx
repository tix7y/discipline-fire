"use client";

interface UserAvatarProps {
  name: string;
  photoUrl?: string;
  size?: "sm" | "md" | "lg";
  ringClassName?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-9 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-xl",
} as const;

export function UserAvatar({
  name,
  photoUrl,
  size = "md",
  ringClassName = "border-white/10",
}: UserAvatarProps) {
  const sizeClass = SIZE_CLASSES[size];

  if (photoUrl) {
    return (
      // Telegram avatar URLs come from dynamic Telegram CDN hosts
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full border ${ringClassName} object-cover`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border ${ringClassName} bg-orange-500/10 font-bold text-orange-400`}
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
