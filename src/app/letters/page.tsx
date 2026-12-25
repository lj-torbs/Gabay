"use client";

import React, { useRef, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { LetterPaper } from "@/components/letters/LetterPaper";
import { Modal } from "@/components/Modal";
import { PageHero } from "@/components/PageHero";
import { FONTS, FRAMES, PATTERNS, STICKERS, THEMES, colorsFor, paperStyle } from "@/lib/letter-design";
import { deletePhoto, photoUrl, uploadPhoto } from "@/lib/photos";
import { useGabay } from "@/lib/store";
import type { LetterDesign } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_PHOTOS_PER_LETTER = 24;

/** This month in the device's time zone, "YYYY-MM". */
function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m) return "No month";
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

const subscribeNever = () => () => {};

const PANEL =
  "bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-sm";
const FIELD =
  "w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary";
const PRIMARY =
  "inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-50";
const SECONDARY =
  "inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors";
const MUTED = "text-light-on-surface-variant dark:text-dark-on-surface-variant";

const Icon = ({ name }: { name: string }) => (
  <span aria-hidden="true" className="material-symbols-outlined text-title-md">{name}</span>
);

function Choices<T extends string>({ label, options, value, onPick }: { label: string; options: [T, string][]; value: string; onPick: (v: T) => void }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className={cn("font-label text-label-md mb-1.5", MUTED)}>{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onPick(key)}
            className={cn(
              "px-2.5 py-1 rounded-full font-label text-label-sm border",
              value === key
                ? "border-light-primary dark:border-dark-primary bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                : "border-light-outline-variant dark:border-dark-outline-variant"
            )}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const entries = <K extends string>(o: Record<K, string>) => Object.entries(o) as [K, string][];

export default function LettersPage() {
  const { state, showToast, createLetter, updateLetter, addLetterPhoto, deleteLetter } = useGabay();
  const [openId, setOpenId] = useState("");
  const [reading, setReading] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [uploading, setUploading] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  // Empty while prerendering: the date is only known in the browser.
  const thisMonth = useSyncExternalStore(subscribeNever, currentMonth, () => "");

  const letters = [...state.letters].sort((a, b) => b.month.localeCompare(a.month));
  const active = letters.find((l) => l.id === openId) ?? null;
  const thisMonthLetter = letters.find((l) => l.month === thisMonth);
  const given = letters.filter((l) => l.given).length;
  const photoCount = letters.reduce((n, l) => n + l.photos.length, 0);

  const write = () => setOpenId(createLetter(currentMonth()));
  const design = (patch: Partial<LetterDesign>) => active && updateLetter(active.id, { design: { ...active.design, ...patch } });

  const addPhotos = async (files: FileList | File[]) => {
    if (!active) return;
    const id = active.id;
    const room = MAX_PHOTOS_PER_LETTER - active.photos.length;
    const picked = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (picked.length > room) showToast({ message: `A letter holds up to ${MAX_PHOTOS_PER_LETTER} photos.`, variant: "info" });
    const batch = picked.slice(0, Math.max(0, room));
    setUploading((n) => n + batch.length);
    for (const file of batch) {
      try {
        addLetterPhoto(id, { id: await uploadPhoto(file), caption: "" });
      } catch (err) {
        showToast({ message: err instanceof Error ? err.message : "The upload failed.", variant: "error" });
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const removeLetter = () => {
    if (!active) return;
    active.photos.forEach((p) => deletePhoto(p.id));
    deleteLetter(active.id);
    setOpenId("");
    setConfirmingDelete(false);
  };

  return (
    <AppShell>
      {!active ? (
        <>
          <PageHero
            ariaLabel="Letters overview"
            label="Our letters"
            value={letters.length}
            pills={[
              { text: `${given} given`, tone: "neutral" },
              { text: `${photoCount} ${photoCount === 1 ? "photo" : "photos"}`, tone: "neutral" },
              thisMonthLetter
                ? { text: thisMonthLetter.given ? "This month's is given" : "This month's is a draft", tone: thisMonthLetter.given ? "good" : "warn" }
                : { text: "Nothing for this month yet", tone: "warn" },
            ]}
            className="py-gutter-lg"
          />

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h1 className="font-headline text-headline-md">Letter collection</h1>
            <div className="flex gap-gutter-sm">
              {thisMonthLetter && (
                <button type="button" className={SECONDARY} onClick={() => setOpenId(thisMonthLetter.id)}>
                  Open this month&apos;s
                </button>
              )}
              <button type="button" className={PRIMARY} onClick={write}>
                <Icon name="add" /> New letter
              </button>
            </div>
          </div>

          {letters.length === 0 ? (
            <div className={cn(PANEL, "p-gutter-xl py-16 flex flex-col items-center gap-gutter-base text-center")}>
              <p className={cn("font-body text-body-md max-w-sm", MUTED)}>
                One letter a month, with your own colors and photos. Start with this month&apos;s.
              </p>
              <button type="button" className={PRIMARY} onClick={write}>Write your first letter</button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
              {letters.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(l.id)}
                    style={paperStyle(l.design)}
                    className="w-full h-72 rounded-xl shadow-md overflow-hidden flex flex-col text-left transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.99]"
                  >
                    {l.photos[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoUrl(l.photos[0].id)} alt="" loading="lazy" className="w-full h-36 object-cover shrink-0" />
                    )}
                    <span className="flex-1 min-h-0 w-full flex flex-col gap-1 p-gutter-lg">
                      <span className="shrink-0 flex justify-between gap-2 font-label text-label-sm uppercase tracking-wider" style={{ color: colorsFor(l.design).accent }}>
                        <span>{monthLabel(l.month)}</span>
                        <span>{l.given ? "Given" : "Draft"}</span>
                      </span>
                      <span className="shrink-0 font-title text-title-lg truncate">{l.title || "Untitled letter"}</span>
                      <span className={cn("min-h-0 font-body text-body-sm opacity-80", l.photos[0] ? "line-clamp-1" : "line-clamp-4")}>{l.body || "Nothing written yet."}</span>
                      {l.design.stickers.length > 0 && <span aria-hidden="true" className="shrink-0 mt-auto text-xl">{l.design.stickers.join(" ")}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <button type="button" className={SECONDARY} onClick={() => setOpenId("")}>
              <Icon name="arrow_back" /> All letters
            </button>
            <div className="flex flex-wrap gap-gutter-sm">
              <button type="button" className={SECONDARY} onClick={() => setReading(true)}>
                <Icon name="visibility" /> Read view
              </button>
              <button type="button" className={PRIMARY} onClick={() => fileRef.current?.click()} disabled={uploading > 0}>
                <Icon name="add_photo_alternate" /> {uploading > 0 ? `Uploading ${uploading}...` : "Add photos"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                aria-label="Choose photos"
                onChange={(e) => {
                  if (e.target.files) void addPhotos(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            <div
              className="lg:col-span-8"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void addPhotos(e.dataTransfer.files);
              }}
            >
              <LetterPaper
                letter={active}
                monthText={monthLabel(active.month)}
                onChange={(patch) => updateLetter(active.id, patch)}
                onCaption={(photoId, caption) =>
                  updateLetter(active.id, { photos: active.photos.map((p) => (p.id === photoId ? { ...p, caption } : p)) })
                }
                onRemovePhoto={(photoId) => {
                  updateLetter(active.id, { photos: active.photos.filter((p) => p.id !== photoId) });
                  deletePhoto(photoId);
                }}
              />
            </div>

            <aside className={cn(PANEL, "lg:col-span-4 p-gutter-lg flex flex-col gap-gutter-lg")}>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className={cn("flex flex-col gap-1 font-label text-label-md", MUTED)}>
                  Month
                  <input type="month" value={active.month} onChange={(e) => e.target.value && updateLetter(active.id, { month: e.target.value })} className={FIELD} />
                </label>
                <label className={cn("flex flex-col gap-1 font-label text-label-md", MUTED)}>
                  To
                  <input type="text" maxLength={120} value={active.to} onChange={(e) => updateLetter(active.id, { to: e.target.value })} placeholder="Her name" className={FIELD} />
                </label>
              </div>

              <fieldset>
                <legend className={cn("font-label text-label-md mb-1.5", MUTED)}>Design</legend>
                <div className="grid grid-cols-4 gap-2">
                  {Object.entries(THEMES).map(([key, t]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active.design.theme === key}
                      onClick={() => design({ theme: key, paper: "", ink: "" })}
                      style={{ backgroundColor: t.paper, color: t.ink }}
                      className={cn("h-14 rounded-md border font-label text-label-sm", active.design.theme === key ? "border-2 border-light-primary dark:border-dark-primary" : "border-black/10")}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="flex items-center gap-gutter-lg font-label text-label-md">
                <label className="flex items-center gap-2">
                  <input type="color" value={colorsFor(active.design).paper} onChange={(e) => design({ paper: e.target.value })} />
                  Paper
                </label>
                <label className="flex items-center gap-2">
                  <input type="color" value={colorsFor(active.design).ink} onChange={(e) => design({ ink: e.target.value })} />
                  Ink
                </label>
              </div>

              <Choices label="Lettering" options={Object.entries(FONTS).map(([k, f]) => [k, f.label] as [string, string])} value={active.design.font} onPick={(font) => design({ font })} />
              <Choices label="Background" options={entries(PATTERNS)} value={active.design.pattern} onPick={(pattern) => design({ pattern })} />
              <Choices label="Photo style" options={entries(FRAMES)} value={active.design.frame} onPick={(frame) => design({ frame })} />
              <Choices label="Alignment" options={[["left", "Left"], ["center", "Centered"]]} value={active.design.align} onPick={(align) => design({ align })} />

              <fieldset>
                <legend className={cn("font-label text-label-md mb-1.5", MUTED)}>Stickers</legend>
                <div className="flex flex-wrap gap-1">
                  {STICKERS.map((s) => {
                    const on = active.design.stickers.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={on}
                        aria-label={`Sticker ${s}`}
                        onClick={() => design({ stickers: on ? active.design.stickers.filter((x) => x !== s) : [...active.design.stickers, s].slice(-8) })}
                        className={cn("w-9 h-9 rounded-md text-xl", on && "bg-light-primary-container dark:bg-dark-primary-container")}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-base border-t border-light-outline-variant dark:border-dark-outline-variant">
                <label className="flex items-center gap-2 font-body text-body-md cursor-pointer">
                  <input type="checkbox" checked={active.given} onChange={(e) => updateLetter(active.id, { given: e.target.checked })} />
                  I&apos;ve given her this
                </label>
                <button type="button" onClick={() => setConfirmingDelete(true)} className="px-gutter-sm py-1 rounded font-label text-label-md hover:bg-danger-soft hover:text-on-danger-soft">
                  Delete
                </button>
              </div>
            </aside>
          </section>
        </>
      )}

      <Modal open={reading && !!active} onClose={() => setReading(false)} title="Read view" maxWidthClass="max-w-2xl">
        {active && <LetterPaper letter={active} monthText={monthLabel(active.month)} />}
      </Modal>

      <Modal
        open={confirmingDelete && !!active}
        onClose={() => setConfirmingDelete(false)}
        title="Delete this letter?"
        description={active ? `The ${monthLabel(active.month)} letter and its photos will be removed for good.` : undefined}
      >
        <div className="flex justify-end gap-gutter-sm">
          <button type="button" onClick={() => setConfirmingDelete(false)} className={SECONDARY}>Keep it</button>
          <button type="button" onClick={removeLetter} className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md">
            Delete
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
