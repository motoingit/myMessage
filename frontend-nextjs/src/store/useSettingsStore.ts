import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserPreferences } from '@/types';

interface SettingsState {
  themeMode: 'light' | 'dark';
  accentColor: string;
  wallpaperId: string;
  customWallpaperUrl?: string;
  sounds: {
    keystroke: string;
    alert: string;
    background: string;
  };
  setThemeMode: (mode: 'light' | 'dark') => void;
  setAccentColor: (color: string) => void;
  setWallpaperId: (id: string) => void;
  setCustomWallpaperUrl: (url?: string) => void;
  setSounds: (sounds: Partial<SettingsState['sounds']>) => void;
  setAllPreferences: (prefs: UserPreferences) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: 'dark', // Default dark
      accentColor: '#007aff', // Default iMessage Blue
      wallpaperId: 'none',
      sounds: {
        keystroke: 'default',
        alert: 'default',
        background: 'none',
      },
      setThemeMode: (themeMode) => set({ themeMode }),
      setAccentColor: (accentColor) => set({ accentColor }),
      setWallpaperId: (wallpaperId) => set({ wallpaperId }),
      setCustomWallpaperUrl: (customWallpaperUrl) => set({ customWallpaperUrl }),
      setSounds: (sounds) => set((state) => ({ sounds: { ...state.sounds, ...sounds } })),
      setAllPreferences: (prefs) => set({
        themeMode: prefs.themeMode,
        accentColor: prefs.accentColor,
        wallpaperId: prefs.wallpaperId,
        customWallpaperUrl: prefs.customWallpaperUrl,
        sounds: prefs.sounds,
      }),
    }),
    {
      name: 'mymessage-settings', // LocalStorage key
    }
  )
);
