import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { User, Phone, Mail, Lock, ArrowRight, Scissors, AlertCircle, CheckCircle2, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { motion } from 'motion/react';

interface CustomerRegisterPageProps {
  onNavigate: (path: string) => void;
}

export const CustomerRegisterPage: React.FC<CustomerRegisterPageProps> = ({ onNavigate }) => {
  const { registerCustomer } = useAuth();
  const { theme, isDark } = useTheme();
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password !== confirmPassword) {
      setErrorMessage('Girdiğiniz şifreler birbiriyle uyuşmuyor.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Şifreniz en az 6 karakter olmalıdır.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerCustomer({ name, phone, email, password, confirmPassword });
      if (res.success && res.redirectUrl) {
        onNavigate(res.redirectUrl);
      } else {
        setErrorMessage(res.error || 'Kayıt gerçekleştirilemedi.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const isLight = !isDark;

  return (
    <div className={`min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden transition-colors ${
      isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#0B1120] text-slate-100'
    }`}>
      {/* Decorative Background Lighting Gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 sm:w-[600px] h-96 sm:h-[600px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none -z-0" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-yellow-500/5 rounded-full blur-2xl pointer-events-none -z-0" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center z-10 my-4"
      >
        {/* Left Side: Brand Advantage & Visual Trust */}
        <div className="lg:col-span-5 hidden lg:flex flex-col justify-between space-y-6 p-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-black uppercase tracking-wider mb-4">
              <Scissors className="w-3.5 h-3.5 text-amber-500" />
              <span>BERBERO Müşteri Dünyası</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight leading-snug">
              Urfa'nın En Seçkin Berberleri<br />
              <span className="bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 bg-clip-text text-transparent">
                Cebinizde ve Parmak Ucunuzda.
              </span>
            </h1>
            <p className="text-sm opacity-75 mt-3 leading-relaxed">
              Sıra beklemeden randevunuzu alın, ustaları gerçek müşteri puanlarıyla keşfedin ve gittiğiniz berberleri özgürce değerlendirin.
            </p>
          </div>

          <div className="space-y-3.5">
            <div className="flex items-start gap-3 p-3 rounded-2xl bg-amber-500/5 border border-amber-500/15">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold">10 Saniyede Randevu</h4>
                <p className="text-[11px] opacity-70 mt-0.5">İstediğiniz gün ve saatte ustanızı seçip anında randevu oluşturun.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-amber-500/5 border border-amber-500/15">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
                <Star className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold">Gerçek Müşteri Değerlendirmeleri</h4>
                <p className="text-[11px] opacity-70 mt-0.5">Ziyaret ettiğiniz kuaförleri puanlayıp yorum yaparak öne çıkmalarını sağlayın.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-amber-500/5 border border-amber-500/15">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold">Gizli & Güvenli Veriler</h4>
                <p className="text-[11px] opacity-70 mt-0.5">Kişisel geçmişiniz ve randevu kayıtlarınız sadece size özel korunur.</p>
              </div>
            </div>
          </div>

          <div className="pt-2 text-xs opacity-60 flex items-center gap-2">
            <span>© BERBERO • Şanlıurfa Berber & Kuaför Ağı</span>
          </div>
        </div>

        {/* Right Side: Professional Registration Form Card */}
        <div className="lg:col-span-7">
          <div className={`rounded-3xl border shadow-2xl p-6 sm:p-8 backdrop-blur-xl relative transition-all ${
            isLight 
              ? 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-200/80' 
              : 'bg-[#1E293B]/90 border-slate-700/80 text-white shadow-black/50'
          }`}>
            <div className="text-center mb-6">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-400 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/30 mb-3">
                <User className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-black tracking-tight">Müşteri Hesabı Oluştur</h2>
              <p className="text-xs sm:text-sm opacity-75 mt-1">
                BERBERO topluluğuna katılın, elit salonlara anında erişin.
              </p>
            </div>

            {errorMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs sm:text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>{errorMessage}</div>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-85">
                  Ad Soyad
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-amber-500/70">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="customer-reg-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn: Ahmet Yılmaz"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                      isLight 
                        ? 'bg-slate-100/90 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white' 
                        : 'bg-[#0F172A] border border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-85">
                    Telefon Numarası
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-amber-500/70">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      id="customer-reg-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0532 000 00 00"
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                        isLight 
                          ? 'bg-slate-100/90 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white' 
                          : 'bg-[#0F172A] border border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-85">
                    E-posta Adresi
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-amber-500/70">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="customer-reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ornek@berbero.com"
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                        isLight 
                          ? 'bg-slate-100/90 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white' 
                          : 'bg-[#0F172A] border border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-85">
                    Şifre
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-amber-500/70">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="customer-reg-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                        isLight 
                          ? 'bg-slate-100/90 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white' 
                          : 'bg-[#0F172A] border border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-85">
                    Şifre Tekrar
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-amber-500/70">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="customer-reg-confirm-password"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                        isLight 
                          ? 'bg-slate-100/90 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white' 
                          : 'bg-[#0F172A] border border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                id="customer-reg-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 text-sm font-black rounded-xl shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-4 cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Ücretsiz Kaydı Tamamla</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-700/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs opacity-80">
              <div>
                Zaten hesabınız var mı?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="font-black text-amber-500 hover:underline cursor-pointer"
                >
                  Giriş Yap
                </button>
              </div>
              <div>
                İşletme sahibi misiniz?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/register/business')}
                  className="font-black text-amber-400 hover:underline cursor-pointer"
                >
                  İşletme Hesabı Aç
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
