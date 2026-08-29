import React, { useState, useRef, useEffect } from 'react';
import { useTheme, THEME_CONFIGS, AppTheme } from '../../context/ThemeContext.tsx';
import { Palette, Check, Sparkles } from 'lucide-react';

interface ThemeToggleProps {
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ compact = false }) => {
  const { theme, setTheme, config } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const themesList = Object.values(THEME_CONFIGS);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        id="theme-toggle-btn"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-500/30 bg-black/20 hover:bg-black/30 backdrop-blur-md text-xs font-bold transition-all shadow-xs"
        title="Görsel Tema Seçenekleri"
      >
        <span className="text-sm leading-none">{config.icon}</span>
        {!compact && (
          <span className="hidden sm:inline font-semibold opacity-90">
            {config.name.split(' ')[0]}
          </span>
        )}
        <Palette className="w-3.5 h-3.5 opacity-70 text-amber-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0F172A] border border-amber-500/30 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 backdrop-blur-xl">
          <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" />
              Tema Seçimi
            </span>
            <span className="text-[10px] text-slate-400">BERBERO Stilleri</span>
          </div>

          <div className="py-1 space-y-1">
            {themesList.map((t) => {
              const isSelected = theme === t.id;
              return (
                <button
                  key={t.id}
                  id={`theme-option-${t.id}`}
                  onClick={() => {
                    setTheme(t.id as AppTheme);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between transition-all ${
                    isSelected
                      ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{t.icon}</span>
                    <div>
                      <div className="font-bold leading-tight">{t.name}</div>
                      <div className="text-[10px] text-slate-400">{t.tagline}</div>
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
