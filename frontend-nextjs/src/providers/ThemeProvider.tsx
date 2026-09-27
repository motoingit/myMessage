'use client';

import { useEffect, useState } from 'react';
import { useSettingsStore } from '@/store/useSettingsStore';

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { themeMode, accentColor } = useSettingsStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    // Apply dark/light theme attribute to root element
    document.documentElement.setAttribute('data-theme', themeMode);
    
    // Set custom accent color CSS property
    document.documentElement.style.setProperty('--accent-color', accentColor);
  }, [themeMode, accentColor, mounted]);

  return <>{children}</>;
}
