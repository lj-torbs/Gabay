"use client";

import { signOut as authSignOut } from "next-auth/react";

import React, { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CommandPalette } from "@/components/CommandPalette";
import { Avatar } from "@/components/Avatar";
import { GabayMascot } from "@/components/GabayMascot";
import {
  getModuleKeyForPath,
  MOBILE_NAV_ITEMS,
  MODULE_LABELS,
  NAV_GROUPS,
} from "@/lib/navigation";
import { useGabay } from "@/lib/store";
import { cn } from "@/lib/utils";

const DRAWER_FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

const InsideShellContext = createContext(false);

export function PersistentAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/auth" || pathname?.startsWith("/auth/")) {
    return <>{children}</>;
  }
  return (
    <SessionGate>
      <InsideShellContext.Provider value={true}>
        <AppShellInner>{children}</AppShellInner>
      </InsideShellContext.Provider>
    </SessionGate>
  );
}

const subscribeNever = () => () => {};

/** Holds the app back until we know who is signed in and their data has loaded. */
function SessionGate({ children }: { children: React.ReactNode }) {
  const { session } = useGabay();
  const pathname = usePathname();
  // Pages show "today", so they render in the browser only, never at build time.
  const inBrowser = useSyncExternalStore(subscribeNever, () => true, () => false);

  useEffect(() => {
    // Expired or missing session on a client-side navigation: go sign in.
    if (session.status === "anonymous") {
      const next = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
      // Clear the cookie first: a cookie for a deleted or revoked account would
      // otherwise make the route guard bounce /auth straight back here.
      void authSignOut({ redirect: false })
        .catch(() => undefined)
        .finally(() => window.location.replace(`/auth${next}`));
    }
  }, [session.status, pathname]);

  if (session.status === "ready" && inBrowser) return <>{children}</>;

  // Pages stay mounted (empty, since no account data is loaded yet) so navigation
  // keeps working; the overlay hides them until the session is known.
  return (
    <>
      <div aria-hidden="true" inert className="invisible">
        {inBrowser && children}
      </div>
      <main className="fixed inset-0 z-[300] flex items-center justify-center bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface p-gutter-xl">
        {session.status === "error" ? (
          <div role="alert" className="max-w-sm text-center flex flex-col items-center gap-gutter-base">
            <span className="material-symbols-outlined text-headline-lg text-danger" aria-hidden="true">
              cloud_off
            </span>
            <h1 className="font-headline text-headline-md">Can&apos;t reach Gabay</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Your workspace couldn&apos;t be loaded. Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-white font-label text-label-lg"
            >
              Try again
            </button>
          </div>
        ) : (
          <p role="status" className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Loading your workspace...
          </p>
        )}
      </main>
    </>
  );
}

