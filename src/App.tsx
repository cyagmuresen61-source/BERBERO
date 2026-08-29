import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.tsx';
import { Header } from './components/common/Header.tsx';
import { UnifiedLoginPage } from './components/auth/UnifiedLoginPage.tsx';
import { CustomerRegisterPage } from './components/auth/CustomerRegisterPage.tsx';
import { BusinessRegisterPage } from './components/auth/BusinessRegisterPage.tsx';
import { BusinessOnboardingPage } from './components/business/BusinessOnboardingPage.tsx';
import { BusinessDashboardPage } from './components/business/BusinessDashboardPage.tsx';
import { CustomerDiscoveryPage } from './components/customer/CustomerDiscoveryPage.tsx';
import { SuperAdminPage } from './components/admin/SuperAdminPage.tsx';
import { ShieldAlert, AlertTriangle, ArrowRight, Home } from 'lucide-react';

function AppContent() {
  const { user, business, isLoading } = useAuth();
  const { theme } = useTheme();
  
  // Clean URL synchronization
  const [currentPath, setCurrentPath] = useState<string>(() => {
    return window.location.pathname || '/';
  });

  const [authError, setAuthError] = useState<string | null>(null);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    setAuthError(null);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const isLight = theme === 'light-stone';

  if (isLoading) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center transition-colors ${
        isLight ? 'bg-slate-50 text-slate-800' : 'bg-[#0B1120] text-slate-200'
      }`}>
        <div className="w-10 h-10 border-3 border-slate-700 border-t-amber-500 rounded-full animate-spin mb-4"></div>
        <p className="text-xs font-semibold">BERBERO yükleniyor...</p>
      </div>
    );
  }

  // ----------------------------------------------------
  // ROUTE RESOLUTION & SERVER-SIDE AUTHORIZATION GUARDS
  // ----------------------------------------------------

  const renderRoute = () => {
    // 1. Unified Login
    if (currentPath === '/login') {
      return <UnifiedLoginPage onNavigate={navigate} />;
    }

    // 2. Customer Registration
    if (currentPath === '/register/customer') {
      return <CustomerRegisterPage onNavigate={navigate} />;
    }

    // 3. Business Registration
    if (currentPath === '/register/business') {
      return <BusinessRegisterPage onNavigate={navigate} />;
    }

    // 4. Super Admin Panel
    if (currentPath === '/admin') {
      if (!user || user.role !== 'SUPER_ADMIN') {
        return (
          <div className="max-w-xl mx-auto py-16 px-4 text-center">
            <div className="bg-white rounded-2xl border border-red-200 p-8 shadow-sm">
              <div className="w-14 h-14 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-extrabold text-stone-900">403 Forbidden: Yetkisiz Erişim</h2>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                Admin paneline yalnızca <strong>SUPER_ADMIN</strong> yetkisine sahip hesaplar erişebilir. Mevcut oturum rolünüz: <span className="font-mono font-bold text-stone-800">{user?.role || 'Giriş Yapılmamış'}</span>.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={() => navigate('/')}
                  className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Home className="w-3.5 h-3.5" />
                  Ana Sayfaya Dön
                </button>
                {!user && (
                  <button
                    onClick={() => navigate('/login')}
                    className="px-5 py-2.5 bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                  >
                    Giriş Yap
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      }
      return <SuperAdminPage onNavigate={navigate} />;
    }

    // 5. Business Onboarding
    if (currentPath === '/business/onboarding') {
      if (!user || user.role !== 'BUSINESS_OWNER') {
        return (
          <div className="max-w-xl mx-auto py-16 px-4 text-center">
            <div className="bg-white rounded-2xl border border-amber-200 p-8 shadow-sm">
              <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-extrabold text-stone-900">İşletme Yetkisi Gerekli</h2>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                İşletme kurulum sihirbazına yalnızca işletme sahipleri erişebilir.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={() => navigate('/')}
                  className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold"
                >
                  Ana Sayfaya Dön
                </button>
                <button
                  onClick={() => navigate('/register/business')}
                  className="px-5 py-2.5 bg-amber-600 text-white rounded-xl text-xs font-bold"
                >
                  İşletme Hesabı Aç
                </button>
              </div>
            </div>
          </div>
        );
      }
      return <BusinessOnboardingPage onNavigate={navigate} />;
    }

    // 6. Business Dashboard
    if (currentPath.startsWith('/business')) {
      if (!user || (user.role !== 'BUSINESS_OWNER' && user.role !== 'EMPLOYEE')) {
        return (
          <div className="max-w-xl mx-auto py-16 px-4 text-center">
            <div className="bg-white rounded-2xl border border-red-200 p-8 shadow-sm">
              <div className="w-14 h-14 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-extrabold text-stone-900">403 Forbidden: İşletme Paneline Erişim Engellendi</h2>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                Müşteri hesapları işletme yönetim paneline erişemez. Gerçek rolünüz sunucu tarafında <strong>CUSTOMER</strong> olarak doğrulanmıştır.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={() => navigate('/')}
                  className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Home className="w-3.5 h-3.5" />
                  Müşteri Paneline Dön
                </button>
              </div>
            </div>
          </div>
        );
      }
      return <BusinessDashboardPage onNavigate={navigate} />;
    }

    // 7. Customer Discovery / Appointments (Default: / or /discover)
    const initialTab = currentPath.includes('tab=appointments') ? 'appointments' : undefined;
    return <CustomerDiscoveryPage onNavigate={navigate} initialTab={initialTab} />;
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors antialiased selection:bg-amber-500 selection:text-slate-950 ${
      isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#0B1120] text-slate-100'
    }`}>
      <Header currentPath={currentPath} onNavigate={navigate} />
      <main className="flex-1">
        {renderRoute()}
      </main>
      
      {/* Global Security Footer */}
      <footer className={`py-6 text-center text-xs border-t transition-colors ${
        isLight ? 'bg-white border-slate-200 text-slate-500' : 'bg-[#0F172A] border-slate-800/80 text-slate-400'
      }`}>
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-gradient-to-r from-amber-500 to-amber-600 rounded flex items-center justify-center text-slate-950 text-[10px] font-black">
              B
            </div>
            <span className={`font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>BERBERO</span>
            <span>—</span>
            <span>Şanlıurfa Berber & Kuaför Randevu ve Yönetim Platformu</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono opacity-80">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              Server Auth Guard Active
            </span>
            <span>•</span>
            <span>Kalıcı Veritabanı & Güvenli Oturum</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
