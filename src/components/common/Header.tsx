import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';
import { UserAvatar } from './UserAvatar.tsx';
import { Scissors, User as UserIcon, ShieldCheck, LogOut, ChevronDown, Store, Calendar, UserCheck } from 'lucide-react';
import { motion } from 'motion/react';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentPath, onNavigate }) => {
  const { user, business, logout } = useAuth();
  const { config, theme } = useTheme();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const getRoleBadge = () => {
    if (!user) return null;
    switch (user.role) {
      case 'SUPER_ADMIN':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            Süper Admin
          </span>
        );
      case 'BUSINESS_OWNER':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
            <Store className="w-3.5 h-3.5" />
            İşletme Sahibi {business ? `(${business.name})` : ''}
          </span>
        );
      case 'EMPLOYEE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
            <UserCheck className="w-3.5 h-3.5" />
            Çalışan Berber {business ? `(${business.name})` : ''}
          </span>
        );
      case 'CUSTOMER':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            <UserIcon className="w-3.5 h-3.5" />
            Müşteri
          </span>
        );
    }
  };

  const isLight = theme === 'light-stone';

  return (
    <header className={`sticky top-0 z-40 backdrop-blur-md transition-colors shadow-lg ${
      isLight ? 'bg-white/95 border-b border-slate-200 text-slate-900 shadow-slate-200/50' : 'bg-[#0F172A]/95 border-b border-amber-500/20 text-white shadow-black/30'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Brand Logo & Navigation */}
          <div className="flex items-center gap-6">
            <button
              id="brand-logo-btn"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-3 group text-left focus:outline-none"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 flex items-center justify-center text-slate-950 font-extrabold shadow-lg shadow-amber-950/40 transition-transform group-hover:scale-105 border border-amber-300/40">
                <Scissors className="w-5 h-5 text-slate-950" />
              </div>
              <div>
                <span className={`text-lg sm:text-xl font-extrabold tracking-tight block leading-tight ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}>
                  BERBER<span className="text-amber-500">O</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-amber-500 block">
                  Şanlıurfa Randevu Sistemi
                </span>
              </div>
            </button>

            {/* Quick Links based on user role */}
            <nav className="hidden md:flex items-center gap-1.5 text-xs font-bold">
              <button
                id="nav-discover-btn"
                onClick={() => onNavigate('/')}
                className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                  currentPath === '/' || currentPath === '/discover'
                    ? 'text-amber-500 bg-amber-500/15 border border-amber-500/30 font-extrabold shadow-xs'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Berberleri Keşfet</span>
              </button>

              {user && (user.role === 'BUSINESS_OWNER' || user.role === 'EMPLOYEE') && (
                <button
                  id="nav-business-btn"
                  onClick={() => onNavigate(business && !business.isOnboarded ? '/business/onboarding' : '/business/dashboard')}
                  className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                    currentPath.startsWith('/business')
                      ? 'text-amber-500 bg-amber-500/15 border border-amber-500/30 font-extrabold'
                      : isLight
                      ? 'text-slate-600 hover:text-amber-600 hover:bg-slate-100'
                      : 'text-slate-300 hover:text-amber-400 hover:bg-slate-800/60'
                  }`}
                >
                  <Store className="w-3.5 h-3.5 text-amber-500" />
                  <span>İşletme Paneli</span>
                </button>
              )}

              {user && user.role === 'SUPER_ADMIN' && (
                <button
                  id="nav-admin-btn"
                  onClick={() => onNavigate('/admin')}
                  className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                    currentPath === '/admin'
                      ? 'text-rose-400 bg-rose-500/15 border border-rose-500/30 font-extrabold'
                      : isLight
                      ? 'text-slate-600 hover:text-rose-600 hover:bg-slate-100'
                      : 'text-slate-300 hover:text-rose-400 hover:bg-slate-800/60'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />
                  <span>Süper Admin</span>
                </button>
              )}
            </nav>
          </div>

          {/* Right: Theme Selector & User Actions */}
          <div className="flex items-center gap-3">
            {/* Visual Theme Selector (Panel & Global) */}
            <ThemeToggle />

            {/* Auth Buttons or User Avatar */}
            {user ? (
              <div className="relative">
                <button
                  id="user-profile-menu-btn"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className={`flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl transition-all focus:outline-none border cursor-pointer ${
                    isLight
                      ? 'border-slate-300 bg-slate-100 hover:bg-slate-200'
                      : 'border-slate-700/60 hover:bg-slate-800'
                  }`}
                >
                  <UserAvatar
                    name={user.name}
                    avatar={user.avatar}
                    size="sm"
                  />
                  <div className="hidden sm:block text-left">
                    <div className={`text-xs font-bold leading-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>{user.name}</div>
                    <div className="text-[10px] text-amber-500 font-semibold">{user.role}</div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {showUserMenu && (
                  <div className={`absolute right-0 mt-2 w-64 rounded-2xl shadow-2xl border py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 ${
                    isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0F172A] border-amber-500/30 text-white'
                  }`}>
                    <div className={`px-4 py-2.5 border-b ${isLight ? 'border-slate-100' : 'border-slate-800'}`}>
                      <p className="text-xs font-extrabold">{user.name}</p>
                      <p className="text-xs text-slate-400 truncate">{user.email}</p>
                      <div className="mt-2">{getRoleBadge()}</div>
                    </div>

                    <div className="py-1">
                      {user.role === 'CUSTOMER' && (
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('/discover?tab=appointments');
                          }}
                          className={`w-full text-left px-4 py-2.5 text-xs flex items-center gap-2 transition-colors ${
                            isLight ? 'hover:bg-slate-50 text-slate-700' : 'hover:bg-slate-800 text-slate-200'
                          }`}
                        >
                          <Calendar className="w-4 h-4 text-amber-500" />
                          <span>Randevularım & Ziyaret Geçmişim</span>
                        </button>
                      )}

                      {(user.role === 'BUSINESS_OWNER' || user.role === 'EMPLOYEE') && (
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate(business && !business.isOnboarded ? '/business/onboarding' : '/business/dashboard');
                          }}
                          className={`w-full text-left px-4 py-2.5 text-xs flex items-center gap-2 transition-colors ${
                            isLight ? 'hover:bg-slate-50 text-slate-700' : 'hover:bg-slate-800 text-slate-200'
                          }`}
                        >
                          <Store className="w-4 h-4 text-amber-500" />
                          <span>İşletme Yönetimi & Salon Ayarları</span>
                        </button>
                      )}

                      {user.role === 'SUPER_ADMIN' && (
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('/admin');
                          }}
                          className="w-full text-left px-4 py-2.5 text-xs text-rose-400 hover:bg-slate-800 flex items-center gap-2"
                        >
                          <ShieldCheck className="w-4 h-4 text-rose-400" />
                          <span>Süper Admin Paneli</span>
                        </button>
                      )}
                    </div>

                    <div className={`pt-1 border-t ${isLight ? 'border-slate-100' : 'border-slate-800'}`}>
                      <button
                        id="logout-btn"
                        onClick={async () => {
                          setShowUserMenu(false);
                          await logout();
                          onNavigate('/login');
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-red-500 hover:bg-red-500/10 flex items-center gap-2 font-bold transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Çıkış Yap</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  id="header-login-btn"
                  onClick={() => onNavigate('/login')}
                  className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all border ${
                    isLight
                      ? 'text-slate-800 bg-slate-100 hover:bg-slate-200 border-slate-300'
                      : 'text-slate-200 bg-slate-800 hover:bg-slate-700 border-slate-700'
                  }`}
                >
                  Giriş Yap
                </button>
                <button
                  id="header-register-btn"
                  onClick={() => onNavigate('/register/customer')}
                  className="px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 rounded-xl shadow-lg shadow-amber-950/40 transition-all hover:scale-102 active:scale-98"
                >
                  Kayıt Ol
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
