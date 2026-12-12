"use client";

import React, { useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PageHero } from "@/components/PageHero";
import { Select } from "@/components/Select";
import { useGabay } from "@/lib/store";
import type { NoteFontStyle, NoteTextSize } from "@/lib/types";
import { cn } from "@/lib/utils";

const FONT_CLASS_MAP: Record<NoteFontStyle, string> = {
  Inter: "font-body",
  Serif: "font-serif",
  Mono: "font-mono",
};

const SIZE_CLASS_MAP: Record<NoteTextSize, string> = {
  "15px": "text-[15px] leading-relaxed",
  "18px": "text-[18px] leading-relaxed",
  "22px": "text-[22px] leading-relaxed",
};

export default function NotesPage() {
  const {
    state,
    createNote,
    updateNote,
    toggleNotePin,
    archiveNote,
    toggleNoteChecklist,
    addNoteChecklistItem,
    deleteNoteChecklistItem,
  } = useGabay();

  const [selectedId, setSelectedId] = useState<string>("n1");
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState("All");
  const [checklistText, setChecklistText] = useState("");
  const [checklistError, setChecklistError] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.notes
      .filter((n) => {
        if (n.archived) return false;
        if (folderFilter !== "All" && n.folder !== folderFilter) return false;
        if (
          q &&
          !n.title.toLowerCase().includes(q) &&
          !n.body.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [state.notes, search, folderFilter]);

  const activeNote =
    state.notes.find((n) => n.id === selectedId && !n.archived) ??
    filteredNotes[0] ??
    null;

  const activeFontStyle: NoteFontStyle = activeNote?.fontStyle ?? "Inter";
  const activeTextSize: NoteTextSize = activeNote?.textSize ?? "15px";

  const handleCreateNote = () => {
    const id = createNote(folderFilter === "All" ? "Personal" : folderFilter);
    setSelectedId(id);
    setChecklistError("");
  };

  const applyBodyTransform = (
    transform: (
      value: string,
      start: number,
      end: number
    ) => { nextValue: string; nextStart: number; nextEnd: number }
  ) => {
    if (!activeNote) return;
    const el = bodyRef.current;
    const start = el ? el.selectionStart : activeNote.body.length;
    const end = el ? el.selectionEnd : activeNote.body.length;
    const { nextValue, nextStart, nextEnd } = transform(
      activeNote.body,
      start,
      end
    );
    updateNote(activeNote.id, { body: nextValue });
    requestAnimationFrame(() => {
      if (bodyRef.current) {
        bodyRef.current.focus();
        bodyRef.current.setSelectionRange(nextStart, nextEnd);
      }
    });
  };

  const wrapSelection = (marker: string, placeholder: string) => {
    applyBodyTransform((val, start, end) => {
      const selected = val.slice(start, end);
      const inner = selected || placeholder;
      const inserted = `${marker}${inner}${marker}`;
      const nextValue = val.slice(0, start) + inserted + val.slice(end);
      const innerStart = start + marker.length;
      const innerEnd = innerStart + inner.length;
      return { nextValue, nextStart: innerStart, nextEnd: innerEnd };
    });
  };

  const insertLinePrefix = (prefix: string) => {
    applyBodyTransform((val, start, end) => {
      const selected = val.slice(start, end);
      if (selected.includes("\n")) {
        const lines = selected
          .split("\n")
          .map((line, idx) => {
            const p = prefix === "1. " ? `${idx + 1}. ` : prefix;
            return line.startsWith(p) ? line : `${p}${line}`;
          })
          .join("\n");
        const nextValue = val.slice(0, start) + lines + val.slice(end);
        return {
          nextValue,
          nextStart: start,
          nextEnd: start + lines.length,
        };
      }
      const needsNewline = start > 0 && val[start - 1] !== "\n";
      const lead = needsNewline ? "\n" : "";
      const text = selected || "";
      const inserted = `${lead}${prefix}${text}`;
      const nextValue = val.slice(0, start) + inserted + val.slice(end);
      const cursor = start + inserted.length;
      return { nextValue, nextStart: cursor, nextEnd: cursor };
    });
  };

  const handleToolbarChecklist = () => {
    if (!activeNote) return;
    const text = checklistText.trim() || "New checklist item";
    addNoteChecklistItem(activeNote.id, text);
    setChecklistText("");
    setChecklistError("");
  };

  const handleChecklistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote) return;
    const clean = checklistText.trim();
    if (!clean) {
      setChecklistError("Please enter a checklist item before adding.");
      return;
    }
    addNoteChecklistItem(activeNote.id, clean);
    setChecklistText("");
    setChecklistError("");
  };

  const liveNotes = state.notes.filter((n) => !n.archived);
  const pinnedNotes = liveNotes.filter((n) => n.pinned).length;
  const folderCount = new Set(liveNotes.map((n) => n.folder)).size;

  return (
    <AppShell>
      <PageHero
        ariaLabel="Notes overview"
        label="Notes"
        value={liveNotes.length}
        pills={[
          { text: `${pinnedNotes} pinned`, tone: "neutral" },
          { text: `${folderCount} ${folderCount === 1 ? "folder" : "folders"}`, tone: "neutral" },
        ]}
        className="py-gutter-lg"
      />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch min-h-[720px]">
        {/* Left Pane: Search, Folders, Notes List */}
        <aside className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-base">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Notes
            </h1>
            <button
              type="button"
              onClick={handleCreateNote}
              className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              + New note
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="notes-search" className="sr-only">
              Search notes
            </label>
            <input
              id="notes-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by folder">
            {["All", "Work", "Travel", "Personal"].map((folder) => (
              <button
                key={folder}
                type="button"
                aria-pressed={folderFilter === folder}
                onClick={() => setFolderFilter(folder)}
                className={cn(
                  "px-2.5 py-0.5 rounded-full font-label text-label-sm transition-all duration-150 ease-out active:scale-[0.98]",
                  folderFilter === folder
                    ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                    : "bg-module-notes-soft text-on-module-notes-soft hover:opacity-90"
                )}
              >
                {folder}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-sm overflow-y-auto">
            {filteredNotes.length === 0 ? (
              <p className="py-gutter-base text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No matching notes.
              </p>
            ) : (
              filteredNotes.map((note) => {
                const selected = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(note.id);
                      setChecklistError("");
                    }}
                    aria-pressed={selected}
                    className={cn(
                      "text-left p-gutter-md rounded-md transition-all duration-150 ease-out active:scale-[0.99]",
                      selected
                        ? "bg-light-primary-container/40 dark:bg-dark-primary-container/30 border border-light-primary dark:border-dark-primary"
                        : "bg-light-surface-container-low dark:bg-dark-surface-container border border-transparent hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {note.title || "Untitled note"}
                      </span>
                      {note.pinned && (
                        <span
                          className="material-symbols-outlined text-body-md text-light-primary dark:text-dark-primary shrink-0"
                          aria-label="Pinned"
                        >
                          push_pin
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 line-clamp-2">
                      {note.body || "Empty note"}
                    </p>
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 inline-block">
                      {note.date} · {note.folder}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Rich Text & Markdown Editor */}
        <article className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-sm flex flex-col">
          {activeNote ? (
            <>
              <header className="p-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <label htmlFor="note-font-family" className="sr-only">
                    Font family
                  </label>
                  <Select
                    id="note-font-family"
                    value={activeFontStyle}
                    onChange={(e) =>
                      updateNote(activeNote.id, {
                        fontStyle: e.target.value as NoteFontStyle,
                      })
                    }
                    className="px-2 py-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
                  >
                    <option value="Inter">Inter</option>
                    <option value="Serif">Serif</option>
                    <option value="Mono">Mono</option>
                  </Select>

                  <label htmlFor="note-text-size" className="sr-only">
                    Text size
                  </label>
                  <Select
                    id="note-text-size"
                    value={activeTextSize}
                    onChange={(e) =>
                      updateNote(activeNote.id, {
                        textSize: e.target.value as NoteTextSize,
                      })
                    }
                    className="px-2 py-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
                  >
                    <option value="15px">15px</option>
                    <option value="18px">18px</option>
                    <option value="22px">22px</option>
                  </Select>

                  <button
                    type="button"
                    onClick={() => wrapSelection("**", "bold text")}
                    aria-label="Bold (**text**)"
                    title="Bold (**text**)"
                    className="p-1.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant transition-all duration-150 ease-out active:scale-[0.95]"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      format_bold
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => wrapSelection("*", "italic text")}
                    aria-label="Italic (*text*)"
                    title="Italic (*text*)"
                    className="p-1.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant transition-all duration-150 ease-out active:scale-[0.95]"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      format_italic
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => insertLinePrefix("- ")}
                    aria-label="Insert bullet list (- )"
                    title="Bullet list (- )"
                    className="p-1.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant transition-all duration-150 ease-out active:scale-[0.95]"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      format_list_bulleted
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => insertLinePrefix("1. ")}
                    aria-label="Insert numbered list (1. )"
                    title="Numbered list (1. )"
                    className="p-1.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant transition-all duration-150 ease-out active:scale-[0.95]"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      format_list_numbered
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToolbarChecklist}
                    aria-label="Add checklist item"
                    title="Add checklist item"
                    className="p-1.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant transition-all duration-150 ease-out active:scale-[0.95]"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      checklist
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="note-folder" className="sr-only">
                    Note folder
                  </label>
                  <Select
                    id="note-folder"
                    value={activeNote.folder}
                    onChange={(e) =>
                      updateNote(activeNote.id, { folder: e.target.value })
                    }
                    className="px-2 py-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
                  >
                    <option value="Personal">Personal</option>
                    <option value="Work">Work</option>
                    <option value="Travel">Travel</option>
                  </Select>

                  <button
                    type="button"
                    onClick={() => toggleNotePin(activeNote.id)}
                    aria-label={activeNote.pinned ? "Unpin note" : "Pin note"}
                    aria-pressed={activeNote.pinned}
                    title={activeNote.pinned ? "Unpin note" : "Pin note"}
                    className={cn(
                      "p-1.5 rounded transition-all duration-150 ease-out active:scale-[0.95]",
                      activeNote.pinned
                        ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    )}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      push_pin
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => archiveNote(activeNote.id)}
                    aria-label="Archive note"
                    title="Archive note"
                    className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.95]"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      archive
                    </span>
                  </button>
                </div>
              </header>

              <div className="p-gutter-xl flex-1 flex flex-col gap-gutter-base max-w-prose w-full">
                <div className="flex flex-col gap-1">
                  <label htmlFor="note-title" className="sr-only">
                    Note title
                  </label>
                  <input
                    id="note-title"
                    type="text"
                    value={activeNote.title}
                    onChange={(e) =>
                      updateNote(activeNote.id, { title: e.target.value })
                    }
                    placeholder="Note title"
                    className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface bg-transparent border-0 focus:outline-none p-0"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="note-body" className="sr-only">
                    Note body
                  </label>
                  <textarea
                    id="note-body"
                    ref={bodyRef}
                    rows={8}
                    value={activeNote.body}
                    onChange={(e) =>
                      updateNote(activeNote.id, { body: e.target.value })
                    }
                    placeholder="Start writing..."
                    className={cn(
                      "text-light-on-surface dark:text-dark-on-surface bg-transparent border-0 focus:outline-none p-0 resize-y transition-colors duration-150 ease-out",
                      FONT_CLASS_MAP[activeFontStyle],
                      SIZE_CLASS_MAP[activeTextSize]
                    )}
                  />
                </div>

                <div className="flex flex-col gap-gutter-sm pt-gutter-base border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Checklist
                  </h2>

                  {activeNote.checklist.length > 0 && (
                    <ul className="flex flex-col gap-gutter-xs">
                      {activeNote.checklist.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-gutter-sm"
                        >
                          <label className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={item.done}
                              onChange={() =>
                                toggleNoteChecklist(activeNote.id, item.id)
                              }
                              className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary transition-colors duration-150 ease-out"
                            />
                            <span
                              className={cn(
                                "transition-colors duration-150 ease-out",
                                item.done &&
                                  "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                              )}
                            >
                              {item.text}
                            </span>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              deleteNoteChecklistItem(activeNote.id, item.id)
                            }
                            aria-label={`Remove checklist item "${item.text}"`}
                            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-danger-soft hover:text-on-danger-soft transition-colors duration-150 ease-out"
                          >
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              close
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    onSubmit={handleChecklistSubmit}
                    noValidate
                    className="flex flex-col gap-gutter-xs pt-gutter-xs"
                  >
                    <div className="flex gap-gutter-sm">
                      <label htmlFor="note-checklist-input" className="sr-only">
                        New checklist item
                      </label>
                      <input
                        id="note-checklist-input"
                        type="text"
                        value={checklistText}
                        onChange={(e) => {
                          setChecklistText(e.target.value);
                          if (checklistError) setChecklistError("");
                        }}
                        placeholder="Add a checklist item..."
                        className="flex-1 px-3 py-1.5 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                      />
                      <button
                        type="submit"
                        className="px-gutter-md py-1.5 rounded-DEFAULT bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                      >
                        Add item
                      </button>
                    </div>
                    {checklistError && (
                      <p
                        role="alert"
                        className="font-body text-body-sm text-on-danger-soft bg-danger-soft px-gutter-sm py-1 rounded-md"
                      >
                        {checklistError}
                      </p>
                    )}
                  </form>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-gutter-xl text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Select or create a note to start writing.
            </div>
          )}
        </article>
      </section>
    </AppShell>
  );
}
