"use client";

import { AccountSecurity } from "@/components/AccountSecurity";
import React, { useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Select } from "@/components/Select";
import { Avatar } from "@/components/Avatar";
import { DateField } from "@/components/DateTimeFields";
import { Modal } from "@/components/Modal";
import { MODULE_LABELS } from "@/lib/navigation";
import { ANCHOR_TODAY_ISO, cn } from "@/lib/utils";
import { DEFAULT_STATE, useGabay } from "@/lib/store";
import type {
  FontFamilySetting,
  ThemeSetting,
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

type ProfileTextField =
  | "name"
  | "email"
  | "phone"
  | "birthday"
  | "street"
  | "city"
  | "region"
  | "postalCode"
  | "country";

const PROFILE_FIELDS: {
  field: ProfileTextField;
  label: string;
  type?: string;
  wide?: boolean;
  placeholder?: string;
  autoComplete?: string;
}[] = [
  { field: "name", label: "Full name", autoComplete: "name", wide: true },
  { field: "email", label: "Email address", type: "email", autoComplete: "email" },
  { field: "phone", label: "Phone", type: "tel", autoComplete: "tel", placeholder: "+63 912 345 6789" },
  { field: "birthday", label: "Birthday", type: "date", autoComplete: "bday" },
  { field: "street", label: "Street address", autoComplete: "street-address", wide: true },
  { field: "city", label: "City", autoComplete: "address-level2" },
  { field: "region", label: "State / Province", autoComplete: "address-level1" },
  { field: "postalCode", label: "Postal code", autoComplete: "postal-code" },
  { field: "country", label: "Country", autoComplete: "country-name" },
];

const THEME_PRESETS: Array<{ value: ThemeSetting; label: string; hint: string; main: string; hero: string }> = [
  { value: "teal", label: "Teal", hint: "Calm default", main: "#0F766E", hero: "#042F2E" },
  { value: "blue", label: "Blue", hint: "Focused", main: "#1D4ED8", hero: "#172554" },
  { value: "purple", label: "Purple", hint: "Creative", main: "#7E22CE", hero: "#3B0764" },
  { value: "red", label: "Red", hint: "Bold", main: "#B91C1C", hero: "#450A0A" },
  { value: "orange", label: "Orange", hint: "Warm", main: "#C2410C", hero: "#431407" },
];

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
  const [profileDraft, setProfileDraft] = useState(state.settings.profile);
  const photoInputRef = useRef<HTMLInputElement>(null);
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

  const { phone, street, city, region, postalCode, country } = state.settings.profile;
  const profileSummary = [
    phone,
    [street, city, region, postalCode, country].filter(Boolean).join(", "),
  ]
    .filter(Boolean)
    .join(" · ");

  const openProfileModal = () => {
    setProfileDraft(state.settings.profile);
    setProfileError(null);
    setProfileModalOpen(true);
  };

  const setDraftField = (field: keyof typeof profileDraft, value: string) =>
    setProfileDraft((d) => ({ ...d, [field]: value }));

  const handlePhotoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setProfileError("Please choose an image file (JPG, PNG or WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setProfileError("That image is larger than 10 MB. Please choose a smaller one.");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // Centre-crop to a square and shrink so it stays small in local storage.
      const size = 256;
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          size,
          size
        );
        setDraftField("photo", canvas.toDataURL("image/jpeg", 0.85));
        setProfileError(null);
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setProfileError("That image couldn't be read. Please try a different file.");
    };
    img.src = url;
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = Object.fromEntries(
      Object.entries(profileDraft).map(([k, v]) => [k, k === "photo" ? v : v.trim()])
    ) as typeof profileDraft;
    if (clean.name.length < 2) {
      setProfileError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!EMAIL_REGEX.test(clean.email)) {
      setProfileError("Please enter a valid email address.");
      return;
    }
    if (clean.phone && !/^[+\d][\d\s().-]{5,}$/.test(clean.phone)) {
      setProfileError("Please enter a valid phone number, for example +63 912 345 6789.");
      return;
    }
    if (clean.birthday && clean.birthday > ANCHOR_TODAY_ISO) {
      setProfileError("Birthday can't be in the future.");
      return;
    }
    const parts = clean.name.split(/\s+/).filter(Boolean);
    const initials =
      parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    updateSettings({ profile: { ...clean, initials } });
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
            Account, profile, appearance, modules, reflection customization, and data portability.
          </p>
        </header>

        {/* Profile */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-wrap items-center justify-between gap-gutter-base">
          <div className="flex items-center gap-gutter-base">
            <Avatar
              photo={state.settings.profile.photo}
              initials={state.settings.profile.initials}
              name={state.settings.profile.name}
              className="w-16 h-16 font-headline text-title-lg"
            />
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {state.settings.profile.name}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {state.settings.profile.email}
              </p>
              {profileSummary && (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {profileSummary}
                </p>
              )}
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
              <Select
                id="settings-theme"
                value={state.darkMode ? "Dark" : "Light"}
                onChange={(e) => setDarkMode(e.target.value === "Dark")}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <option value="Light">Light</option>
                <option value="Dark">Dark</option>
              </Select>
            </div>

            <div>
              <label
                htmlFor="settings-font"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Font family
              </label>
              <Select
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
              </Select>
            </div>

            <div>
              <label
                htmlFor="settings-density"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Layout density
              </label>
              <Select
                id="settings-density"
                value={state.settings.density}
                onChange={(e) =>
                  updateSettings({ density: e.target.value as LayoutDensity })
                }
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <option value="Spacious">Spacious</option>
                <option value="Compact">Compact</option>
              </Select>
            </div>
          </div>

          <div role="radiogroup" aria-label="Color theme" className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Color theme
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-sm">
              {THEME_PRESETS.map((t) => {
                const active = state.settings.theme === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => updateSettings({ theme: t.value })}
                    className={cn(
                      "group flex items-center gap-gutter-sm rounded-lg border p-gutter-sm text-left transition-all duration-150 ease-out active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary",
                      active
                        ? "border-light-primary dark:border-dark-primary bg-light-primary-container/50 dark:bg-dark-primary-container/30"
                        : "border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="relative w-10 h-10 shrink-0 rounded-full overflow-hidden ring-2 ring-white/70 dark:ring-white/10 shadow-sm"
                      style={{ background: `linear-gradient(135deg, ${t.main} 0 55%, ${t.hero} 55% 100%)` }}
                    >
                      {active && (
                        <span className="absolute inset-0 grid place-items-center bg-black/25 text-white">
                          <span className="material-symbols-outlined text-[20px]">check</span>
                        </span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        {t.label}
                      </span>
                      <span className="block font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {t.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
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
                <Select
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
                </Select>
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

        <AccountSecurity />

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
              Clear everything stored in your workspace. Your account stays.
            </span>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="px-gutter-base py-gutter-xs rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Clear all data
            </button>
          </div>
        </section>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Edit profile"
        description="Your photo and basic details. Only you can see them."
        maxWidthClass="max-w-xl"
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

          <div className="flex items-center gap-gutter-base">
            <Avatar
              photo={profileDraft.photo}
              initials={profileDraft.initials}
              name={profileDraft.name}
              className="w-20 h-20 font-headline text-title-lg"
            />
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="px-gutter-base py-gutter-xs rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                >
                  {profileDraft.photo ? "Change photo" : "Upload photo"}
                </button>
                {profileDraft.photo && (
                  <button
                    type="button"
                    onClick={() => setDraftField("photo", "")}
                    className="px-gutter-base py-gutter-xs rounded-DEFAULT font-label text-label-md text-danger dark:text-dark-error hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                JPG, PNG or WebP. Cropped to a square.
              </p>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoPicked}
                className="sr-only"
                aria-label="Profile photo file"
                tabIndex={-1}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {PROFILE_FIELDS.map((f) => (
              <div key={f.field} className={f.wide ? "sm:col-span-2" : undefined}>
                <label
                  htmlFor={`profile-${f.field}`}
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
                >
                  {f.label}
                </label>
                {f.type === "date" ? (
                  <DateField
                    id={`profile-${f.field}`}
                    max={ANCHOR_TODAY_ISO}
                    value={profileDraft[f.field]}
                    onChange={(e) => setDraftField(f.field, e.target.value)}
                    className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
                  />
                ) : (
                <input
                  id={`profile-${f.field}`}
                  type={f.type ?? "text"}
                  autoComplete={f.autoComplete}
                  data-autofocus={f.field === "name" ? "true" : undefined}
                  placeholder={f.placeholder}
                  value={profileDraft[f.field]}
                  onChange={(e) => setDraftField(f.field, e.target.value)}
                  className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95"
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
        title="Clear all your data?"
        description="This removes your transactions, tasks, notes, health logs and everything else from your account. Your profile and appearance settings are kept."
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
              Clear all data
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