/** Offered once, to a new account that has older browser-only data on this device. */
function ImportOffer() {
  const { importOffer, acceptImport, declineImport } = useGabay();
  const [busy, setBusy] = useState(false);
  if (!importOffer) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-gutter-base bg-black/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        className="w-full max-w-md rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-base shadow-xl"
      >
        <h2 id="import-title" className="font-headline text-headline-md">
          Bring your data over?
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          This browser has Gabay data from before accounts existed. Import it into your account, or start with a
          clean workspace. Starting fresh deletes the copy on this device.
        </p>
        <div className="flex flex-col sm:flex-row gap-gutter-sm sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={declineImport}
            className="px-gutter-lg py-gutter-sm rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg disabled:opacity-60"
          >
            Start fresh
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await acceptImport();
              setBusy(false);
            }}
            className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-white font-label text-label-lg disabled:opacity-60"
          >
            {busy ? "Importing..." : "Import my data"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const isInsidePersistent = useContext(InsideShellContext);
  if (isInsidePersistent) {
    return <>{children}</>;
  }
  return <AppShellInner>{children}</AppShellInner>;
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    notifications,
    dismissNotification,
    clearNotifications,
    toggleDarkMode,
    toggleModule,
    toggleSidebarGroup,
    signOutUser,
    syncStatus,
  } = useGabay();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const moreDrawerRef = useRef<HTMLDivElement>(null);
  const moreCloseBtnRef = useRef<HTMLButtonElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);

  const enabledModules = state.settings.enabledModules;
  const routeModuleKey = getModuleKeyForPath(pathname);
  const isRouteDisabled =
    routeModuleKey !== null && !enabledModules[routeModuleKey];

  const visibleNavGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.moduleKey || enabledModules[item.moduleKey]
    ),
  })).filter((group) => group.items.length > 0);

  const visibleMobileItems = MOBILE_NAV_ITEMS.filter(
    (item) => !item.moduleKey || enabledModules[item.moduleKey]
  );

  // Close Notification popover on Escape or outside pointerdown
  useEffect(() => {
    if (!notifOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  // Close Profile menu on Escape or outside pointerdown
  useEffect(() => {
    if (!profileOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  // Manage Mobile More drawer Escape, Tab focus trap & focus restoration
  useEffect(() => {
    if (!moreOpen) return;
    const triggerEl = moreTriggerRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const drawer = moreDrawerRef.current;
    if (moreCloseBtnRef.current) {
      moreCloseBtnRef.current.focus();
    } else if (drawer) {
      const firstFocusable = drawer.querySelector<HTMLElement>(DRAWER_FOCUSABLE_SELECTOR);
      (firstFocusable ?? drawer).focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMoreOpen(false);
        return;
      }

      if (e.key === "Tab" && moreDrawerRef.current) {
        const focusables = Array.from(
          moreDrawerRef.current.querySelectorAll<HTMLElement>(DRAWER_FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
        if (focusables.length === 0) {
          e.preventDefault();
          moreDrawerRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !moreDrawerRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !moreDrawerRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (triggerEl && triggerEl.isConnected) {
        triggerEl.focus();
      }
    };
  }, [moreOpen]);

  const firstName =
    state.settings.profile.name.trim().split(/\s+/)[0] || "Maya";

  return (
    <div className="min-h-screen flex bg-light-background dark:bg-dark-background">
      {/* Left Sidebar (Desktop >= 1024px) */}
      <aside className="hidden lg:flex flex-col shrink-0 w-60 sticky top-0 h-screen overflow-hidden bg-white/85 dark:bg-dark-surface-container-low/90 backdrop-blur-md border-r border-light-outline-variant/80 dark:border-dark-outline-variant shadow-[4px_0_24px_-12px_rgba(15,118,110,0.12)]">
        <div className="h-16 shrink-0 px-gutter-lg flex items-center border-b border-light-outline-variant/80 dark:border-dark-outline-variant">
          <div className="flex items-center gap-gutter-sm">
            <GabayMascot mood="idle" size="sm" interactive />
            <Link href="/" className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors">
              Gabay
            </Link>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="no-scrollbar flex-1 overflow-y-auto px-gutter-md py-gutter-base flex flex-col gap-gutter-sm"
        >
          {visibleNavGroups.map((group, gIdx) => {
            const groupKey = group.title ?? `group-${gIdx}`;
            const isGroupCollapsed =
              Boolean(group.title) &&
              state.settings.collapsedSidebarGroups.includes(group.title!);

            return (
              <div key={groupKey} className="flex flex-col gap-gutter-xs">
                {group.title && (
                  <button
                    type="button"
                    aria-expanded={!isGroupCollapsed}
                    onClick={() => toggleSidebarGroup(group.title!)}
                    className="px-gutter-md py-1 flex items-center justify-between gap-gutter-xs rounded-sm text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-150 ease-out"
                  >
                    <span className="flex items-center gap-gutter-xs">
                      {group.dotColorClass && (
                        <span
                          className={cn("w-2 h-2 rounded-full", group.dotColorClass)}
                          aria-hidden="true"
                        />
                      )}
                      <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {group.title}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant transition-transform duration-200 ease-out",
                        isGroupCollapsed ? "-rotate-90" : "rotate-0"
                      )}
                      aria-hidden="true"
                    >
                      expand_more
                    </span>
                  </button>
                )}

                <div
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                    isGroupCollapsed
                      ? "grid-rows-[0fr] opacity-0 pointer-events-none"
                      : "grid-rows-[1fr] opacity-100"
                  )}
                >
                  <div className="overflow-hidden flex flex-col gap-gutter-xs">
                    {group.items.map((item) => {
                      const isActive = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          tabIndex={isGroupCollapsed ? -1 : undefined}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-xl transition-all duration-200 ease-out active:scale-[0.98]",
                            isActive
                              ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                              : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface hover:translate-x-0.5"
                          )}
                        >
                          <span
                            className={cn(
                              "material-symbols-outlined text-title-md",
                              isActive ? "text-white" : item.iconColorClass
                            )}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <span className="font-label text-label-lg truncate">
                            {item.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}

          <div className="mt-auto pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <Link
              href="/settings"
              aria-current={pathname === "/settings" ? "page" : undefined}
              className={cn(
                "flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-xl transition-all duration-200 ease-out active:scale-[0.98]",
                pathname === "/settings"
                  ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface hover:translate-x-0.5"
              )}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                settings
              </span>
              <span className="font-label text-label-lg">Settings</span>
            </Link>
          </div>
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-base lg:px-gutter-xl flex items-center justify-between gap-gutter-sm sm:gap-gutter-base">
          {/* Global Search Trigger (button to avoid focus-reopen loops) */}
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={paletteOpen}
            aria-label="Search across Gabay (⌘K)"
            onClick={() => setPaletteOpen(true)}
            className="flex-1 min-w-0 max-w-md flex items-center justify-between gap-gutter-sm px-2.5 sm:px-3 py-gutter-sm rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary transition-all duration-150 ease-out active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary text-left"
          >
            <span className="flex items-center gap-gutter-sm min-w-0">
              <span
                className="material-symbols-outlined text-title-md shrink-0"
                aria-hidden="true"
              >
                search
              </span>
              <span className="font-body text-body-md truncate sm:hidden">
                Search...
              </span>
              <span className="hidden sm:inline font-body text-body-md truncate">
                Search tasks, bills, notes, or reflections...
              </span>
            </span>
            <kbd className="hidden sm:inline-flex items-center px-gutter-xs py-0.5 rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm shrink-0">
              ⌘K
            </kbd>
          </button>

          {/* Top Bar Actions */}
          <div className="flex items-center gap-gutter-xs sm:gap-gutter-md shrink-0">
            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-expanded={notifOpen}
                aria-haspopup="true"
                aria-label={`Notifications (${notifications.length})`}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  notifications
                </span>
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-accent text-on-accent font-mono text-[10px] font-semibold inline-flex items-center justify-center tabular-nums">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="region"
                  aria-label="Notifications list"
                  className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-gutter-base flex flex-col gap-gutter-sm z-40 transition-all duration-150 ease-out origin-top-right opacity-100 scale-100 starting:opacity-0 starting:scale-95 motion-reduce:transition-none"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Notifications ({notifications.length})
                    </span>
                    <div className="flex items-center gap-gutter-sm">
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={clearNotifications}
                          className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
                        >
                          Clear all
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                      >
                        Close
                      </button>
                    </div>
                  </div>

                  {notifications.length === 0 ? (
                    <p className="py-gutter-base text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      You&apos;re all caught up. No pending alerts.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-gutter-xs max-h-72 overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "p-gutter-sm rounded-md flex items-start justify-between gap-gutter-sm transition-colors duration-150 ease-out",
                            n.severity === "danger"
                              ? "bg-danger-soft text-on-danger-soft"
                              : n.severity === "warning"
                              ? "bg-warning-soft text-on-warning-soft"
                              : "bg-module-tasks-soft text-on-module-tasks-soft"
                          )}
                        >
                          <Link
                            href={n.href}
                            onClick={() => setNotifOpen(false)}
                            className="flex-1 min-w-0 hover:underline"
                          >
                            <p className="font-label text-label-md truncate">
                              {n.title}
                            </p>
                            <p className="font-body text-body-sm opacity-90">
                              {n.detail}
                            </p>
                          </Link>
                          <button
                            type="button"
                            onClick={() => dismissNotification(n.id)}
                            aria-label={`Dismiss ${n.title}`}
                            className="p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
                          >
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              close
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={state.darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-all duration-150 ease-out active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {state.darkMode ? "light_mode" : "dark_mode"}
              </span>
            </button>

            {/* Profile Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="inline-flex items-center gap-gutter-sm pl-1 pr-gutter-md py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <Avatar
                  photo={state.settings.profile.photo}
                  initials={state.settings.profile.initials}
                  name={state.settings.profile.name}
                  className="w-8 h-8 text-label-md"
                />
                <span className="hidden sm:inline font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  {firstName}
                </span>
                <span
                  className={cn(
                    "material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant transition-transform duration-150 ease-out",
                    profileOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 top-12 w-60 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-gutter-sm flex flex-col gap-1 z-40 origin-top-right animate-gabay-popover"
                >
                  <div className="px-gutter-sm py-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {state.settings.profile.name}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {state.settings.profile.email}
                    </p>
                  </div>

                  <Link
                    role="menuitem"
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-md font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-150 ease-out"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      settings
                    </span>
                    Settings
                  </Link>

                  <Link
                    role="menuitem"
                    href="/settings#account"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-md font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-150 ease-out"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      person
                    </span>
                    Account &amp; security
                  </Link>

                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      toggleDarkMode();
                      setProfileOpen(false);
                    }}
                    className="w-full text-left flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-md font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-150 ease-out"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {state.darkMode ? "light_mode" : "dark_mode"}
                    </span>
                    {state.darkMode ? "Light theme" : "Dark theme"}
                  </button>

                  {state.auth.isSignedIn && (
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        void signOutUser();
                      }}
                      className="w-full text-left flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-md font-label text-label-md text-danger dark:text-dark-error hover:bg-danger-soft/60 transition-colors duration-150 ease-out"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        logout
                      </span>
                      Sign out
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace (with centralized disabled-module guard) */}
        <main className="flex-1 p-gutter-base lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-xl">
          {isRouteDisabled && routeModuleKey ? (
            <section className="max-w-lg mx-auto my-12 w-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-base shadow-sm">
              <span className="w-12 h-12 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  visibility_off
                </span>
              </span>
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                This module is hidden
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {MODULE_LABELS[routeModuleKey]} is currently turned off in your workspace settings.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => toggleModule(routeModuleKey, true)}
                  className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  Show module
                </button>
                <Link
                  href="/settings"
                  className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-150 ease-out"
                >
                  Open Settings
                </Link>
              </div>
            </section>
          ) : (
            <div
              key={pathname}
              className="gabay-route-stage animate-gabay-enter flex flex-col gap-gutter-xl"
            >
              {children}
            </div>
          )}
        </main>
      </div>

      <ImportOffer />
      {syncStatus === "offline" && (
        <p
          role="status"
          className="fixed bottom-20 lg:bottom-4 right-4 z-40 px-gutter-md py-gutter-xs rounded-full bg-warning-soft text-on-warning-soft font-label text-label-md shadow-md"
        >
          Offline. Changes will save when you reconnect.
        </p>
      )}

      {/* Mobile Bottom Tab Bar (<1024px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm flex items-center justify-around"
      >
        {visibleMobileItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-md transition-colors duration-150 ease-out",
                isActive
                  ? "text-light-primary dark:text-dark-primary"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
              )}
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {item.icon}
              </span>
              <span className="font-label text-label-sm">{item.label}</span>
            </Link>
          );
        })}

        <button
          ref={moreTriggerRef}
          type="button"
          aria-expanded={moreOpen}
          aria-controls="mobile-more-drawer"
          onClick={() => setMoreOpen(true)}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-md transition-colors duration-150 ease-out",
            moreOpen
              ? "text-light-primary dark:text-dark-primary"
              : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
          )}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            apps
          </span>
          <span className="font-label text-label-sm">More</span>
        </button>
      </nav>

      {/* Mobile More Bottom Drawer (<1024px) */}
      {moreOpen && (
        <div
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setMoreOpen(false);
            }
          }}
          className="lg:hidden fixed inset-0 z-50 bg-dark-background/55 backdrop-blur-[2px] flex items-end transition-opacity duration-200 ease-out opacity-100 starting:opacity-0 motion-reduce:transition-none"
        >
          <div
            ref={moreDrawerRef}
            id="mobile-more-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-more-title"
            tabIndex={-1}
            className="w-full max-h-[85vh] overflow-y-auto rounded-t-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-base shadow-2xl transition-transform duration-200 ease-out translate-y-0 starting:translate-y-full motion-reduce:transition-none motion-reduce:transform-none focus:outline-none"
          >
            <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2
                id="mobile-more-title"
                className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
              >
                All Gabay modules
              </h2>
              <button
                ref={moreCloseBtnRef}
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="flex flex-col gap-gutter-base">
              {visibleNavGroups.map((group, idx) => (
                <div key={group.title ?? `mob-group-${idx}`} className="flex flex-col gap-gutter-xs">
                  {group.title && (
                    <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {group.title}
                    </span>
                  )}
                  <div className="grid grid-cols-2 gap-gutter-xs">
                    {group.items.map((item) => {
                      const isActive = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMoreOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md border transition-colors duration-150 ease-out",
                            isActive
                              ? "bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container"
                              : "bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                          )}
                        >
                          <span
                            className={cn(
                              "material-symbols-outlined text-title-md",
                              item.iconColorClass
                            )}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <span className="font-label text-label-md truncate">
                            {item.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <footer className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-2 gap-gutter-sm">
              <Link
                href="/settings"
                onClick={() => setMoreOpen(false)}
                className="flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  settings
                </span>
                Settings
              </Link>
              <button
                type="button"
                onClick={toggleDarkMode}
                className="flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {state.darkMode ? "light_mode" : "dark_mode"}
                </span>
                {state.darkMode ? "Light mode" : "Dark mode"}
              </button>
            </footer>
          </div>
        </div>
      )}

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}
