import Image from "next/image";
import { gallery } from "@/lib/portfolio-data";

export function GalleryStrip() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {gallery.map((item) => (
        <figure className={`group ${item.wide ? "sm:col-span-2" : ""}`} key={item.title}>
          <div className={`relative ${item.wide ? "aspect-[3/2]" : "aspect-[4/3]"} overflow-hidden rounded-xl border border-line bg-raised`}>
            <Image
              alt={item.title}
              className="object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
              fill
              sizes={item.wide ? "(min-width: 640px) 600px, 100vw" : "(min-width: 640px) 290px, 100vw"}
              src={item.image}
              style={{ objectPosition: item.position }}
            />
          </div>
        </figure>
      ))}
    </div>
  );
}
