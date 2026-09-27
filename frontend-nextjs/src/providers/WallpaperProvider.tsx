'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useSettingsStore } from '@/store/useSettingsStore';

// Preset wallpapers mappings (to matching assets in /public/wallpapers/)
export const WALLPAPER_PRESETS: Record<string, string> = {
  'blue-gradient': '/wallpapers/wallpaper-blue-gradient.jpg',
  'dark-blur': '/wallpapers/wallpaper-dark-blur.jpg',
  'nature': '/wallpapers/wallpaper-nature.jpg',
};

interface WallpaperContextType {
  activeWallpaperUrl: string | null;
}

const WallpaperContext = createContext<WallpaperContextType | null>(null);

export function WallpaperProvider({ children }: { children: React.ReactNode }) {
  const { wallpaperId, customWallpaperUrl } = useSettingsStore();
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    if (wallpaperId === 'custom' && customWallpaperUrl) {
      setActiveUrl(customWallpaperUrl);
    } else if (WALLPAPER_PRESETS[wallpaperId]) {
      setActiveUrl(WALLPAPER_PRESETS[wallpaperId]);
    } else {
      setActiveUrl(null);
    }
  }, [wallpaperId, customWallpaperUrl, mounted]);

  return (
    <WallpaperContext.Provider value={{ activeWallpaperUrl: activeUrl }}>
      {children}
    </WallpaperContext.Provider>
  );
}

export function useWallpaper() {
  const context = useContext(WallpaperContext);
  if (!context) {
    throw new Error('useWallpaper must be used within a WallpaperProvider');
  }
  return context;
}
