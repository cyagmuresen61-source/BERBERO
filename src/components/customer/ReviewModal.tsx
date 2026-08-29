import React, { useState } from 'react';
import { Star, X, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Business, Review } from '../../types.ts';
import { useTheme } from '../../context/ThemeContext.tsx';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  business: Business | null;
  appointmentId?: string;
  serviceName?: string;
  token: string | null;
  onReviewSubmitted: (newReview: Review, updatedRating: number, updatedCount: number) => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  onClose,
  business,
  appointmentId,
  serviceName,
  token,
  onReviewSubmitted,
}) => {
  const { theme } = useTheme();
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [selectedService, setSelectedService] = useState(serviceName || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen || !business) return null;

  const isLight = theme === 'light-stone';

  const ratingDescriptions: Record<number, string> = {
    1: 'Memnun Kalmadım',
    2: 'Geliştirilmeli',
    3: 'Orta Düzey',
    4: 'Çok İyi & Tavsiye Ederim',
    5: 'Mükemmel Usta & Kusursuz Hizmet! 👑',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError('Yorum yapabilmek için lütfen giriş yapınız.');
      return;
    }

    if (!comment.trim()) {
      setError('Lütfen deneyiminizle ilgili bir yorum yazınız.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/reviews/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          businessId: business.id,
          rating,
          comment: comment.trim(),
          appointmentId: appointmentId || undefined,
          serviceName: selectedService || business.services[0]?.name || 'Saç & Sakal Tıraşı',
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Değerlendirme gönderilemedi.');
      }

      const data = await res.json();
      setSuccess(true);
      if (onReviewSubmitted && data.review) {
        onReviewSubmitted(data.review, data.updatedBusinessRating, data.updatedBusinessReviewCount);
      }

      setTimeout(() => {
        setSuccess(false);
        onClose();
        setComment('');
      }, 1800);
    } catch (err: any) {
      setError(err?.message || 'Bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeRating = hoverRating || rating;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className={`w-full max-w-lg rounded-3xl border shadow-2xl p-6 sm:p-8 relative overflow-hidden backdrop-blur-xl ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900 shadow-slate-300/50'
            : 'bg-[#151D2A] border-amber-500/30 text-white shadow-black/80'
        }`}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800/60 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {success ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black">Değerlendirmeniz Kaydedildi!</h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
              Yorumunuz için teşekkür ederiz. Bu değerlendirme <strong className="text-amber-400">{business.name}</strong> salonunun puanını ve öne çıkma sırasını güncelledi.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black leading-tight">
                  Berberi Değerlendir & Yorum Yaz
                </h3>
                <p className="text-xs text-amber-400 font-bold mt-0.5">
                  {business.name} • {business.district}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Star Rating Selector */}
              <div className={`p-4 rounded-2xl border text-center ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/60 border-slate-800'
              }`}>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Deneyim Puanınız (1 - 5 Yıldız)
                </label>
                <div className="flex items-center justify-center gap-2 my-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onClick={() => setRating(star)}
                      className="p-1.5 focus:outline-none transition-transform hover:scale-125"
                    >
                      <Star
                        className={`w-8 h-8 transition-colors ${
                          star <= activeRating
                            ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                            : 'text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="text-xs font-bold text-amber-400 mt-1">
                  {ratingDescriptions[activeRating]}
                </div>
              </div>

              {/* Service Selection */}
              {business.services && business.services.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Aldığınız Hizmet (Opsiyonel)
                  </label>
                  <select
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/30 ${
                      isLight
                        ? 'bg-slate-50 border border-slate-300 text-slate-900'
                        : 'bg-[#0F172A] border border-slate-800 text-white'
                    }`}
                  >
                    <option value="">Hizmet seçiniz...</option>
                    {business.services.map((srv) => (
                      <option key={srv.id} value={srv.name}>
                        {srv.name} ({srv.price}₺)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Review Comment */}
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Yorumunuz ve Berber Deneyiminiz
                </label>
                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Ustamızın el işçiliği, salonun temizliği, sıcak havlu tıraşı veya karşılama nasıldı? Şanlıurfa'daki diğer kullanıcılara yol gösterin..."
                  className={`w-full p-3.5 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all ${
                    isLight
                      ? 'bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400'
                      : 'bg-[#0F172A] border border-slate-800 text-white placeholder:text-slate-500'
                  }`}
                />
              </div>

              {/* Notice */}
              <p className="text-[10px] text-slate-400 leading-tight">
                💡 <strong className="text-amber-400">Önemli:</strong> Yorumunuz yayınlandıktan sonra berberin puan ortalaması ve BERBERO sıralamasındaki görünürlüğü otomatik olarak güncellenir.
              </p>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors"
                >
                  İptal
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-lg shadow-amber-950/40 hover:from-amber-400 hover:to-amber-500 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {submitting ? 'Gönderiliyor...' : 'Değerlendirmeyi Yayınla'}
                </motion.button>
              </div>
            </form>
          </div>
        )}
      </motion.div>
    </div>
  );
};
