"use client";

import { BookImage } from "lucide-react";
import { useState } from "react";

/** Capa de livro com alternativa quando a imagem externa não carrega. */
export function Cover({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <div className={`grid place-items-center bg-salvia text-cinza ${className ?? ""}`} aria-hidden>
        <BookImage size={20} />
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={`object-cover ${className ?? ""}`} loading="lazy" onError={() => setFailed(true)} />;
}
