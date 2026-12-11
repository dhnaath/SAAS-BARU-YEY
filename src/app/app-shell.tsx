import { AppDock } from "./shell/app-dock";
import { ShellSidebarProvider } from "./shell-sidebar";
import {
  ShellHeaderProvider,
  type ActivePageTemplateInfo,
  type HeaderNavPillItem,
} from "./shell-header";
import {
  ShellSectionsProvider,
  type ShellSection,
} from "./shell-sections";
import {
  WindowPositionLeftIcon,
  WindowPositionRightIcon,
} from "@/components/icons/WindowPositionIcons";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useLayoutEffect,
} from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  CheckCircle2,
  Star,
  Home,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { CommandPalette } from "@/app/CommandPalette";
import { QuickCaptureModal } from "@/app/QuickCaptureModal";
import { ShortcutModal } from "@/app/ShortcutModal";
import { TerminalModal } from "@/app/TerminalModal";
import { RecentModal } from "@/app/RecentModal";
import { TaskbarModal } from "@/app/TaskbarModal";
import { InfoModal } from "@/app/InfoModal";
import { useRecentApps } from "@/hooks/useRecentApps";
import { recordActiveApp } from "@/utils/launcherCategoryMapper";
import { TopPanelControlHub } from "./shell/TopPanelControlHub";
import { useMenuSettings } from "@/hooks/useMenuSettings";
import { useFavorites } from "@/hooks/useFavorites";
import { HeaderNavControls } from "./HeaderNavControls";
import { HeaderExtraControls } from "./HeaderExtraControls";
import { useCustomNav } from "@/hooks/useCustomNav";
import { navKonsultan } from "@/config/nav";
import { ProgressiveBlur } from "@/components/ProgressiveBlur";
import { useProgressiveBlurSetting } from "@/hooks/useProgressiveBlurSetting";
import { useDockStore } from "@/hooks/useDockState";
import { useLiquidGlassSetting } from "@/hooks/useLiquidGlassSetting";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getAppMetaByRoute } from "@/utils/appLookup";
import { getRaw, setRaw, removeRaw } from "../core/rawStorage";
import { 
  AppModeId, 
  ModeItem, 
  APP_MODES, 
  SUPER_CATEGORIES, 
} from "./shell/appModesData";
import { ShellLeftSidebar } from "./shell/ShellLeftSidebar";
import { ShellRightDrawer } from "./shell/ShellRightDrawer";
import { CollapsibleHeaderGroup } from "./shell/CollapsibleHeaderGroup";

// Re-export mode and category items for backward compatibility
export type { AppModeId, ModeItem };
export { APP_MODES, SUPER_CATEGORIES };

const InsideAppShellContext = createContext(false);

export function AppShell(props: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const isNested = useContext(InsideAppShellContext);
  if (isNested) {
    return <>{props.children}</>;
  }
  return (
    <InsideAppShellContext.Provider value={true}>
      <AppShellInner {...props} />
    </InsideAppShellContext.Provider>
  );
}

