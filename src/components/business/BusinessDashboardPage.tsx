import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { Business, Appointment, AppointmentStatus, Service, Employee, Message, QuickReply, Review } from '../../types.ts';
import { 
  Store, Calendar, Clock, Scissors, Users, MessageSquare, 
  Settings, CheckCircle2, XCircle, AlertCircle, Plus, 
  Trash2, Edit3, Send, ShieldCheck, DollarSign, Eye, RefreshCw, Phone, User,
  Camera, Image, Grid, Upload, Save, MapPin, Sparkles, Star, Award, TrendingUp
} from 'lucide-react';
import { motion } from 'motion/react';

interface BusinessDashboardPageProps {
  onNavigate: (path: string) => void;
}

export const BusinessDashboardPage: React.FC<BusinessDashboardPageProps> = ({ onNavigate }) => {
  const { user, business, token, updateBusinessState } = useAuth();
  const { theme } = useTheme();

  const [activeTab, setActiveTab] = useState<'appointments' | 'services' | 'team' | 'messages' | 'visual-settings' | 'reviews'>('appointments');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeChatCustomerId, setActiveChatCustomerId] = useState<string>('user_customer_1');
  const [chatInputText, setChatInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Profile & Visual Media Edit States
  const [editName, setEditName] = useState(business?.name || '');
  const [editPhone, setEditPhone] = useState(business?.phone || '');
  const [editDistrict, setEditDistrict] = useState(business?.district || 'Haliliye');
  const [editAddress, setEditAddress] = useState(business?.address || '');
  const [editDescription, setEditDescription] = useState(business?.description || '');
  const [editLogo, setEditLogo] = useState(business?.logo || '');
  const [editCover, setEditCover] = useState(business?.coverImage || '');
  const [editGallery, setEditGallery] = useState<string[]>(business?.gallery || []);
  const [mediaSaveSuccess, setMediaSaveSuccess] = useState(false);
  const [mediaSaving, setMediaSaving] = useState(false);

  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  // Sync state when business updates
  useEffect(() => {
    if (business) {
      setEditName(business.name);
      setEditPhone(business.phone);
      setEditDistrict(business.district || 'Haliliye');
      setEditAddress(business.address || '');
      setEditDescription(business.description || '');
      setEditLogo(business.logo || '');
      setEditCover(business.coverImage || '');
      setEditGallery(business.gallery || []);
    }
  }, [business]);

  // File Upload Handlers (converts uploaded file to base64 Data URL)
  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setEditLogo(uploadEvent.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCoverFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setEditCover(uploadEvent.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onload = (uploadEvent) => {
          if (uploadEvent.target?.result) {
            setEditGallery((prev) => [...prev, uploadEvent.target!.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleSaveProfileAndMedia = async () => {
    if (!token || !business) return;
    setMediaSaving(true);
    setMediaSaveSuccess(false);

    try {
      const updates = {
        name: editName,
        phone: editPhone,
        city: 'Şanlıurfa',
        district: editDistrict,
        address: editAddress,
        description: editDescription,
        logo: editLogo,
        coverImage: editCover,
        gallery: editGallery,
      };

      const res = await fetch('/api/business/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.business) {
          updateBusinessState(data.business);
        }
        setMediaSaveSuccess(true);
        setTimeout(() => setMediaSaveSuccess(false), 4000);
      }
    } catch (e) {
      console.error('Failed to save visual settings:', e);
    } finally {
      setMediaSaving(false);
    }
  };

  // Load Appointments, Reviews & Messages from API
  const fetchDashboardData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // 1. Appointments
      const resAppt = await fetch('/api/business/appointments', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (resAppt.ok) {
        const data = await resAppt.json();
        setAppointments(data.appointments || []);
      }

      // 2. Reviews
      if (business) {
        const resRev = await fetch(`/api/reviews/business/${business.id}`);
        if (resRev.ok) {
          const dataRev = await resRev.json();
          setReviews(dataRev.reviews || []);
        }

        // 3. Messages
        const resMsg = await fetch(`/api/messages/${business.id}?customerId=${activeChatCustomerId}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (resMsg.ok) {
          const dataMsg = await resMsg.json();
          setMessages(dataMsg.messages || []);
        }
      }
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token, business, activeChatCustomerId]);

  const handleUpdateStatus = async (apptId: string, status: AppointmentStatus) => {
    try {
      const res = await fetch(`/api/business/appointments/${apptId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setAppointments(appointments.map((a) => (a.id === apptId ? { ...a, status } : a)));
      }
    } catch (e) {
      console.error('Error updating appointment:', e);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || chatInputText;
    if (!text.trim() || !business) return;

    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          businessId: business.id,
          text,
          targetCustomerId: activeChatCustomerId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        setChatInputText('');
      }
    } catch (e) {
      console.error('Failed to send message:', e);
    }
  };

  const isLight = theme === 'light-stone';

  if (!business) {
    return (
      <div className={`min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 ${
        isLight ? 'bg-slate-50' : 'bg-[#0B1120]'
      }`}>
        <div className={`max-w-md w-full p-8 rounded-3xl border shadow-2xl text-center ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0F172A] border-amber-500/20 text-white'
        }`}>
          <Store className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h2 className="text-xl font-black">İşletme Profili Bulunamadı</h2>
          <p className="text-xs opacity-75 mt-2 mb-6">
            Hesabınız için henüz bir berber salon kaydı tanımlanmamış.
          </p>
          <button
            onClick={() => onNavigate('/business/onboarding')}
            className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-950/40"
          >
            Salon Kurulumuna Başla
          </button>
        </div>
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const todayAppointments = appointments.filter((a) => a.date === today);
  const totalRevenue = appointments
    .filter((a) => a.status === 'CONFIRMED' || a.status === 'COMPLETED')
    .reduce((sum, a) => sum + a.servicePrice, 0);

  const filteredAppointments =
    filterStatus === 'ALL'
      ? appointments
      : appointments.filter((a) => a.status === filterStatus);

  return (
    <div className={`min-h-[calc(100vh-4rem)] py-6 px-4 sm:px-6 lg:px-8 transition-colors ${
      isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#0B1120] text-slate-100'
    }`}>
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Header Card - BERBERO Design */}
        <div className={`rounded-3xl border shadow-xl p-6 relative overflow-hidden ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0F172A] border-amber-500/20 text-white'
        }`}>
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <img
                src={business.logo || 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=150&auto=format&fit=crop&q=80'}
                alt={business.name}
                className="w-16 h-16 rounded-2xl object-cover border border-amber-500/30 shadow-md bg-slate-900 shrink-0"
              />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-black">{business.name}</h1>
                  <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                    business.isPublished
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                      : 'bg-amber-500/15 border-amber-500/30 text-amber-500'
                  }`}>
                    {business.isPublished ? 'Yayında • Müşteriler Randevu Alabilir' : 'Taslak'}
                  </span>
                </div>
                <p className="text-xs opacity-75 mt-1 flex items-center gap-2 flex-wrap">
                  <span className="text-amber-500 font-bold">{business.district} / {business.city}</span>
                  <span>•</span>
                  <span>{business.phone}</span>
                  <span>•</span>
                  <span className="text-amber-500 font-black flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {business.rating} ({business.reviewCount} Değerlendirme)
                  </span>
                </p>
              </div>
            </div>

            {/* Quick Actions & Security */}
            <div className="flex items-center gap-2">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold">{user?.name}</div>
                <div className="text-[11px] text-amber-500 flex items-center justify-end gap-1 font-mono font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                  İşletme Verisi Koruma Altında
                </div>
              </div>
              <button
                onClick={() => onNavigate('/business/onboarding')}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-colors border flex items-center gap-1.5 ${
                  isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
              >
                <Settings className="w-3.5 h-3.5 text-amber-500" />
                <span>Onboarding Düzenle</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80 relative z-10">
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'}`}>
              <div className="text-[11px] font-bold opacity-60 uppercase">Bugünkü Randevular</div>
              <div className="text-xl font-black mt-1">{todayAppointments.length} Adet</div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'}`}>
              <div className="text-[11px] font-bold opacity-60 uppercase">Bekleyen Onaylar</div>
              <div className="text-xl font-black text-amber-500 mt-1">
                {appointments.filter((a) => a.status === 'PENDING').length} Randevu
              </div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'}`}>
              <div className="text-[11px] font-bold opacity-60 uppercase">Toplam Ciro</div>
              <div className="text-xl font-black text-emerald-500 mt-1">{totalRevenue} ₺</div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'}`}>
              <div className="text-[11px] font-bold opacity-60 uppercase">Müşteri Puanı</div>
              <div className="text-xl font-black text-amber-500 mt-1 flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {business.rating} / 5.0
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b pb-2 border-slate-800 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('appointments')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'appointments'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Randevular ({appointments.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'services'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Scissors className="w-4 h-4" />
            <span>Hizmetler & Fiyatlar ({business.services.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('team')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'team'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Berber Kadrosu ({business.employees.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'messages'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Müşteri Mesajları</span>
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'reviews'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Star className="w-4 h-4" />
            <span>Değerlendirmeler & Yorumlar ({reviews.length || business.reviewCount})</span>
          </button>
          
          {/* Salon Görsel Ayarları (Dedicated Media Tab) */}
          <button
            id="tab-salon-visual-settings"
            onClick={() => setActiveTab('visual-settings')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'visual-settings'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md'
                : 'text-amber-500 hover:bg-amber-500/10 border border-amber-500/30'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Salon Görsel Ayarları (Logo, Kapak, Galeri)</span>
          </button>
        </div>

        {/* TAB 1: APPOINTMENTS */}
        {activeTab === 'appointments' && (
          <div className={`rounded-3xl border shadow-xl p-6 space-y-6 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0F172A] border-amber-500/20'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black">Randevu Listesi & Takvim</h2>
                <p className="text-xs opacity-75">Gelen randevu taleplerini onaylayın, tamamlayın veya yönetin.</p>
              </div>

              {/* Status Filter */}
              <div className={`flex items-center gap-1 p-1 rounded-xl border ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-900 border-slate-800'
              }`}>
                {['ALL', 'CONFIRMED', 'PENDING', 'COMPLETED', 'CANCELLED'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                      filterStatus === st
                        ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {st === 'ALL' ? 'Tümü' : st === 'CONFIRMED' ? 'Onaylı' : st === 'PENDING' ? 'Bekleyen' : st === 'COMPLETED' ? 'Biten' : 'İptal'}
                  </button>
                ))}
              </div>
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="text-center py-16 opacity-60">
                <Calendar className="w-12 h-12 mx-auto mb-2 opacity-40" />
                <p className="text-sm font-medium">Bu filtrede randevu bulunamadı.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`font-bold border-b ${isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-[#1E293B]/70 text-slate-300 border-slate-800'}`}>
                    <tr>
                      <th className="py-3.5 px-4">Müşteri</th>
                      <th className="py-3.5 px-4">Hizmet & Tutar</th>
                      <th className="py-3.5 px-4">Berber</th>
                      <th className="py-3.5 px-4">Tarih & Saat</th>
                      <th className="py-3.5 px-4">Durum</th>
                      <th className="py-3.5 px-4 text-right">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredAppointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-slate-800/20 transition-colors">
                        <td className="py-3.5 px-4 font-bold">
                          <div>{appt.customerName}</div>
                          <div className="text-[11px] font-normal opacity-70">{appt.customerPhone}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">{appt.serviceName}</div>
                          <div className="text-amber-500 font-bold text-[11px]">{appt.servicePrice} ₺ • {appt.serviceDuration} dk</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium opacity-80">
                          {appt.employeeName}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold">{appt.date}</div>
                          <div className="text-amber-500 font-mono text-[11px] font-bold">{appt.timeSlot}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-black ${
                            appt.status === 'CONFIRMED'
                              ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'
                              : appt.status === 'PENDING'
                              ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                              : appt.status === 'COMPLETED'
                              ? 'bg-blue-500/20 text-blue-500 border border-blue-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}>
                            {appt.status === 'CONFIRMED' ? 'Onaylandı' : appt.status === 'PENDING' ? 'Onay Bekliyor' : appt.status === 'COMPLETED' ? 'Tamamlandı' : 'İptal'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-1.5">
                          {appt.status === 'PENDING' && (
                            <button
                              onClick={() => handleUpdateStatus(appt.id, 'CONFIRMED')}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold shadow-xs transition-colors"
                            >
                              Onayla
                            </button>
                          )}
                          {appt.status === 'CONFIRMED' && (
                            <button
                              onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}
                              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold shadow-xs transition-colors"
                            >
                              Tamamla
                            </button>
                          )}
                          {appt.status !== 'CANCELLED' && (
                            <button
                              onClick={() => handleUpdateStatus(appt.id, 'CANCELLED')}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-red-900/60 hover:text-red-300 text-slate-400 rounded-lg font-semibold transition-colors"
                            >
                              İptal
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: REVIEWS & RATINGS MONITORING */}
        {activeTab === 'reviews' && (
          <div className={`rounded-3xl border shadow-xl p-6 sm:p-8 space-y-6 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0F172A] border-amber-500/20'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div>
                <h2 className="text-xl font-black flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                  Müşteri Değerlendirmeleri & Sıralama Durumu
                </h2>
                <p className="text-xs opacity-75 mt-0.5">
                  Müşterilerinizin salonunuz için yazdığı gerçek yorumlar ve BERBERO öne çıkma skorunuz.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center gap-3">
                  <div className="text-2xl font-black text-amber-500">
                    {business.rating}
                  </div>
                  <div className="text-left">
                    <div className="flex items-center text-amber-400">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <div className="text-[10px] opacity-75 font-semibold">
                      {business.reviewCount} Değerlendirme
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Algorithm Info Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-amber-600/15 border border-amber-500/30 flex items-start gap-3">
              <TrendingUp className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <strong className="text-amber-500 font-black">BERBERO Sıralama Algoritması:</strong> Salonunuzun müşteri puanı ve olumlu yorum sayısı ne kadar yüksek olursa, Şanlıurfa ana sayfasında ve ilçe aramalarında <strong>"Öne Çıkan Berber"</strong> rozeti ile en üst sırada listelenirsiniz!
              </div>
            </div>

            {/* Reviews List */}
            {reviews.length === 0 ? (
              <div className="text-center py-16 opacity-60">
                <Star className="w-12 h-12 mx-auto mb-2 opacity-30 text-amber-500" />
                <p className="text-sm font-medium">Henüz bir müşteri değerlendirmesi bulunmuyor.</p>
                <p className="text-xs opacity-75 mt-1">Müşterileriniz randevu tamamlandığında değerlendirme ve puan bırakabilir.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className={`p-5 rounded-2xl border space-y-3 shadow-md ${
                      isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center font-bold text-xs">
                          {rev.customerName.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-bold text-xs">{rev.customerName}</h4>
                          <span className="text-[10px] opacity-60">{rev.serviceName}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20 text-amber-500 font-black text-xs">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{rev.rating}.0</span>
                      </div>
                    </div>
                    <p className="text-xs opacity-85 leading-relaxed italic">"{rev.comment}"</p>
                    <div className="text-[10px] opacity-50 text-right">
                      {new Date(rev.createdAt).toLocaleDateString('tr-TR')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SERVICES */}
        {activeTab === 'services' && (
          <div className={`rounded-3xl border shadow-xl p-6 space-y-4 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0F172A] border-amber-500/20'
          }`}>
            <div>
              <h2 className="text-lg font-black">Hizmet Menüsü & Fiyatlandırma</h2>
              <p className="text-xs opacity-75">Salonunuzda sunduğunuz tüm bakım ve kesim hizmetleri.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {business.services.map((srv) => (
                <div key={srv.id} className={`p-4 rounded-2xl border flex flex-col justify-between ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
                }`}>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-bold text-sm">{srv.name}</h3>
                      <span className="text-sm font-black text-amber-500">{srv.price} ₺</span>
                    </div>
                    <p className="text-xs opacity-75 line-clamp-2">{srv.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs opacity-75 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      {srv.durationMinutes} dakika
                    </span>
                    <span className="px-2 py-0.5 rounded-lg border border-slate-800 text-[11px] font-semibold text-amber-500">
                      {srv.category}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: TEAM */}
        {activeTab === 'team' && (
          <div className={`rounded-3xl border shadow-xl p-6 space-y-4 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0F172A] border-amber-500/20'
          }`}>
            <div>
              <h2 className="text-lg font-black">Berber ve Personel Kadrosu</h2>
              <p className="text-xs opacity-75">Randevu alınabilen aktif çalışanlar ve uzmanlık alanları.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {business.employees.map((emp) => (
                <div key={emp.id} className={`p-4 rounded-2xl border flex items-center gap-3 ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
                }`}>
                  <img src={emp.avatar} alt={emp.name} className="w-14 h-14 rounded-2xl object-cover border border-amber-500/30 shadow-md" />
                  <div>
                    <h3 className="font-bold text-sm">{emp.name}</h3>
                    <p className="text-xs text-amber-500 font-medium">{emp.title}</p>
                    <p className="text-[11px] opacity-70 mt-1">{emp.phone}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: MESSAGES */}
        {activeTab === 'messages' && (
          <div className={`rounded-3xl border shadow-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0F172A] border-amber-500/20'
          }`}>
            <div className="md:col-span-1 border-r border-slate-800 pr-4 space-y-3">
              <h3 className="text-sm font-black">Hazır Cevap Şablonları</h3>
              <p className="text-xs opacity-75">Tek tıkla müşteriye hızlı yanıt iletin:</p>

              <div className="space-y-2">
                {business.quickReplies.map((qr) => (
                  <button
                    key={qr.id}
                    onClick={() => handleSendMessage(qr.answerText)}
                    className="w-full text-left p-3 rounded-2xl border border-slate-800 bg-[#1E293B]/70 hover:bg-amber-500/10 hover:border-amber-500/40 transition-colors text-xs"
                  >
                    <div className="font-bold text-amber-500 mb-0.5">💬 {qr.triggerQuestion}</div>
                    <div className="opacity-80 line-clamp-2 text-[11px]">{qr.answerText}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 flex flex-col h-96 justify-between bg-[#1E293B]/40 rounded-2xl p-4 border border-slate-800">
              <div className="border-b border-slate-800 pb-2 mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold">Müşteri Sohbeti</span>
                </div>
                <span className="text-[11px] text-emerald-500 font-bold">● Canlı Mesajlaşma</span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2 py-2">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.senderRole === 'BUSINESS' ? 'items-end' : 'items-start'}`}
                  >
                    <div className="text-[10px] opacity-60 mb-0.5">{msg.senderName}</div>
                    <div className={`p-3 rounded-2xl max-w-sm text-xs leading-relaxed ${
                      msg.senderRole === 'BUSINESS'
                        ? 'bg-amber-500 text-slate-950 font-semibold rounded-br-none'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none shadow-xs'
                    }`}>
                      {msg.text}
                      {msg.isQuickReply && (
                        <span className="block mt-1 text-[9px] opacity-75 font-mono font-bold">⚡ Otomatik Yanıt</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  value={chatInputText}
                  onChange={(e) => setChatInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Müşteriye yanıt yazın..."
                  className="flex-1 px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  onClick={() => handleSendMessage()}
                  className="p-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold rounded-xl shadow-md"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SALON GÖRSEL AYARLARI (LOGO, KAPAK FOTOĞRAFI, DÜKKAN İÇİ GALERİ) */}
        {activeTab === 'visual-settings' && (
          <div className={`rounded-3xl border shadow-2xl p-6 sm:p-8 space-y-8 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0F172A] border-amber-500/20'
          }`}>
            
            {/* Tab Header & Save Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5 mb-1">
                  <Camera className="w-4 h-4 text-amber-500" />
                  Salon Görsel Ayarları & Medya Yönetimi
                </span>
                <h2 className="text-xl sm:text-2xl font-black">
                  Logonuz, Kapak Fotoğrafınız & Dükkan İçi Galeriniz
                </h2>
                <p className="text-xs opacity-75 mt-1 max-w-2xl">
                  Müşterilerin keşif sayfasında göreceği salon logonuzu, 16:9 kapak görselinizi ve dükkan içi fotoğraflarınızı cihazınızdan yükleyin veya şablonlardan seçin.
                </p>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSaveProfileAndMedia}
                disabled={mediaSaving}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-xl shadow-amber-950/60 flex items-center gap-2 transition-all shrink-0 self-start sm:self-auto cursor-pointer"
              >
                {mediaSaving ? (
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {mediaSaving ? 'Kaydediliyor...' : 'Görsel Ayarlarını Kaydet'}
              </motion.button>
            </div>

            {mediaSaveSuccess && (
              <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-emerald-400 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Salon görselleriniz ve bilgileriniz başarıyla kaydedildi! Müşteriler keşif ekranında güncel fotoğraflarınızı canlı olarak görebilir.</span>
              </div>
            )}

            {/* SECTION 1: LOGO & COVER BANNER */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* 1. Salon Logo Management */}
              <div className={`p-6 rounded-3xl border space-y-4 shadow-md ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
              }`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black flex items-center gap-2">
                    <Camera className="w-4 h-4 text-amber-500" />
                    Salon Logosu
                  </h3>
                  <span className="text-[11px] text-amber-500 font-semibold bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800">
                    Kare Format (1:1)
                  </span>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-500/40 shadow-lg shrink-0 relative group">
                    <img
                      src={editLogo || 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80'}
                      alt="Logo Önizleme"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 space-y-2.5">
                    <input
                      type="file"
                      ref={logoFileInputRef}
                      onChange={handleLogoFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoFileInputRef.current?.click()}
                      className="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-slate-100 hover:text-white border border-slate-700 hover:border-amber-500/40 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Upload className="w-3.5 h-3.5 text-amber-500" />
                      Cihazdan Yeni Logo Yükle
                    </button>
                    <input
                      type="text"
                      value={editLogo}
                      onChange={(e) => setEditLogo(e.target.value)}
                      placeholder="veya Logo URL'si..."
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Logo Presets */}
                <div className="pt-2">
                  <span className="text-[10px] font-bold opacity-60 uppercase tracking-wider block mb-1.5">
                    Örnek Logo Şablonları
                  </span>
                  <div className="flex gap-2">
                    {[
                      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80',
                      'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=200&auto=format&fit=crop&q=80',
                      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=200&auto=format&fit=crop&q=80',
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
                    ].map((url, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setEditLogo(url)}
                        className="w-10 h-10 rounded-xl border border-slate-700 overflow-hidden hover:border-amber-500 hover:scale-105 transition-all"
                      >
                        <img src={url} alt="Preset Logo" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2. Kapak Fotoğrafı (Banner) */}
              <div className={`p-6 rounded-3xl border space-y-4 shadow-md ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
              }`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black flex items-center gap-2">
                    <Image className="w-4 h-4 text-amber-500" />
                    Kapak Fotoğrafı (16:9 Banner)
                  </h3>
                  <span className="text-[11px] text-amber-500 font-semibold bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800">
                    Geniş Format (16:9)
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="h-28 w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 relative shadow-inner">
                    <img
                      src={editCover || 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80'}
                      alt="Kapak Önizleme"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      ref={coverFileInputRef}
                      onChange={handleCoverFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => coverFileInputRef.current?.click()}
                      className="py-2 px-3 bg-slate-900 hover:bg-slate-800 text-slate-100 hover:text-white border border-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5 text-amber-500" />
                      Kapak Yükle
                    </button>
                    <input
                      type="text"
                      value={editCover}
                      onChange={(e) => setEditCover(e.target.value)}
                      placeholder="veya Kapak Fotoğrafı URL'si..."
                      className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Banner Presets */}
                <div className="pt-2">
                  <span className="text-[10px] font-bold opacity-60 uppercase tracking-wider block mb-1.5">
                    Örnek Kapak Şablonları
                  </span>
                  <div className="flex gap-2">
                    {[
                      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&auto=format&fit=crop&q=80',
                      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&auto=format&fit=crop&q=80',
                      'https://images.unsplash.com/photo-1517832606589-7629c3397143?w=1200&auto=format&fit=crop&q=80',
                    ].map((url, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setEditCover(url)}
                        className="h-10 w-20 rounded-xl border border-slate-700 overflow-hidden hover:border-amber-500 hover:scale-105 transition-all"
                      >
                        <img src={url} alt="Preset Cover" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 2: DÜKKAN İÇİ FOTOĞRAFLARI & SAÇ KESİM GALERİSİ */}
            <div className={`p-6 rounded-3xl border space-y-4 shadow-md ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black flex items-center gap-2">
                    <Grid className="w-4 h-4 text-amber-500" />
                    Dükkan İçi Fotoğrafları & Saç Kesim Galerisi
                  </h3>
                  <p className="text-xs opacity-75 mt-0.5">
                    Müşteriler randevu almadan önce dükkanınızın içini, bekleme alanını ve saç kesim modellerinizi inceler.
                  </p>
                </div>

                <div>
                  <input
                    type="file"
                    ref={galleryFileInputRef}
                    onChange={handleGalleryFilesUpload}
                    accept="image/*"
                    multiple
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => galleryFileInputRef.current?.click()}
                    className="py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 font-black rounded-xl text-xs shadow-md shadow-amber-950/40 flex items-center gap-2 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    Cihazdan Fotoğraf Ekle
                  </button>
                </div>
              </div>

              {/* Gallery Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 pt-2">
                {editGallery.map((photo, index) => (
                  <div key={index} className="h-36 rounded-2xl overflow-hidden bg-slate-900 relative group border border-slate-700 shadow-md">
                    <img
                      src={photo}
                      alt={`Galeri ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      type="button"
                      onClick={() => setEditGallery(editGallery.filter((_, i) => i !== index))}
                      className="absolute top-2 right-2 p-1.5 bg-red-600/90 hover:bg-red-600 text-white rounded-xl text-xs opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                      title="Fotoğrafı Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-0.5 rounded-md text-[10px] text-white font-mono">
                      #{index + 1}
                    </div>
                  </div>
                ))}

                {/* Upload Placeholder Tile */}
                <button
                  type="button"
                  onClick={() => galleryFileInputRef.current?.click()}
                  className="h-36 rounded-2xl border-2 border-dashed border-slate-700 hover:border-amber-500 hover:bg-amber-500/5 flex flex-col items-center justify-center text-slate-400 hover:text-amber-500 transition-all p-3 text-center"
                >
                  <Upload className="w-6 h-6 mb-1 text-amber-500 opacity-80" />
                  <span className="text-xs font-bold">Yeni Fotoğraf</span>
                  <span className="text-[10px] opacity-60">Cihazdan yüklemek için tıkla</span>
                </button>
              </div>
            </div>

            {/* SECTION 3: ŞANLIURFA İLÇE, ADRES & TANITIM */}
            <div className={`p-6 rounded-3xl border space-y-4 shadow-md ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
            }`}>
              <h3 className="text-sm font-black flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-500" />
                Şanlıurfa İletişim & Lokasyon Bilgileri
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold opacity-80 mb-1">Berber / Kuaför Adı</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold opacity-80 mb-1">Şanlıurfa İlçesi</label>
                  <select
                    value={editDistrict}
                    onChange={(e) => setEditDistrict(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    {['Haliliye', 'Karaköprü', 'Eyyübiye', 'Siverek', 'Viranşehir', 'Birecik', 'Suruç', 'Ceylanpınar', 'Akçakale', 'Harran', 'Hilvan', 'Bozova', 'Halfeti'].map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold opacity-80 mb-1">Telefon Numarası</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2 md:col-span-3">
                  <label className="block text-xs font-bold opacity-80 mb-1">Tam Adres (Semt, Cadde, No)</label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    placeholder="Örn: Bahçelievler Mah. Atatürk Bulvarı No: 48/A, Haliliye / Şanlıurfa"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2 md:col-span-3">
                  <label className="block text-xs font-bold opacity-80 mb-1">Dükkan Tanıtımı & Açıklaması</label>
                  <textarea
                    rows={2}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Şanlıurfa'da modern saç kesimi, usta sakal tıraşı, altın maske ve VIP bakım hizmeti..."
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Save Action */}
            <div className="flex justify-end pt-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSaveProfileAndMedia}
                disabled={mediaSaving}
                className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-xl shadow-amber-950/60 flex items-center gap-2 transition-all cursor-pointer"
              >
                {mediaSaving ? (
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {mediaSaving ? 'Kaydediliyor...' : 'Tüm Değişiklikleri Kaydet'}
              </motion.button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
