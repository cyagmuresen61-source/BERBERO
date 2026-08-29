import React, { createContext, useContext, useState, useEffect } from 'react';

export type AppTheme = 'dark-luxury' | 'light-stone' | 'amber-gold' | 'midnight-blue';

export interface ThemeConfig {
  id: AppTheme;
  name: string;
  tagline: string;
  icon: string;
  bgClass: string;
  cardClass: string;
  headerClass: string;
  textPrimary: string;
  textSecondary: string;
  accentClass: string;
  accentBadge: string;
  borderClass: string;
}

export const THEME_CONFIGS: Record<AppTheme, ThemeConfig> = {
  'dark-luxury': {
    id: 'dark-luxury',
    name: 'Gece & Lüks Koyu',
    tagline: 'Klasik koyu berber salonu atmosferi',
    icon: '🌙',
    bgClass: 'bg-[#0B0F17]',
    cardClass: 'bg-[#151D2A] border-slate-800/80 text-white',
    headerClass: 'bg-[#0F172A]/95 border-amber-500/20 text-white',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-400',
    accentClass: 'from-amber-500 to-amber-600 text-slate-950',
    accentBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    borderClass: 'border-slate-800',
  },
  'light-stone': {
    id: 'light-stone',
    name: 'Aydınlık Taş & Mermer',
    tagline: 'Ferah, modern ve aydınlık salon tasarımı',
    icon: '☀️',
    bgClass: 'bg-[#F8FAFC]',
    cardClass: 'bg-white border-slate-200 text-slate-900 shadow-sm',
    headerClass: 'bg-white/95 border-slate-200 text-slate-900 shadow-sm',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-600',
    accentClass: 'from-amber-600 to-amber-700 text-white',
    accentBadge: 'bg-amber-50 text-amber-800 border-amber-200',
    borderClass: 'border-slate-200',
  },
  'amber-gold': {
    id: 'amber-gold',
    name: 'Kehribar & Klasik Altın',
    tagline: 'Geleneksel Urfa kehribarı ve altın esnaf tonları',
    icon: '✨',
    bgClass: 'bg-[#18130C]',
    cardClass: 'bg-[#241B10] border-amber-900/60 text-amber-50 shadow-md',
    headerClass: 'bg-[#1A120B]/95 border-amber-500/30 text-amber-100',
    textPrimary: 'text-amber-100',
    textSecondary: 'text-amber-300/70',
    accentClass: 'from-amber-400 via-amber-500 to-yellow-600 text-slate-950',
    accentBadge: 'bg-amber-400/20 text-amber-300 border-amber-400/40',
    borderClass: 'border-amber-900/50',
  },
  'midnight-blue': {
    id: 'midnight-blue',
    name: 'Geceyarısı Safir',
    tagline: 'Modern teknolojik mavi ve koyu lacivert tonlar',
    icon: '🌌',
    bgClass: 'bg-[#0A101D]',
    cardClass: 'bg-[#131E33] border-indigo-900/50 text-indigo-50 shadow-md',
    headerClass: 'bg-[#0E172B]/95 border-indigo-500/30 text-indigo-100',
    textPrimary: 'text-indigo-50',
    textSecondary: 'text-indigo-200/70',
    accentClass: 'from-indigo-500 to-sky-500 text-white',
    accentBadge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    borderClass: 'border-indigo-900/60',
  },
};

interface ThemeContextType {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  config: ThemeConfig;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'berbero_theme_pref';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as AppTheme;
    if (saved && THEME_CONFIGS[saved]) {
      return saved;
    }
    return 'dark-luxury';
  });

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const config = THEME_CONFIGS[theme];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, config }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
