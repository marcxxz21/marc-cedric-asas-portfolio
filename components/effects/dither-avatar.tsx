import Image from "next/image";

// Colour photo first, then it settles into a pixel-dithered portrait. Hover brings the colour back.
export function DitherAvatar({ src, dither, alt }: { src: string; dither: string; alt: string }) {
  return (
    <div className="dither-avatar relative size-40 overflow-hidden rounded-full bg-line sm:size-[200px]">
      <Image alt={alt} className="avatar-color size-full object-cover" height={400} priority src={src} width={400} />
      <Image
        alt=""
        aria-hidden="true"
        className="avatar-dither pixelated absolute inset-0 size-full object-cover"
        height={100}
        src={dither}
        unoptimized
        width={100}
      />
    </div>
  );
}
