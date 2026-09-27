export interface UserPreferences {
  themeMode: 'light' | 'dark';
  accentColor: string;
  wallpaperId: string;
  customWallpaperUrl?: string;
  sounds: {
    keystroke: string;
    alert: string;
    background: string;
  };
}

export interface UserProfile {
  clerkId: string;
  email: string;
  name: string;
  avatarUrl: string;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}
