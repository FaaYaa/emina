import Image from "next/image";

interface ProfileAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
}

export default function ProfileAvatar({
  src,
  name,
  size = 40,
  className = "",
}: ProfileAvatarProps) {
  const initial = (name || "?").charAt(0).toUpperCase();

  if (src) {
    return (
      <Image
        src={src}
        alt={name || "Profil"}
        width={size}
        height={size}
        unoptimized
        className={`rounded-full object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`rounded-full bg-sky/20 text-navy/60 font-bold flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initial}
    </div>
  );
}
