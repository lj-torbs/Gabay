"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { MODULE_LABELS } from "@/lib/navigation";
import { DEFAULT_STATE, useGabay } from "@/lib/store";
import type {
  FontFamilySetting,
  LayoutDensity,
  ModuleKey,
  SpiritualCustomization,
} from "@/lib/types";

const SPIRITUAL_PRESETS: Record<
  Exclude<SpiritualCustomization["traditionPreset"], "custom">,
  SpiritualCustomization
> = {
  mindful: DEFAULT_STATE.spiritualConfig,
  christian: {
    traditionPreset: "christian",
    traditionLabel: "Christian Devotional",
    reflectionBadge: "Verse of the day",
    reflectionSource: "Psalm 23:1–3",
    reflectionQuote:
      "He leads me beside quiet waters; He refreshes my soul and guides me along steady paths.",
    journalTitle: "Prayer journal",
    practiceLabel: "Prayer",
    gatheringLabel: "Sunday service",
    givingLabel: "Tithes & offerings",
  },
  islamic: {
    traditionPreset: "islamic",
    traditionLabel: "Islamic Reflection",
    reflectionBadge: "Daily Ayah & Dhikr",
    reflectionSource: "Surah Ash-Sharh 94:5–6",
    reflectionQuote:
      "Indeed, with hardship comes ease; find stillness in remembrance and gratitude.",
    journalTitle: "Dua & reflection journal",
    practiceLabel: "Salah & Dhikr",
    gatheringLabel: "Jummah gathering",
    givingLabel: "Sadaqah & Zakat",
  },
  buddhist: {
    traditionPreset: "buddhist",
    traditionLabel: "Buddhist Mindfulness",
    reflectionBadge: "Daily Dharma",
    reflectionSource: "Dhammapada · Mindful Path",
    reflectionQuote:
      "Peace comes from within; walk each moment with awareness and gentle compassion.",
    journalTitle: "Mindfulness & Metta journal",
    practiceLabel: "Meditation",
    gatheringLabel: "Sangha gathering",
    givingLabel: "Dana (Generosity)",
  },
};

