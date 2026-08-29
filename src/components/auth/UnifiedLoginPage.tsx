import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { Scissors, User as UserIcon, Store, Lock, Mail, ArrowRight, Sparkles, CheckCircle2, AlertCircle, Phone, Eye, EyeOff, ShieldCheck, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UnifiedLoginPageProps {
  onNavigate: (path: string) => void;
}

type SelectedLoginRole = 'CUSTOMER' | 'BUSINESS_OWNER';

export const UnifiedLoginPage: React.FC<UnifiedLoginPageProps> = ({ onNavigate }) => {
  const { login } = useAuth();
  const { theme } = useTheme();

  const [selectedRole, setSelectedRole] = useState<SelectedLoginRole>('CUSTOMER');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRoleSelect = (role: SelectedLoginRole) => {
    setSelectedRole(role);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!identifier.trim() || !password.trim()) {
      setErrorMessage('Lütfen e-posta / telefon ve şifrenizi giriniz.');
      return;
    }

    setLoading(true);

    try {
      const res = await login(identifier.trim(), password);
      if (res.success && res.redirectUrl) {
        onNavigate(res.redirectUrl);
      } else {
        setErrorMessage(res.error || 'Giriş yapılamadı. Bilgilerinizi kontrol ediniz.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Giriş sırasında bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const isLight = theme === 'light-stone';

  return (
    <div className={`min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row transition-colors relative overflow-hidden ${
      isLight ? 'bg-slate-50' : 'bg-[#0B0F17]'
    }`}>
      {/* Background Animated Ambient Lights (Performance optimized with CSS transform & opacity) */}
      <div className="absolute top-1/4 left-10 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none animate-pulse duration-1000"></div>
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-amber-600/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Left side: Brand, Hero Showcase & Slogan (Desktop) */}
      <div className={`hidden lg:flex lg:w-1/2 p-12 xl:p-16 flex-col justify-between relative overflow-hidden ${
        isLight ? 'bg-slate-900 text-white' : 'bg-[#0F172A] text-white border-r border-amber-500/20'
      }`}>
        {/* Top Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="w-10 h-10 bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 rounded-xl flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/30 border border-amber-300/40"
          >
            <Scissors className="w-5 h-5 text-slate-950" />
          </motion.div>
          <div>
            <div className="text-2xl font-black tracking-tight text-white">
              BERBER<span className="text-amber-400">O</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
              Şanlıurfa Berber & Randevu Platformu
            </div>
          </div>
        </div>

        {/* Center Content: Slogan & Highlights */}
        <div className="relative z-10 my-auto py-8 max-w-lg">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold mb-6 backdrop-blur-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Şanlıurfa'nın 1 Numaralı Berber Ekosistemi</span>
          </motion.div>

          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="text-4xl xl:text-5xl font-black tracking-tight leading-tight text-white mb-6"
          >
            Berberini arama.<br />
            <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500 bg-clip-text text-transparent">
              Uygulamadan sor.
            </span>
          </motion.h1>

          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="text-slate-300 text-sm xl:text-base leading-relaxed mb-8"
          >
            İster saç kesimi için Haliliye, Karaköprü veya Eyyübiye'de anında müsait berber bulup randevu al, ister salonunu tek panelden profesyonelce yönet ve müşteri yorumlarıyla zirveye çık.
          </motion.p>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="bg-slate-800/80 border border-slate-700/70 p-4 rounded-2xl backdrop-blur-sm shadow-md"
            >
              <div className="text-amber-400 font-bold text-sm mb-1.5 flex items-center gap-1.5">
                <span className="p-1 rounded-lg bg-amber-500/20 text-amber-400">👤</span> Müşteriler İçin
              </div>
              <div className="text-slate-300 text-xs leading-relaxed">
                Müsait saatleri canlı gör, berberleri puanla, gerçek müşteri değerlendirmelerini incele.
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="bg-slate-800/80 border border-slate-700/70 p-4 rounded-2xl backdrop-blur-sm shadow-md"
            >
              <div className="text-amber-400 font-bold text-sm mb-1.5 flex items-center gap-1.5">
                <span className="p-1 rounded-lg bg-amber-500/20 text-amber-400">✂️</span> Berber Salonları İçin
              </div>
              <div className="text-slate-300 text-xs leading-relaxed">
                Verileriniz tamamen güvende. Müşteri randevuları, gelir tablosu ve yüksek puanla öne çıkma.
              </div>
            </motion.div>
          </div>

          {/* Social Proof Stack */}
          <div className="flex items-center gap-4 pt-2">
            <div className="flex items-center gap-1 text-amber-400">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <div className="text-xs sm:text-sm text-slate-300">
              Şanlıurfa genelinde <strong className="text-white font-bold">4.9 / 5.0</strong> müşteri memnuniyeti
            </div>
          </div>
        </div>

        {/* Bottom Note */}
        <div className="relative z-10 text-xs text-slate-400 flex items-center gap-2 border-t border-slate-800 pt-6">
          <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Uçtan Uca Güvenli & Gizli:</strong> Tüm işletme ve müşteri verileri şifrelenmiş olarak bağımsız saklanır.
          </span>
        </div>
      </div>

      {/* Right side: Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8 lg:p-12 z-10">
        <div className="w-full max-w-md">
          {/* Mobile Header */}
          <div className="lg:hidden text-center mb-6">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-950/40 mb-2.5">
              <Scissors className="w-6 h-6 text-slate-950" />
            </div>
            <h2 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
              BERBER<span className="text-amber-500">O</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 font-medium">
              Berberini arama. <span className="text-amber-500 font-bold">Uygulamadan sor.</span>
            </p>
          </div>

          {/* Login Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={`rounded-3xl border p-6 sm:p-8 shadow-2xl backdrop-blur-xl ${
              isLight
                ? 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-200/50'
                : 'bg-[#151D2A]/90 border-amber-500/20 text-white shadow-slate-950/60'
            }`}
          >
            <div className="mb-6">
              <h3 className={`text-2xl font-black tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Giriş Yap
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                BERBERO hesabınıza erişmek için bilgilerinizi giriniz.
              </p>
            </div>

            {/* Error Alert */}
            <AnimatePresence>
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-5 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs sm:text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>{errorMessage}</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Role Selection Tabs */}
            <div className="mb-6">
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                Giriş Türü
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Customer Option */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  id="role-select-customer"
                  onClick={() => handleRoleSelect('CUSTOMER')}
                  className={`p-3.5 rounded-2xl border text-left transition-all relative ${
                    selectedRole === 'CUSTOMER'
                      ? 'border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30 shadow-md'
                      : isLight
                      ? 'border-slate-200 hover:border-slate-300 bg-slate-50'
                      : 'border-slate-800 hover:border-slate-700 bg-slate-900/50 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base">👤</span>
                      <span className={`font-bold text-xs sm:text-sm ${
                        selectedRole === 'CUSTOMER' ? 'text-amber-400' : isLight ? 'text-slate-900' : 'text-white'
                      }`}>
                        Müşteri
                      </span>
                    </div>
                    {selectedRole === 'CUSTOMER' && (
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Randevu al & değerlendir
                  </p>
                </motion.button>

                {/* Business Owner Option */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  id="role-select-business"
                  onClick={() => handleRoleSelect('BUSINESS_OWNER')}
                  className={`p-3.5 rounded-2xl border text-left transition-all relative ${
                    selectedRole === 'BUSINESS_OWNER'
                      ? 'border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30 shadow-md'
                      : isLight
                      ? 'border-slate-200 hover:border-slate-300 bg-slate-50'
                      : 'border-slate-800 hover:border-slate-700 bg-slate-900/50 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base">✂️</span>
                      <span className={`font-bold text-xs sm:text-sm ${
                        selectedRole === 'BUSINESS_OWNER' ? 'text-amber-400' : isLight ? 'text-slate-900' : 'text-white'
                      }`}>
                        İşletme Sahibi
                      </span>
                    </div>
                    {selectedRole === 'BUSINESS_OWNER' && (
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Salon & randevu yönetimi
                  </p>
                </motion.button>
              </div>
            </div>

            {/* Credentials Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  E-posta veya Telefon
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    {identifier.includes('@') ? <Mail className="w-4 h-4 text-amber-400" /> : <Phone className="w-4 h-4 text-amber-400" />}
                  </div>
                  <input
                    id="login-identifier-input"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={selectedRole === 'CUSTOMER' ? 'ornek@musteri.com veya 0541...' : 'ornek@berber.com veya 0542...'}
                    className={`w-full pl-10 pr-3.5 py-3 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/30 ${
                      isLight
                        ? 'bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-amber-500'
                        : 'bg-[#0F172A] border border-slate-800 text-white placeholder:text-slate-500 focus:border-amber-500 shadow-inner'
                    }`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Şifre
                  </label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4 text-amber-400" />
                  </div>
                  <input
                    id="login-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full pl-10 pr-10 py-3 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/30 ${
                      isLight
                        ? 'bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-amber-500'
                        : 'bg-[#0F172A] border border-slate-800 text-white placeholder:text-slate-500 focus:border-amber-500 shadow-inner'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Dynamic Lively Submit Button */}
              <motion.button
                whileHover={{ scale: 1.01, boxShadow: '0 10px 25px -5px rgba(245, 158, 11, 0.4)' }}
                whileTap={{ scale: 0.98 }}
                id="login-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 text-sm font-black rounded-xl shadow-lg shadow-amber-950/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer relative overflow-hidden group"
              >
                {/* Subtle shimmer effect */}
                <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform ease-out"></div>

                {loading ? (
                  <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Giriş Yap</span>
                    <ArrowRight className="w-4 h-4 text-slate-950" />
                  </>
                )}
              </motion.button>
            </form>

            {/* Registration Options */}
            <div className={`mt-6 pt-6 border-t text-center ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <p className="text-xs text-slate-400 mb-3 font-medium">Henüz bir BERBERO hesabınız yok mu?</p>
              <div className="grid grid-cols-2 gap-2.5">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  id="register-customer-link-btn"
                  type="button"
                  onClick={() => onNavigate('/register/customer')}
                  className={`px-3 py-2.5 text-xs font-bold rounded-xl transition-all border ${
                    isLight
                      ? 'text-slate-800 bg-slate-100 hover:bg-slate-200 border-slate-300'
                      : 'text-slate-200 bg-slate-800/80 hover:bg-slate-800 border-slate-700'
                  }`}
                >
                  👤 Müşteri Kaydı
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  id="register-business-link-btn"
                  type="button"
                  onClick={() => onNavigate('/register/business')}
                  className="px-3 py-2.5 text-xs font-bold text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 rounded-xl transition-all border border-amber-500/30"
                >
                  ✂️ İşletme Kaydı
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
