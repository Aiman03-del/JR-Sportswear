"use client";
import {
  createContext, useCallback, useContext, useEffect, useState, type ReactNode,
} from "react";
import {
  defaultSiteSettings, getSiteSettings, type SiteSettings,
} from "./api";

// Store settings edited in /admin/settings, loaded client-side with
// lib/site.ts defaults shown instantly (no SSR/build dependency).
interface SettingsCtx {
  settings: SiteSettings;
  settingsLoading: boolean;
  refreshSettings: () => Promise<void>;
  setSettings: (s: SiteSettings) => void;
}

const Ctx = createContext<SettingsCtx>({
  settings: defaultSiteSettings,
  settingsLoading: true,
  refreshSettings: async () => {},
  setSettings: () => {},
});

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [settingsLoading, setSettingsLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      setSettings(await getSiteSettings());
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <Ctx.Provider value={{ settings, settingsLoading, refreshSettings, setSettings }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSiteSettings(): SettingsCtx {
  return useContext(Ctx);
}
