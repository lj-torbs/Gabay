"use client";

import React from "react";
import { colorsFor, fontStyle, paperStyle } from "@/lib/letter-design";
import { photoUrl } from "@/lib/photos";
import type { LetterItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  letter: LetterItem;
  monthText: string;
  /** Provide to make the text editable right on the paper. */
  onChange?: (patch: Partial<LetterItem>) => void;
  onRemovePhoto?: (id: string) => void;
  onCaption?: (id: string, caption: string) => void;
}

const BARE = "w-full bg-transparent border-0 p-0 focus:outline-none placeholder:text-current placeholder:opacity-40";

/** The letter as she would see it; the same layout serves writing and reading. */
export function LetterPaper({ letter, monthText, onChange, onRemovePhoto, onCaption }: Props) {
  const { design, photos } = letter;
  const { accent } = colorsFor(design);
  const font = fontStyle(design);
  const align = design.align === "center" ? "text-center" : "text-left";
  const text: React.CSSProperties = { fontFamily: font.family, fontSize: font.size, lineHeight: 1.6 };
  const greeting = letter.to ? `Dear ${letter.to},` : "My love,";

  return (
    <div style={paperStyle(design)} className={cn("rounded-xl shadow-md px-6 py-8 sm:px-12 sm:py-12 flex flex-col gap-5", align)}>
      <header className="flex flex-col gap-2">
        {design.stickers.length > 0 && (
          <p aria-hidden="true" className="text-3xl tracking-widest text-center">{design.stickers.join(" ")}</p>
        )}
        <p className="font-label text-label-md uppercase tracking-[0.2em]" style={{ color: accent }}>{monthText}</p>
        {onChange ? (
          <input
            aria-label="Letter title"
            maxLength={300}
            value={letter.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="A title, if you like"
            className={cn(BARE, align, "text-3xl font-bold")}
            style={{ fontFamily: font.family }}
          />
        ) : (
          letter.title && <h2 className="text-3xl font-bold" style={{ fontFamily: font.family }}>{letter.title}</h2>
        )}
      </header>

      {onChange ? (
        <textarea
          aria-label="Letter"
          maxLength={100000}
          value={letter.body}
          onChange={(e) => onChange({ body: e.target.value })}
          placeholder={greeting}
          rows={10}
          // Grows with the text where the browser supports it.
          className={cn(BARE, align, "resize-y [field-sizing:content] min-h-64")}
          style={text}
        />
      ) : (
        <p className="whitespace-pre-wrap break-words" style={text}>{letter.body}</p>
      )}

      {photos.length > 0 && (
        <ul className={cn("grid gap-5", photos.length === 1 ? "grid-cols-1 max-w-md mx-auto w-full" : "grid-cols-1 sm:grid-cols-2")}>
          {photos.map((p, i) => (
            <li
              key={p.id}
              className={cn(
                "relative text-center",
                design.frame === "polaroid" && "bg-white text-neutral-800 p-3 shadow-lg",
                design.frame === "polaroid" && (i % 2 ? "rotate-1" : "-rotate-1")
              )}
            >
              {/* Private, per-user bytes: next/image can't fetch them with the session. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(p.id)}
                alt={p.caption || "Photo in this letter"}
                className={cn("w-full h-auto", design.frame === "rounded" && "rounded-2xl shadow-lg")}
              />
              {onCaption ? (
                <input
                  aria-label="Photo caption"
                  maxLength={200}
                  value={p.caption}
                  onChange={(e) => onCaption(p.id, e.target.value)}
                  placeholder="Add a caption"
                  className={cn(BARE, "text-center mt-2")}
                  style={{ fontFamily: font.family, fontSize: font.size - 3 }}
                />
              ) : (
                p.caption && <p className="mt-2" style={{ fontFamily: font.family, fontSize: font.size - 3 }}>{p.caption}</p>
              )}
              {onRemovePhoto && (
                <button
                  type="button"
                  onClick={() => onRemovePhoto(p.id)}
                  aria-label="Remove photo"
                  className="absolute top-1 right-1 w-8 h-8 grid place-items-center rounded-full bg-black/60 text-white"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-body-md">close</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {onChange ? (
        <input
          aria-label="Sign-off"
          maxLength={200}
          value={letter.signoff}
          onChange={(e) => onChange({ signoff: e.target.value })}
          placeholder="Love always, ..."
          className={cn(BARE, "text-right")}
          style={text}
        />
      ) : (
        letter.signoff && <p className="text-right" style={text}>{letter.signoff}</p>
      )}
    </div>
  );
}