function AppShellInner({
  title: _title,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const location = useRouterState({ select: (s) => s.location });
  const pathname = location.pathname;
  const fullPath = pathname + (location.searchStr || "");
  const { enabledMenus: _enabledMenus } = useMenuSettings();
  const { findItemById: _findItemById, findItemByPath: _findItemByPath } = useCustomNav();
  const { config: blurConfig, blurLevels } = useProgressiveBlurSetting();
  const isDockMinimized = useDockStore((s) => s.isMinimized);
  useLiquidGlassSetting();
  useThemeColor();

  const isHome = pathname === "/" || pathname === "/home";
  const [hasAppSidebar, setHasAppSidebar] = useState(false);
  const [isLeftSidebar75, setIsLeftSidebar75] = useState<boolean>(() => {
    try {
      const v = getRaw("aio_left_sidebar_75");
      if (v !== null) return v === "true";
      return getRaw("aio_left_sidebar_100") === "true";
    } catch {
      return false;
    }
  });
  const isLeftSidebar75Ref = useRef(isLeftSidebar75);
  isLeftSidebar75Ref.current = isLeftSidebar75;
  const [sidebarView, setSidebarViewState] = useState<"navigation" | "menu">(() =>
    isLeftSidebar75 ? "menu" : "navigation"
  );
  const setSidebarView = useCallback((view: "navigation" | "menu") => {
    setSidebarViewState(view);
    if (view === "navigation") {
      setIsLeftSidebar75(false);
      try {
        setRaw("aio_left_sidebar_75", "false");
        removeRaw("aio_left_sidebar_100");
      } catch {}
    }
  }, []);
  useEffect(() => {
    if (!isLeftSidebar75Ref.current) {
      setSidebarViewState("navigation");
    }
    if (pathname && pathname !== "/" && pathname !== "/home") {
      recordActiveApp(pathname);
    }
  }, [pathname]);

  const [rightSidebarTab, setRightSidebarTab] = useState<"control" | "favorites">("control");

  const [isLeftOpen, setIsLeftOpen] = useState(false);
  const [isRightOpen, setIsRightOpen] = useState(false);
  const setDockSidebarShift = useDockStore((s) => s.setSidebarShift);

  useLayoutEffect(() => {
    setDockSidebarShift(isLeftOpen && isLeftSidebar75 && sidebarView === "menu");
  }, [isLeftOpen, isLeftSidebar75, sidebarView, setDockSidebarShift]);

  // Listen to open-left-sidebar custom events
  useEffect(() => {
    const handleOpenLeft = (e: any) => {
      setIsLeftOpen(true);
      if (!isLeftSidebar75) {
        setIsRightOpen(false);
      }
      if (e?.detail?.tab) {
        setSidebarView(e.detail.tab);
      }
    };
    window.addEventListener("open-left-sidebar", handleOpenLeft);
    return () => window.removeEventListener("open-left-sidebar", handleOpenLeft);
  }, [isLeftSidebar75]);

  const shellSidebarCtx = useMemo(() => ({ setHasAppSidebar }), []);

  // Whether the currently-open app registered its own header via <ShellHeader>.
  const [hasAppHeader, setHasAppHeader] = useState(false);
  const [headerCategories, setHeaderCategories] = useState<readonly HeaderNavPillItem<any>[]>([]);
  const [headerActiveCategory, setHeaderActiveCategory] = useState<string>("all");
  const [pageTemplateInfo, setPageTemplateInfo] = useState<ActivePageTemplateInfo | null>(null);
  const shellHeaderCtx = useMemo(
    () => ({
      setHasAppHeader,
      setHeaderCategories,
      setHeaderActiveCategory,
      setPageTemplateInfo,
    }),
    [],
  );

  useEffect(() => {
    const handleCatChanged = (e: any) => {
      if (typeof e?.detail === "string" && e.detail.trim()) {
        setHeaderActiveCategory(e.detail.trim());
      }
    };
    window.addEventListener("aio_header_category_changed", handleCatChanged);
    return () => window.removeEventListener("aio_header_category_changed", handleCatChanged);
  }, []);

  // Sections published by the open app via useShellSections().
  const sectionsRef = useRef<ShellSection[]>([]);
  const [, setSectionsVersion] = useState(0);
  const bumpSections = useCallback(() => setSectionsVersion((v) => v + 1), []);
  const shellSectionsCtx = useMemo(
    () => ({ sectionsRef, bump: bumpSections }),
    [bumpSections],
  );

  // Measure the contextual header so scrollable content starts exactly below it.
  const headerRef = useRef<HTMLElement | null>(null);
  const [headerHeight, setHeaderHeight] = useState(60);
  const [isTopPanelOpen, setIsTopPanelOpen] = useState(false);
  const topPanelRef = useRef<HTMLDivElement | null>(null);
  const [topPanelHeight, setTopPanelHeight] = useState(0);
  const [isTopPanelAnimating, setIsTopPanelAnimating] = useState(false);

  useLayoutEffect(() => {
    const el = topPanelRef.current;
    if (!el) return;
    const update = () => {
      const h = el.offsetHeight || 0;
      setTopPanelHeight((prev) => (prev !== h ? h : prev));
    };
    update();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  useEffect(() => {
    if (isTopPanelOpen) {
      setIsTopPanelAnimating(true);
      return;
    }
    if (!isTopPanelAnimating) return;
    const fallbackTimer = setTimeout(() => setIsTopPanelAnimating(false), 550);
    return () => clearTimeout(fallbackTimer);
  }, [isTopPanelOpen, isTopPanelAnimating]);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    let rafId: number | null = null;
    const update = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!headerRef.current) return;
        const h = headerRef.current.offsetHeight || 60;
        setHeaderHeight((prev) => (prev !== h ? h : prev));
      });
    };
    const initialH = el.offsetHeight || 60;
    setHeaderHeight((prev) => (prev !== initialH ? initialH : prev));

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [hasAppHeader, pathname]);

  const [currentMode, setCurrentMode] = useState<AppModeId>(() => {
    try {
      const saved = getRaw("client_os_active_mode") || getRaw("aio_active_mode");
      if (saved && APP_MODES.some((m) => m.id === saved)) {
        return saved as AppModeId;
      }
    } catch {}
    return "financial";
  });

  useEffect(() => {
    const handleLauncherModeChanged = (e: any) => {
      const modeId = e.detail;
      if (modeId && APP_MODES.some((m) => m.id === modeId)) {
        setCurrentMode(modeId as AppModeId);
      }
    };
    window.addEventListener("aio_launcher_mode_changed", handleLauncherModeChanged);
    return () => window.removeEventListener("aio_launcher_mode_changed", handleLauncherModeChanged);
  }, []);

  // Sync active workspace mode with route opened
  useEffect(() => {
    if (!pathname || pathname === "/") return;
    if (pathname.includes("financial")) setCurrentMode("financial");
    else if (pathname.includes("business")) setCurrentMode("business");
    else if (pathname.includes("productivity") || pathname.includes("employment")) setCurrentMode("employment");
    else if (pathname.includes("creative")) setCurrentMode("creative");
    else if (pathname.includes("research")) setCurrentMode("research");
    else if (pathname.includes("sharia") || pathname.includes("syariah")) setCurrentMode("sharia");
    else if (pathname.includes("personal")) setCurrentMode("personal");
    else if (pathname.includes("family")) setCurrentMode("family");
    else if (pathname.includes("public")) setCurrentMode("public_affairs");
    else if (pathname.includes("network") || pathname.includes("social") || pathname.includes("contact")) setCurrentMode("networks");
    else if (pathname.includes("phase")) setCurrentMode("phase_side");
  }, [pathname]);

  const toggleLeftSidebar75 = () => {
    setIsLeftSidebar75((prev) => {
      if (!prev && sidebarView !== "menu") return false;
      const next = !prev;
      try {
        setRaw("aio_left_sidebar_75", String(next));
      } catch {}
      return next;
    });
  };

  const closeLeftSidebar = useCallback(() => {
    setIsLeftOpen(false);
    if (isLeftSidebar75) {
      setIsLeftSidebar75(false);
      try {
        setRaw("aio_left_sidebar_75", "false");
        removeRaw("aio_left_sidebar_100");
      } catch {}
    }
  }, [isLeftSidebar75]);

  const { favorites, toggleFavorite } = useFavorites();

  const favItems = favorites.map((route) => {
    const meta = getAppMetaByRoute(route);
    return {
      to: route,
      label: meta.label,
      icon: meta.icon as LucideIcon,
      color: meta.iconColor,
      gradient: meta.accentGradient,
    };
  });

  useEffect(() => {
    const timeout = setTimeout(() => {
      const sidebarContainer = document.querySelector(
        "#sidenavLeft .overflow-y-auto",
      ) as HTMLElement | null;
      const activeElement = sidebarContainer?.querySelector(
        '[data-status="active"]',
      ) as HTMLElement | null;
      if (sidebarContainer && activeElement) {
        const containerRect = sidebarContainer.getBoundingClientRect();
        const activeRect = activeElement.getBoundingClientRect();
        const scrollTop =
          sidebarContainer.scrollTop +
          (activeRect.top - containerRect.top) -
          containerRect.height / 2 +
          activeRect.height / 2;
        sidebarContainer.scrollTo({ top: scrollTop, behavior: "smooth" });
      }
    }, 150);

    return () => {
      clearTimeout(timeout);
    };
  }, [pathname]);

  const { addRecentApp } = useRecentApps();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isQuickCaptureOpen, setIsQuickCaptureOpen] = useState(false);
  const [isShortcutOpen, setIsShortcutOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [_isExpandOpen, setIsExpandOpen] = useState(false);
  const [isRecentOpen, setIsRecentOpen] = useState(false);
  const [isTaskbarOpen, setIsTaskbarOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  const isFinplanPage =
    (isHome && currentMode === "financial") ||
    pathname === "/financial" ||
    pathname === "/w/financial" ||
    pathname === "/financial-planning-and-wealth-management";
  const showInfoControl = true;
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auto-record visited navigation into Recent
  useEffect(() => {
    if (!pathname) return;
    const allNavFlat = navKonsultan.flatMap((g) => g.items);
    const match = allNavFlat.find(
      (i) => i.to === pathname || i.to.split("?")[0] === pathname
    );
    if (match) {
      addRecentApp({ to: match.to, label: match.label });
    } else if (
      pathname === "/value-treated" ||
      pathname === "/valuetreated" ||
      pathname === "/applied-value" ||
      pathname === "/kurasi-wealth"
    ) {
      addRecentApp({
        to: "/value-treated",
        label: "Applied Value Framework",
        category: "Value Treated",
      });
    } else if (pathname === "/kurasi") {
      addRecentApp({
        to: "/kurasi",
        label: "Kurasi Pengetahuan Bisnis",
        category: "Value Treated",
      });
    } else if (pathname === "/") {
      addRecentApp({ to: "/", label: "Launcher Modul", category: "Navigasi" });
    } else if (pathname === "/home") {
      addRecentApp({ to: "/home", label: "Beranda Eksekutif", category: "Navigasi" });
    }
  }, [pathname, addRecentApp]);

  // Global Keyboard Shortcuts (Cmd+K / Ctrl+K, +, Esc) & custom dock events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isInput = tag === "input" || tag === "textarea" || (e.target as HTMLElement)?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if (!isInput && e.key === "+") {
        e.preventDefault();
        setIsQuickCaptureOpen(true);
        setIsShortcutOpen(false);
        setIsTerminalOpen(false);
        setIsExpandOpen(false);
        setIsRecentOpen(false);
        setIsTaskbarOpen(false);
        setIsInfoOpen(false);
      } else if (e.key === "Escape") {
        setIsQuickCaptureOpen(false);
        setIsShortcutOpen(false);
        setIsTerminalOpen(false);
        setIsExpandOpen(false);
        setIsRecentOpen(false);
        setIsTaskbarOpen(false);
        setIsInfoOpen(false);
      }
    };

    const handleOpenQuickCapture = () => {
      setIsQuickCaptureOpen(true);
      setIsShortcutOpen(false);
      setIsTerminalOpen(false);
      setIsExpandOpen(false);
      setIsRecentOpen(false);
      setIsTaskbarOpen(false);
      setIsInfoOpen(false);
    };

    const handleOpenShortcut = () => {
      setIsShortcutOpen(true);
      setIsQuickCaptureOpen(false);
      setIsTerminalOpen(false);
      setIsExpandOpen(false);
      setIsRecentOpen(false);
      setIsTaskbarOpen(false);
      setIsInfoOpen(false);
    };

    const handleOpenTerminal = () => {
      setIsTerminalOpen(true);
      setIsQuickCaptureOpen(false);
      setIsShortcutOpen(false);
      setIsExpandOpen(false);
      setIsRecentOpen(false);
      setIsTaskbarOpen(false);
      setIsInfoOpen(false);
    };

    const handleOpenExpand = () => {
      setIsExpandOpen(true);
      setIsQuickCaptureOpen(false);
      setIsShortcutOpen(false);
      setIsTerminalOpen(false);
      setIsRecentOpen(false);
      setIsTaskbarOpen(false);
      setIsInfoOpen(false);
    };

    const handleOpenRecent = () => {
      setIsRecentOpen((prev) => !prev);
      setIsTaskbarOpen(false);
      setIsQuickCaptureOpen(false);
      setIsShortcutOpen(false);
      setIsTerminalOpen(false);
      setIsExpandOpen(false);
      setIsInfoOpen(false);
    };

    const handleOpenTaskbar = () => {
      setIsTaskbarOpen((prev) => !prev);
      setIsRecentOpen(false);
      setIsQuickCaptureOpen(false);
      setIsShortcutOpen(false);
      setIsTerminalOpen(false);
      setIsExpandOpen(false);
      setIsInfoOpen(false);
    };

    const handleOpenSearch = () => {
      setIsCommandPaletteOpen(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("aio_open_quick_capture", handleOpenQuickCapture);
    window.addEventListener("aio_open_shortcut", handleOpenShortcut);
    window.addEventListener("aio_open_terminal", handleOpenTerminal);
    window.addEventListener("aio_open_expand", handleOpenExpand);
    window.addEventListener("aio_open_recent", handleOpenRecent);
    window.addEventListener("aio_open_taskbar", handleOpenTaskbar);
    window.addEventListener("aio_open_search", handleOpenSearch);

    const handleToast = (e: any) => {
      if (e?.detail) {
        setToastMessage(e.detail);
        setTimeout(() => setToastMessage(null), 3200);
      }
    };
    window.addEventListener("aio_toast", handleToast);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("aio_open_quick_capture", handleOpenQuickCapture);
      window.removeEventListener("aio_open_shortcut", handleOpenShortcut);
      window.removeEventListener("aio_open_terminal", handleOpenTerminal);
      window.removeEventListener("aio_open_expand", handleOpenExpand);
      window.removeEventListener("aio_open_recent", handleOpenRecent);
      window.removeEventListener("aio_open_taskbar", handleOpenTaskbar);
      window.removeEventListener("aio_open_search", handleOpenSearch);
      window.removeEventListener("aio_toast", handleToast);
    };
  }, []);

  return (
    <ShellSidebarProvider value={shellSidebarCtx}>
    <ShellHeaderProvider value={shellHeaderCtx}>
    <ShellSectionsProvider value={shellSectionsCtx}>
    <div className="relative flex h-screen w-full overflow-hidden bg-background text-foreground">

      {/* Sidenav Kiri */}
      <ShellLeftSidebar
        isLeftOpen={isLeftOpen}
        isLeftSidebar75={isLeftSidebar75}
        closeLeftSidebar={closeLeftSidebar}
        toggleLeftSidebar75={toggleLeftSidebar75}
        sidebarView={sidebarView}
        setSidebarView={setSidebarView}
        hasAppSidebar={hasAppSidebar}
        pathname={pathname}
        setIsLeftOpen={setIsLeftOpen}
        currentMode={currentMode}
        blurConfig={blurConfig}
      />

      {/* Sidenav Kanan (Control Center) */}
      <ShellRightDrawer
        isRightOpen={isRightOpen}
        setIsRightOpen={setIsRightOpen}
        rightSidebarTab={rightSidebarTab}
        setRightSidebarTab={setRightSidebarTab}
        favorites={favorites}
        favItems={favItems}
        pathname={pathname}
        fullPath={fullPath}
        toggleFavorite={toggleFavorite}
        blurConfig={blurConfig}
      />

      {/* Panel Bar Atas (Gear Setting) — Reveal Style: diam di layer bawah, terungkap saat pusher utama bergeser turun */}
      <div
        ref={topPanelRef}
        id="top-panel-container"
        aria-hidden={!isTopPanelOpen}
        className={`fixed top-0 right-0 z-10 flex flex-col bg-primary border-b border-white/20 dark:border-white/10 shadow-2xl overflow-hidden transition-[left] duration-300 ease-in-out ${
          isTopPanelOpen
            ? "visible pointer-events-auto"
            : isTopPanelAnimating
              ? "visible pointer-events-none"
              : "invisible pointer-events-none"
        }`}
        style={{
          backgroundColor: "hsl(var(--primary))",
          left: isLeftOpen && isLeftSidebar75 ? "75px" : "0px",
        }}
      >
        <div className="max-h-[80vh] overflow-y-auto no-scrollbar scrollbar-none">
          <TopPanelControlHub
            onClose={() => setIsTopPanelOpen(false)}
          />
        </div>
      </div>

      {/* Pusher Utama (Codrops Reveal st-effect-2): menutupi panel atas saat tertutup dan bergeser turun saat terbuka */}
      <div
        className={`relative z-20 flex flex-1 h-full w-full bg-background transition-transform duration-500 ${
          isTopPanelOpen || isTopPanelAnimating
            ? "shadow-[0_-12px_36px_rgba(0,0,0,0.22)]"
            : ""
        }`}
        style={{
          transform: isTopPanelOpen
            ? `translate3d(0, ${topPanelHeight}px, 0)`
            : isTopPanelAnimating
              ? "translate3d(0, 0, 0)"
              : undefined,
          transitionTimingFunction: "cubic-bezier(0.7, 0, 0.3, 1)",
        }}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === "transform" && !isTopPanelOpen) {
            setIsTopPanelAnimating(false);
          }
        }}
      >
      <main
        id="mainContent"
        className={`relative flex flex-1 flex-col overflow-hidden transition-[margin,width] duration-300 ease-in-out ${
          isLeftOpen && isLeftSidebar75
            ? "ml-[75px] w-[calc(100%-75px)]"
            : "ml-0 w-full"
        }`}
      >
        {(isTopPanelOpen || isRightOpen || (isLeftOpen && !isLeftSidebar75)) && (
          <div
            className="fixed inset-0 z-40 bg-transparent cursor-default"
            onClick={() => {
              setIsTopPanelOpen(false);
              setIsRightOpen(false);
              if (!isLeftSidebar75) {
                setIsLeftOpen(false);
              }
            }}
          />
        )}
        <header ref={headerRef as any} className={`absolute top-0 inset-x-0 ${isTopPanelOpen ? "z-50" : "z-20"} pointer-events-none transition-all duration-300`}>
          <div data-mobile-header="true" className="flex items-center justify-between gap-3 px-3 py-3 sm:px-5 pointer-events-none">
            {/* Bagian Kiri Header: 2 Floating Pills (dot = Sidebar+Home, bar biru = Undo/Refresh/Redo) */}
            <CollapsibleHeaderGroup
              side="left"
              forceShortExpanded={isLeftOpen}
              forceLongExpanded={false}
              dataAttr={{ "data-mobile-header-primary": "true" }}
              shortPill={
                <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-full liquid-glass-header-pill">
                  <button
                    type="button"
                    className={`group relative z-10 size-9 rounded-full aspect-square shrink-0 transition-colors flex items-center justify-center cursor-pointer ${
                      isLeftOpen
                        ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    }`}
                    onClick={() => {
                      if (isLeftOpen) {
                        setIsLeftOpen(false);
                      } else {
                        setIsTopPanelOpen(false);
                        setIsLeftOpen(true);
                        if (!isLeftSidebar75) {
                          setIsRightOpen(false);
                        }
                      }
                    }}
                    title={isLeftOpen ? "Sembunyikan Navigasi" : "Tampilkan Navigasi"}
                    aria-label="Toggle sidebar kiri"
                  >
                    <WindowPositionLeftIcon
                      size={24}
                      showArrow={false}
                      data-anim={isLeftOpen ? "true" : undefined}
                      className="header-anim-panel-left transition-transform duration-300"
                    />
                  </button>

                  <Link
                    to="/"
                    className="group relative z-10 size-9 rounded-full aspect-square shrink-0 transition-colors flex items-center justify-center cursor-pointer text-muted-foreground hover:text-foreground hover:bg-accent"
                    title="Beranda (Home)"
                    aria-label="Beranda"
                  >
                    <Home size={20} className="shrink-0 header-anim-home transition-transform duration-200" />
                  </Link>
                </div>
              }
              longPill={
                <div className="pointer-events-auto flex items-center p-1 rounded-full liquid-glass-header-pill">
                  <HeaderNavControls />
                </div>
              }
            />

            {/* Bagian Kanan Header: 3 Floating Pills */}
            <div data-mobile-header-tools="true" className="flex items-center gap-2 min-w-0">
              {/* Pill Shape Wadah Utama tempat elemen aksi & portal disiapkan */}
              <div
                data-mobile-header-actions="true"
                className={`pointer-events-auto h-[46px] min-h-[46px] w-auto max-w-[calc(100vw-130px)] md:max-w-none rounded-full shrink-0 transition-all duration-300 ease-out ${
                  hasAppHeader || actions ? "flex items-center justify-end" : "hidden"
                } ${
                  hasAppHeader
                    ? "p-0 bg-transparent border-transparent shadow-none overflow-visible"
                    : "liquid-glass-header-pill bg-white/60 dark:bg-zinc-800/60 backdrop-blur-xl border border-white/40 dark:border-white/10 shadow-xs p-1 gap-1.5 overflow-visible"
                }`}
              >
                {actions && (
                  <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                    {actions}
                  </div>
                )}
                <div
                  id="app-header-actions-portal"
                  className="relative z-10 flex items-center justify-end gap-1.5 min-w-0 empty:hidden w-auto shrink-0 overflow-visible no-scrollbar h-full py-0"
                />
              </div>

              {/* Pill 2 & Pill 3 Kanan (bar biru = Info/Sortir/Setting, dot = Bintang+Sidebar Kanan) */}
              <CollapsibleHeaderGroup
                side="right"
                forceLongExpanded={isTopPanelOpen || (showInfoControl && isInfoOpen)}
                forceShortExpanded={isRightOpen}
                longPill={
                  <div className="pointer-events-auto flex items-center p-1 rounded-full liquid-glass-header-pill shrink-0">
                    <HeaderExtraControls
                      isTopPanelOpen={isTopPanelOpen}
                      onToggleTopPanel={() => {
                        setIsTopPanelOpen((prev) => {
                          const next = !prev;
                          if (next) {
                            setIsRightOpen(false);
                            if (!isLeftSidebar75) {
                              setIsLeftOpen(false);
                            }
                          }
                          return next;
                        });
                      }}
                      showInfo={showInfoControl}
                      isInfoOpen={showInfoControl && isInfoOpen}
                      onOpenInfo={() => {
                        if (!showInfoControl) return;
                        setIsInfoOpen((prev) => !prev);
                        setIsQuickCaptureOpen(false);
                        setIsShortcutOpen(false);
                        setIsTerminalOpen(false);
                        setIsExpandOpen(false);
                        setIsRecentOpen(false);
                        setIsTaskbarOpen(false);
                      }}
                    />
                  </div>
                }
                shortPill={
                  <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-full liquid-glass-header-pill shrink-0">
                    <button
                      type="button"
                      data-mobile-hide="true"
                      className="group relative z-10 size-9 rounded-full aspect-square shrink-0 transition-colors flex items-center justify-center cursor-pointer text-muted-foreground hover:text-foreground hover:bg-accent"
                      title="Bintang"
                      aria-label="Bintang"
                    >
                      <Star
                        size={20}
                        className="shrink-0 header-anim-star transition-transform duration-200"
                      />
                    </button>

                    <button
                      type="button"
                      className={`group relative z-10 size-9 rounded-full aspect-square shrink-0 transition-colors flex items-center justify-center cursor-pointer ${
                        isRightOpen
                          ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent"
                      }`}
                      onClick={() => {
                        if (isRightOpen) {
                          setIsRightOpen(false);
                        } else {
                          setIsTopPanelOpen(false);
                          setIsRightOpen(true);
                          if (!isLeftSidebar75) {
                            setIsLeftOpen(false);
                          }
                        }
                      }}
                      title={isRightOpen ? "Sembunyikan Control Center" : "Tampilkan Control Center (Sidebar Kanan)"}
                      aria-label="Toggle sidebar kanan"
                    >
                      <WindowPositionRightIcon
                        size={24}
                        showArrow={false}
                        data-anim={isRightOpen ? "true" : undefined}
                        className="header-anim-panel-right transition-transform duration-300"
                      />
                    </button>
                  </div>
                }
              />
            </div>
          </div>
        </header>

        {/* Progressive Blur (Top & Bottom Viewport Transitions) */}
        {blurConfig.enabled && (
          <>
            <ProgressiveBlur
              direction="top"
              height={96}
              blurLevels={blurLevels}
              tint={blurConfig.tint ? `linear-gradient(to top, transparent 0%, hsl(var(--background) / 0.82) 100%)` : false}
              className="fixed top-0 right-0 z-15 pointer-events-none transition-[left] duration-300 ease-in-out"
              style={{
                left: isLeftOpen && isLeftSidebar75 ? "75px" : "0px",
              }}
            />

            <ProgressiveBlur
              direction="bottom"
              height={isDockMinimized ? 56 : 116}
              blurLevels={blurLevels}
              tint={blurConfig.tint ? `linear-gradient(to bottom, transparent 0%, hsl(var(--background) / 0.88) 100%)` : false}
              className="fixed bottom-0 right-0 z-15 pointer-events-none transition-[left,height] duration-300 ease-in-out"
              style={{
                left: isLeftOpen && isLeftSidebar75 ? "75px" : "0px",
              }}
            />
          </>
        )}

        <div
          data-app-page-content="true"
          className={`flex-1 flex flex-col min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar relative ${
            pathname === "/" ? "px-4 pb-[68px] sm:px-6 sm:pb-[68px]" : "px-3 sm:px-6 pb-[80px]"
          }`}
          style={{ paddingTop: headerHeight }}
        >
          {children}
        </div>
        <AppDock
          sidebarShift={isLeftOpen && isLeftSidebar75}
          onSearch={() => {
            setIsCommandPaletteOpen(true);
            setIsExpandOpen(false);
            setIsQuickCaptureOpen(false);
            setIsShortcutOpen(false);
            setIsTerminalOpen(false);
            setIsRecentOpen(false);
            setIsTaskbarOpen(false);
            setIsInfoOpen(false);
          }}
          onQuickCapture={() => {
            setIsQuickCaptureOpen((prev) => !prev);
            setIsShortcutOpen(false);
            setIsTerminalOpen(false);
            setIsExpandOpen(false);
            setIsRecentOpen(false);
            setIsTaskbarOpen(false);
            setIsInfoOpen(false);
          }}
          onShortcut={() => {
            setIsShortcutOpen((prev) => !prev);
            setIsQuickCaptureOpen(false);
            setIsTerminalOpen(false);
            setIsExpandOpen(false);
            setIsRecentOpen(false);
            setIsTaskbarOpen(false);
            setIsInfoOpen(false);
          }}
          onTerminal={() => {
            setIsTerminalOpen((prev) => !prev);
            setIsQuickCaptureOpen(false);
            setIsShortcutOpen(false);
            setIsExpandOpen(false);
            setIsRecentOpen(false);
            setIsTaskbarOpen(false);
            setIsInfoOpen(false);
          }}
          onExpand={() => {
            setIsExpandOpen((prev) => !prev);
            setIsQuickCaptureOpen(false);
            setIsShortcutOpen(false);
            setIsTerminalOpen(false);
            setIsRecentOpen(false);
            setIsTaskbarOpen(false);
            setIsInfoOpen(false);
          }}
          onCloseExpand={() => setIsExpandOpen(false)}
          onRecent={() => {
            setIsRecentOpen((prev) => !prev);
            setIsTaskbarOpen(false);
            setIsQuickCaptureOpen(false);
            setIsShortcutOpen(false);
            setIsTerminalOpen(false);
            setIsExpandOpen(false);
            setIsInfoOpen(false);
          }}
          onTaskbar={() => {
            setIsTaskbarOpen((prev) => !prev);
            setIsRecentOpen(false);
            setIsQuickCaptureOpen(false);
            setIsShortcutOpen(false);
            setIsTerminalOpen(false);
            setIsExpandOpen(false);
            setIsInfoOpen(false);
          }}
          isQuickCaptureOpen={isQuickCaptureOpen}
          isShortcutOpen={isShortcutOpen}
          isTerminalOpen={isTerminalOpen}
          isExpandOpen={_isExpandOpen}
          isRecentOpen={isRecentOpen}
          isTaskbarOpen={isTaskbarOpen}
          isInfoOpen={isInfoOpen}
        />

        {/* Global Modals */}
        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
        />
        <QuickCaptureModal
          isOpen={isQuickCaptureOpen}
          onClose={() => setIsQuickCaptureOpen(false)}
          onSuccess={(msg) => {
            setToastMessage(msg);
            setTimeout(() => setToastMessage(null), 3000);
          }}
        />
        <ShortcutModal
          isOpen={isShortcutOpen}
          onClose={() => setIsShortcutOpen(false)}
          onOpenQuickCapture={() => setIsQuickCaptureOpen(true)}
        />
        <TerminalModal
          isOpen={isTerminalOpen}
          onClose={() => setIsTerminalOpen(false)}
        />
        <RecentModal
          isOpen={isRecentOpen}
          onClose={() => setIsRecentOpen(false)}
        />
        <TaskbarModal
          isOpen={isTaskbarOpen}
          onClose={() => setIsTaskbarOpen(false)}
        />
        <InfoModal
          isOpen={showInfoControl && isInfoOpen}
          onClose={() => setIsInfoOpen(false)}
          categories={headerCategories}
          activeCategory={headerActiveCategory}
          mode={isFinplanPage ? "finplan-definitions" : "template-spec"}
          pageTemplateInfo={pageTemplateInfo}
          pathname={pathname}
          search={location.searchStr || ""}
          currentMode={currentMode}
          pageTitle={_title}
        />

        {/* Notification Toast */}
        {toastMessage && (
          <div className="fixed bottom-20 sm:bottom-24 right-4 sm:right-6 z-50 bg-foreground text-background text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <CheckCircle2 size={15} className="text-emerald-500" />
            <span>{toastMessage}</span>
          </div>
        )}
      </main>
      </div>
    </div>
    </ShellSectionsProvider>
    </ShellHeaderProvider>
    </ShellSidebarProvider>
  );
}
