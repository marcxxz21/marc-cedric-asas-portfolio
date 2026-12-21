"use client";

import Image from "next/image";
import { useState } from "react";

type Photo = { src: string; alt: string; position: string };

// Order of slots around the front card: right, left, right, left...
function slotFor(offset: number) {
  if (offset === 0) return 0;
  return offset % 2 === 1 ? (offset + 1) / 2 : -offset / 2;
}

// A fanned stack of photos. Click it to send the front photo to the back.
export function PhotoStack({ photos }: { photos: Photo[] }) {
  const [front, setFront] = useState(0);
  const count = photos.length;
  const next = () => setFront((value) => (value + 1) % count);
  const previous = () => setFront((value) => (value - 1 + count) % count);

  return (
    <div>
      <div
        aria-label="Photos"
        className="photo-stack relative mx-auto h-[300px] w-full sm:h-[380px]"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") next();
          if (event.key === "ArrowLeft") previous();
        }}
        role="group"
      >
        {photos.map((photo, index) => {
          const slot = slotFor((index - front + count) % count);
          const distance = Math.abs(slot);
          const isFront = slot === 0;
          return (
            <button
              aria-label={`Photo ${index + 1} of ${count}${isFront ? ", showing" : ""}`}
              className="stack-card absolute left-1/2 top-1/2 overflow-hidden rounded-2xl border-[5px] border-raised bg-line shadow-[0_22px_45px_-24px_rgba(0,0,0,0.55)]"
              key={photo.src}
              onClick={next}
              style={{
                zIndex: 20 - distance * 2 + (slot > 0 ? 1 : 0),
                transform: `translate(-50%, -50%) translateX(calc(${slot} * var(--fan))) translateY(${distance * 8}px) rotate(${slot * 5}deg) scale(${1 - distance * 0.07})`,
                filter: isFront ? "none" : `brightness(${1 - distance * 0.06})`
              }}
              tabIndex={isFront ? 0 : -1}
              type="button"
            >
              <Image
                alt={photo.alt}
                className="size-full object-cover"
                draggable={false}
                fill
                priority={index < 2}
                sizes="260px"
                src={photo.src}
                style={{ objectPosition: photo.position }}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-1.5">
        {photos.map((photo, index) => (
          <button
            aria-label={`Show photo ${index + 1}`}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === front ? "w-5 bg-ink" : "w-1.5 bg-ink/20 hover:bg-ink/40"
            }`}
            key={photo.src}
            onClick={() => setFront(index)}
            type="button"
          />
        ))}
      </div>
      <p className="mt-3 text-center text-[13px] text-faint">Click the stack to shuffle</p>
    </div>
  );
}