const MODULE_KEYS: ModuleKey[] = ["finance", "tasks", "health", "cycle", "spiritual"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SettingsPage() {
  const {
    state,
    setDarkMode,
    updateSettings,
    toggleModule,
    updateSpiritualConfig,
    exportCsv,
    exportExcel,
    exportJson,
    resetWorkspace,
  } = useGabay();

  // Edit Profile Modal State
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState(state.settings.profile.name);
  const [profileEmail, setProfileEmail] = useState(state.settings.profile.email);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Spiritual Customization Draft State (derived from live store unless user edits fields)
  const [draftOverrides, setDraftOverrides] =
    useState<Partial<SpiritualCustomization> | null>(null);
  const spiritualDraft: SpiritualCustomization = draftOverrides
    ? { ...state.spiritualConfig, ...draftOverrides }
    : state.spiritualConfig;
  const [spiritualError, setSpiritualError] = useState<string | null>(null);

  // Reset / Delete Confirmation Modal State
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const openProfileModal = () => {
    setProfileName(state.settings.profile.name);
    setProfileEmail(state.settings.profile.email);
    setProfileError(null);
    setProfileModalOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = profileName.trim();
    const cleanEmail = profileEmail.trim();
    if (cleanName.length < 2) {
      setProfileError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setProfileError("Please enter a valid email address.");
      return;
    }
    const parts = cleanName.split(/\s+/).filter(Boolean);
    const initials =
      parts.length === 0
        ? "MS"
        : parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    updateSettings({
      profile: {
        name: cleanName,
        initials,
        email: cleanEmail,
      },
    });
    setProfileError(null);
    setProfileModalOpen(false);
  };

  const handlePresetChange = (preset: SpiritualCustomization["traditionPreset"]) => {
    setSpiritualError(null);
    if (preset === "custom") {
      const next: SpiritualCustomization = {
        ...spiritualDraft,
        traditionPreset: "custom",
      };
      setDraftOverrides(null);
      updateSpiritualConfig(next);
      return;
    }
    const next = SPIRITUAL_PRESETS[preset];
    setDraftOverrides(null);
    updateSpiritualConfig(next);
  };

  const handleSaveSpiritual = (e: React.FormEvent) => {
    e.preventDefault();
    const requiredFields: Array<[string, string]> = [
      ["Tradition label", spiritualDraft.traditionLabel],
      ["Reflection badge", spiritualDraft.reflectionBadge],
      ["Reflection source", spiritualDraft.reflectionSource],
      ["Reflection quote", spiritualDraft.reflectionQuote],
      ["Journal title", spiritualDraft.journalTitle],
      ["Practice label", spiritualDraft.practiceLabel],
      ["Gathering label", spiritualDraft.gatheringLabel],
      ["Giving label", spiritualDraft.givingLabel],
    ];
    const missing = requiredFields.find(([, val]) => !val.trim());
    if (missing) {
      setSpiritualError(`${missing[0]} cannot be empty.`);
      return;
    }

    const cleaned: SpiritualCustomization = {
      traditionPreset: spiritualDraft.traditionPreset,
      traditionLabel: spiritualDraft.traditionLabel.trim(),
      reflectionBadge: spiritualDraft.reflectionBadge.trim(),
      reflectionSource: spiritualDraft.reflectionSource.trim(),
      reflectionQuote: spiritualDraft.reflectionQuote.trim(),
      journalTitle: spiritualDraft.journalTitle.trim(),
      practiceLabel: spiritualDraft.practiceLabel.trim(),
      gatheringLabel: spiritualDraft.gatheringLabel.trim(),
      givingLabel: spiritualDraft.givingLabel.trim(),
    };
    setDraftOverrides(null);
    setSpiritualError(null);
    updateSpiritualConfig(cleaned);
  };

  const handleConfirmReset = () => {
    resetWorkspace();
    setDraftOverrides(null);
    setSpiritualError(null);
    setResetModalOpen(false);
  };

  return (
    <AppShell>
      <div className="max-w-4xl w-full mx-auto flex flex-col gap-gutter-xl">
        <header>
          <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Settings
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Profile, appearance, modules, reflection customization, and data portability.
          </p>
        </header>

        {/* Profile */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-wrap items-center justify-between gap-gutter-base">
          <div className="flex items-center gap-gutter-base">
            <span className="w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-headline text-title-lg inline-flex items-center justify-center shrink-0">
              {state.settings.profile.initials}
            </span>
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {state.settings.profile.name}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {state.settings.profile.email} · Personal &amp; Work
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openProfileModal}
            className="px-gutter-base py-gutter-xs rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
          >
            Edit profile
          </button>
        </section>

        {/* Appearance & Theme */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Appearance &amp; layout
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <div>
              <label
                htmlFor="settings-theme"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Theme mode
              </label>
              <select
                id="settings-theme"
                value={state.darkMode ? "Dark" : "Light"}
                onChange={(e) => setDarkMode(e.target.value === "Dark")}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <option value="Light">Light</option>
                <option value="Dark">Dark</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="settings-font"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Font family
              </label>
              <select
                id="settings-font"
                value={state.settings.fontFamily}
                onChange={(e) =>
                  updateSettings({ fontFamily: e.target.value as FontFamilySetting })
                }
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <option value="Inter">Inter</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Spline Sans Mono">Spline Sans Mono</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="settings-density"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Layout density
              </label>
              <select
                id="settings-density"
                value={state.settings.density}
                onChange={(e) =>
                  updateSettings({ density: e.target.value as LayoutDensity })
                }
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <option value="Spacious">Spacious</option>
                <option value="Compact">Compact</option>
              </select>
            </div>
          </div>
        </section>

        {/* Module On/Off Toggles */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Active modules
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Toggle modules across sidebar, mobile navigation, search, and Dashboard widgets.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            {MODULE_KEYS.map((key) => {
              const inputId = `module-toggle-${key}`;
              const checked = state.settings.enabledModules[key];
              return (
                <label
                  key={key}
                  htmlFor={inputId}
                  className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer transition-colors duration-150 ease-out hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                >
                  <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                    {MODULE_LABELS[key]}
                  </span>
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleModule(key)}
                    className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary shrink-0 transition-colors duration-150 ease-out"
                  />
                </label>
              );
            })}
          </div>
        </section>

        {/* Spiritual Customization */}
        <section
          id="spiritual-customization"
          className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col gap-gutter-md scroll-mt-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Spiritual Customization
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Choose a tradition preset or customize every label and daily reflection prompt.
              </p>
            </div>
            <span className="px-gutter-sm py-0.5 rounded-full bg-module-spiritual-soft text-on-module-spiritual-soft font-label text-label-sm">
              {spiritualDraft.traditionLabel}
            </span>
          </div>

          <form noValidate onSubmit={handleSaveSpiritual} className="flex flex-col gap-gutter-md">
            {spiritualError && (
              <div
                role="alert"
                className="p-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm"
              >
                {spiritualError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div>
                <label
                  htmlFor="spiritual-preset"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  Tradition preset
                </label>
                <select
                  id="spiritual-preset"
                  value={spiritualDraft.traditionPreset}
                  onChange={(e) =>
                    handlePresetChange(
                      e.target.value as SpiritualCustomization["traditionPreset"]
                    )
                  }
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                >
                  <option value="mindful">Mindful / Faith-neutral</option>
                  <option value="christian">Christian</option>
                  <option value="islamic">Islamic</option>
                  <option value="buddhist">Buddhist</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="spiritual-tradition-label"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  Module heading / tradition label
                </label>
                <input
                  id="spiritual-tradition-label"
                  type="text"
                  value={spiritualDraft.traditionLabel}
                  onChange={(e) =>
                    setDraftOverrides((prev) => ({
                      ...(prev ?? {}),
                      traditionPreset: "custom",
                      traditionLabel: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="spiritual-reflection-badge"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  Reflection badge
                </label>
                <input
                  id="spiritual-reflection-badge"
                  type="text"
                  value={spiritualDraft.reflectionBadge}
                  onChange={(e) =>
                    setDraftOverrides((prev) => ({
                      ...(prev ?? {}),
                      traditionPreset: "custom",
                      reflectionBadge: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="spiritual-reflection-source"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  Reflection source
                </label>
                <input
                  id="spiritual-reflection-source"
                  type="text"
                  value={spiritualDraft.reflectionSource}
                  onChange={(e) =>
                    setDraftOverrides((prev) => ({
                      ...(prev ?? {}),
                      traditionPreset: "custom",
                      reflectionSource: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="spiritual-reflection-quote"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Daily reflection quote
              </label>
              <textarea
                id="spiritual-reflection-quote"
                rows={2}
                value={spiritualDraft.reflectionQuote}
                onChange={(e) =>
                  setDraftOverrides((prev) => ({
                    ...(prev ?? {}),
                    traditionPreset: "custom",
                    reflectionQuote: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label
                  htmlFor="spiritual-journal-title"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  Journal title
                </label>
                <input
                  id="spiritual-journal-title"
                  type="text"
                  value={spiritualDraft.journalTitle}
                  onChange={(e) =>
                    setDraftOverrides((prev) => ({
                      ...(prev ?? {}),
                      traditionPreset: "custom",
                      journalTitle: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="spiritual-practice-label"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  Practice streak label
                </label>
                <input
                  id="spiritual-practice-label"
                  type="text"
                  value={spiritualDraft.practiceLabel}
                  onChange={(e) =>
                    setDraftOverrides((prev) => ({
                      ...(prev ?? {}),
                      traditionPreset: "custom",
                      practiceLabel: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="spiritual-gathering-label"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  Gathering label
                </label>
                <input
                  id="spiritual-gathering-label"
                  type="text"
                  value={spiritualDraft.gatheringLabel}
                  onChange={(e) =>
                    setDraftOverrides((prev) => ({
                      ...(prev ?? {}),
                      traditionPreset: "custom",
                      gatheringLabel: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="spiritual-giving-label"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  Giving label
                </label>
                <input
                  id="spiritual-giving-label"
                  type="text"
                  value={spiritualDraft.givingLabel}
                  onChange={(e) =>
                    setDraftOverrides((prev) => ({
                      ...(prev ?? {}),
                      traditionPreset: "custom",
                      givingLabel: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98]"
              >
                Save spiritual labels
              </button>
            </div>
          </form>
        </section>

        {/* Data Export, Backup & Danger Zone */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Data export &amp; backup
          </h2>
          <div className="flex flex-wrap gap-gutter-sm">
            <button
              type="button"
              onClick={exportCsv}
              className="px-gutter-base py-gutter-xs rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={exportExcel}
              className="px-gutter-base py-gutter-xs rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Export Excel
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="px-gutter-base py-gutter-xs rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Export JSON
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="px-gutter-base py-gutter-xs rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Backup now
            </button>
          </div>
          <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Reset your local workspace or clear custom account data.
            </span>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="px-gutter-base py-gutter-xs rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Reset workspace / Delete account
            </button>
          </div>
        </section>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Edit profile"
        description="Update your display name and email across Gabay."
      >
        <form noValidate onSubmit={handleSaveProfile} className="flex flex-col gap-gutter-md">
          {profileError && (
            <div
              role="alert"
              className="p-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm"
            >
              {profileError}
            </div>
          )}

          <div>
            <label
              htmlFor="profile-name"
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
            >
              Full name
            </label>
            <input
              id="profile-name"
              type="text"
              data-autofocus="true"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
            >
              Email address
            </label>
            <input
              id="profile-email"
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Save profile
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Workspace / Delete Account Confirmation Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Reset workspace & local data?"
        description="This action restores Gabay's default sample workspace and erases your locally saved edits."
      >
        <div className="flex flex-col gap-gutter-base">
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            If you want to keep a copy first, cancel and download a JSON or CSV backup above.
          </p>
          <div className="flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-danger text-on-danger font-label text-label-md hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Confirm reset
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
