import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { Business, Service, Employee, WorkingDaySchedule, QuickReply } from '../../types.ts';
import { 
  Building2, MapPin, Image, Camera, Grid, Scissors, Users, 
  Clock, MessageSquare, Rocket, CheckCircle2, ChevronRight, 
  ChevronLeft, Plus, Trash2, Sparkles, Upload, Eye, Star, AlertCircle
} from 'lucide-react';

interface BusinessOnboardingPageProps {
  onNavigate: (path: string) => void;
}

const STEPS = [
  { id: 1, title: 'İşletme Bilgileri', icon: Building2, desc: 'Temel salon detayları' },
  { id: 2, title: 'Konum', icon: MapPin, desc: 'Şehir, ilçe ve adres' },
  { id: 3, title: 'Logo', icon: Image, desc: 'Profil ve marka logosu' },
  { id: 4, title: 'Kapak Fotoğrafı', icon: Camera, desc: 'Görsel vitrin' },
  { id: 5, title: 'Galeri', icon: Grid, desc: 'Dükkan ve kesim fotoğrafları' },
  { id: 6, title: 'Hizmetler', icon: Scissors, desc: 'Kesim, sakal ve bakım fiyatları' },
  { id: 7, title: 'Çalışanlar', icon: Users, desc: 'Usta berberler ve ekip' },
  { id: 8, title: 'Çalışma Saatleri', icon: Clock, desc: 'Haftalık açılış-kapanış' },
  { id: 9, title: 'Hazır Cevaplar', icon: MessageSquare, desc: 'Otomatik müşteri yanıtları' },
  { id: 10, title: 'Yayına Alma', icon: Rocket, desc: 'Son kontrol ve canlıya al' },
];

const PRESET_LOGOS = [
  'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=200&auto=format&fit=crop&q=80',
];

const PRESET_COVERS = [
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=1200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517832606589-7629c3397143?w=1200&auto=format&fit=crop&q=80',
];

export const BusinessOnboardingPage: React.FC<BusinessOnboardingPageProps> = ({ onNavigate }) => {
  const { user, business, token, updateBusinessState } = useAuth();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const logoFileRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);

  // Onboarding Form State
  const [name, setName] = useState(business?.name || '');
  const [category, setCategory] = useState(business?.category || 'Erkek Kuaförü & Barber');
  const [description, setDescription] = useState(business?.description || 'Şanlıurfa\'da profesyonel saç-sakal kesimi, sıcak havlu tıraşı ve erkek bakım hizmetleri.');
  const [phone, setPhone] = useState(business?.phone || user?.phone || '');
  const [email, setEmail] = useState(business?.email || user?.email || '');

  // Step 2: Location (Şanlıurfa default)
  const [city, setCity] = useState(business?.city || 'Şanlıurfa');
  const [district, setDistrict] = useState(business?.district || 'Haliliye');
  const [address, setAddress] = useState(business?.address || 'Bahçelievler Mah. Atatürk Cad. No: 12');

  // Step 3: Logo
  const [logo, setLogo] = useState(business?.logo || PRESET_LOGOS[0]);

  // Step 4: Cover
  const [coverImage, setCoverImage] = useState(business?.coverImage || PRESET_COVERS[0]);

  // Step 5: Gallery
  const [gallery, setGallery] = useState<string[]>(
    business?.gallery && business.gallery.length > 0
      ? business.gallery
      : [
          'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=800&auto=format&fit=crop&q=80',
        ]
  );

  // File Upload Handlers for Onboarding
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) setLogo(ev.target.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) setCoverImage(ev.target.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (ev.target?.result) setGallery((prev) => [...prev, ev.target!.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  // Step 6: Services
  const [services, setServices] = useState<Service[]>(
    business?.services && business.services.length > 0
      ? business.services
      : [
          { id: 's1', name: 'Klasik Saç Kesimi & Yıkama', durationMinutes: 30, price: 350, description: 'Saç tipine özel kesim, yıkama ve fön dahil.', category: 'HAIRCUT' },
          { id: 's2', name: 'Sıcak Havlu Sakal Tıraşı', durationMinutes: 20, price: 200, description: 'Buharlı cilt yumuşatma ve ustura tıraşı.', category: 'BEARD' },
          { id: 's3', name: 'Kombo Bakım (Saç + Sakal + Maske)', durationMinutes: 50, price: 500, description: 'Tam bakım paketi.', category: 'COMBO' },
        ]
  );

  // Step 7: Employees
  const [employees, setEmployees] = useState<Employee[]>(
    business?.employees && business.employees.length > 0
      ? business.employees
      : [
          { id: 'e1', name: user?.name || 'Baş Berber', title: 'Usta Berber & Salon Sahibi', phone: user?.phone || '0532 000 0000', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', servicesOffered: [], workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] }
        ]
  );

  // Step 8: Working Hours
  const [workingHours, setWorkingHours] = useState<WorkingDaySchedule[]>(
    business?.workingHours && business.workingHours.length > 0
      ? business.workingHours
      : [
          { dayName: 'Pazartesi', dayKey: 'monday', open: '09:00', close: '20:00', isOpen: true },
          { dayName: 'Salı', dayKey: 'tuesday', open: '09:00', close: '20:00', isOpen: true },
          { dayName: 'Çarşamba', dayKey: 'wednesday', open: '09:00', close: '20:00', isOpen: true },
          { dayName: 'Perşembe', dayKey: 'thursday', open: '09:00', close: '20:00', isOpen: true },
          { dayName: 'Cuma', dayKey: 'friday', open: '09:00', close: '21:00', isOpen: true },
          { dayName: 'Cumartesi', dayKey: 'saturday', open: '09:00', close: '21:00', isOpen: true },
          { dayName: 'Pazar', dayKey: 'sunday', open: '10:00', close: '18:00', isOpen: false },
        ]
  );

  // Step 9: Quick Replies
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>(
    business?.quickReplies && business.quickReplies.length > 0
      ? business.quickReplies
      : [
          { id: 'qr1', triggerQuestion: 'Bugün müsait misiniz?', answerText: 'Merhaba! Evet, müsait saatlerimiz için uygulama üzerinden anında randevu oluşturabilirsiniz.', shortcutKeyword: 'müsaitlik' },
          { id: 'qr2', triggerQuestion: 'Fiyat listeniz nedir?', answerText: 'Saç kesimi 350₺, Sakal tıraşı 200₺, Full Kombo 500₺ dir.', shortcutKeyword: 'fiyat' },
          { id: 'qr3', triggerQuestion: 'Otoparkınız var mı?', answerText: 'Salonumuzun yanında anlaşmalı otopark mevcuttur.', shortcutKeyword: 'otopark' },
        ]
  );

  useEffect(() => {
    if (business && business.onboardingStep) {
      // Sync initial step if available
      setCurrentStep(Math.min(business.onboardingStep, 10));
    }
  }, [business]);

  const saveCurrentStep = async (nextStepNumber?: number) => {
    setLoading(true);
    setSaveSuccess(false);

    const stepPayload: any = {};
    if (currentStep === 1) {
      stepPayload.name = name;
      stepPayload.category = category;
      stepPayload.description = description;
      stepPayload.phone = phone;
      stepPayload.email = email;
    } else if (currentStep === 2) {
      stepPayload.city = city;
      stepPayload.district = district;
      stepPayload.address = address;
    } else if (currentStep === 3) {
      stepPayload.logo = logo;
    } else if (currentStep === 4) {
      stepPayload.coverImage = coverImage;
    } else if (currentStep === 5) {
      stepPayload.gallery = gallery;
    } else if (currentStep === 6) {
      stepPayload.services = services;
    } else if (currentStep === 7) {
      stepPayload.employees = employees;
    } else if (currentStep === 8) {
      stepPayload.workingHours = workingHours;
    } else if (currentStep === 9) {
      stepPayload.quickReplies = quickReplies;
    }

    try {
      const res = await fetch('/api/business/onboarding/step', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          step: currentStep,
          data: stepPayload,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        updateBusinessState(data.business);
        setSaveSuccess(true);
        if (nextStepNumber) {
          setCurrentStep(nextStepNumber);
        }
      }
    } catch (e) {
      console.error('Failed to save step:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (currentStep < 10) {
      await saveCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handlePublish = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/business/onboarding/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        updateBusinessState(data.business);
        onNavigate('/business/dashboard');
      }
    } catch (e) {
      console.error('Failed to publish business:', e);
    } finally {
      setLoading(false);
    }
  };

  // Helper additions
  const addService = () => {
    const newS: Service = {
      id: `srv_${Date.now()}`,
      name: 'Yeni Hizmet (Örn: Cilt Bakımı)',
      durationMinutes: 20,
      price: 250,
      description: 'Hizmet açıklaması',
      category: 'CARE',
    };
    setServices([...services, newS]);
  };

  const addEmployee = () => {
    const newEmp: Employee = {
      id: `emp_${Date.now()}`,
      name: 'Yeni Berber',
      title: 'Kuaför / Stilist',
      phone: '0532 000 00 00',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      servicesOffered: [],
      workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    };
    setEmployees([...employees, newEmp]);
  };

  const addQuickReply = () => {
    const newQr: QuickReply = {
      id: `qr_${Date.now()}`,
      triggerQuestion: 'Örn: Çocuk tıraşı yapıyor musunuz?',
      answerText: 'Evet, çocuklara özel koltuğumuz ve sabırlı ustalarımız ile çocuk tıraşı yapmaktayız.',
      shortcutKeyword: 'çocuk',
    };
    setQuickReplies([...quickReplies, newQr]);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Onboarding Header */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-900 border border-indigo-200 text-xs font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                10 Adımlı İşletme Kurulum Rehberi
              </div>
              <h1 className="text-2xl font-bold text-slate-900">
                {business?.name || name || 'İşletmenizi'} Yayına Hazırlayın
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Adımları sırayla tamamlayarak salonunuzu binlerce müşteriye açın.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className="text-xs font-semibold text-slate-500 uppercase">İlerleme</div>
                <div className="text-xl font-extrabold text-indigo-600">
                  Adım {currentStep} <span className="text-slate-400 text-sm font-normal">/ 10</span>
                </div>
              </div>
              <div className="w-14 h-14 rounded-full border-4 border-indigo-100 border-t-indigo-600 flex items-center justify-center font-bold text-xs text-slate-800">
                {currentStep * 10}%
              </div>
            </div>
          </div>

          {/* Stepper Navigation Bar */}
          <div className="mt-6 pt-4 border-t border-slate-100 overflow-x-auto">
            <div className="flex items-center gap-2 min-w-[760px]">
              {STEPS.map((step) => {
                const Icon = step.icon;
                const isCompleted = step.id < currentStep;
                const isCurrent = step.id === currentStep;

                return (
                  <button
                    key={step.id}
                    onClick={() => setCurrentStep(step.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                      isCurrent
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-100'
                        : isCompleted
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                    <span>{step.id}. {step.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step Body Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xl p-6 sm:p-8">
          {/* STEP 1: İşletme Bilgileri */}
          {currentStep === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-indigo-600" />
                  1. İşletme Temel Bilgileri
                </h2>
                <p className="text-xs text-slate-500 mt-1">Salonunuzun adı, kategorisi ve iletişim detayları.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">İşletme Adı</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  >
                    <option>Erkek Kuaförü & Barber</option>
                    <option>Premium Erkek Bakım</option>
                    <option>Geleneksel Berber Salonu</option>
                    <option>Stil & Fade Stüdyosu</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telefon</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">İletişim E-posta</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">İşletme Açıklaması & Biyografi</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Müşterilerinize sunduğunuz atmosferi ve deneyimi anlatın..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Konum */}
          {currentStep === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-indigo-600" />
                  2. Konum ve Şanlıurfa Adres Bilgileri
                </h2>
                <p className="text-xs text-slate-500 mt-1">Müşterilerin dükkanınıza kolayca ulaşması için Şanlıurfa ilçenizi ve adresinizi belirtin.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Şehir</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  >
                    <option value="Şanlıurfa">Şanlıurfa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Şanlıurfa İlçesi</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  >
                    {['Haliliye', 'Karaköprü', 'Eyyübiye', 'Siverek', 'Viranşehir', 'Birecik', 'Suruç', 'Ceylanpınar', 'Akçakale', 'Harran', 'Hilvan', 'Bozova', 'Halfeti'].map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Açık Adres (Cadde, Sokak, Kapı No)</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Örn: Bahçelievler Mah. Atatürk Cad. No: 12/A, Haliliye / Şanlıurfa"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 font-bold">
                  📍
                </div>
                <div className="text-xs text-slate-600">
                  <strong>Şanlıurfa / {district}</strong> konumu keşif haritasında ve arama listesinde anında listelenecek.
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Logo */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Image className="w-5 h-5 text-indigo-600" />
                  3. İşletme Logosu
                </h2>
                <p className="text-xs text-slate-500 mt-1">Cihazınızdan kendi logonuzu yükleyin veya hazır logolardan seçin.</p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="w-28 h-28 rounded-2xl border-2 border-dashed border-slate-300 overflow-hidden shrink-0 flex items-center justify-center bg-slate-50 shadow-inner">
                  {logo ? (
                    <img src={logo} alt="Logo" className="w-full h-full object-cover" />
                  ) : (
                    <Scissors className="w-8 h-8 text-slate-400" />
                  )}
                </div>

                <div className="w-full space-y-3">
                  <input
                    type="file"
                    ref={logoFileRef}
                    onChange={handleLogoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoFileRef.current?.click()}
                    className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Cihazınızdan Kendi Logonuzu Yükleyin
                  </button>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase">veya Hazır Şablon Logo Seçin</label>
                    <div className="grid grid-cols-4 gap-2 mb-2">
                      {PRESET_LOGOS.map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setLogo(p)}
                          className={`h-14 rounded-xl overflow-hidden border-2 transition-all ${
                            logo === p ? 'border-indigo-600 ring-2 ring-indigo-500/30' : 'border-slate-200 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img src={p} alt={`Preset ${idx}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>

                    <input
                      type="url"
                      value={logo}
                      onChange={(e) => setLogo(e.target.value)}
                      placeholder="veya Logo Resim URL'si..."
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Kapak Fotoğrafı */}
          {currentStep === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-indigo-600" />
                  4. Kapak Fotoğrafı (Vitrin)
                </h2>
                <p className="text-xs text-slate-500 mt-1">Dükkanınızın dış veya ana vitrin fotoğrafını yükleyin.</p>
              </div>

              <div className="w-full h-48 rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative bg-slate-900">
                <img src={coverImage} alt="Cover Preview" className="w-full h-full object-cover opacity-90" />
                <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur px-3 py-1 rounded-lg text-white text-xs font-semibold">
                  Kapak Önizleme
                </div>
              </div>

              <div className="space-y-3">
                <input
                  type="file"
                  ref={coverFileRef}
                  onChange={handleCoverUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => coverFileRef.current?.click()}
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Cihazınızdan Kapak Fotoğrafı Yükleyin
                </button>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase">veya Hazır Kapak Şablonu Seçin</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                    {PRESET_COVERS.map((c, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCoverImage(c)}
                        className={`h-16 rounded-xl overflow-hidden border-2 transition-all ${
                          coverImage === c ? 'border-indigo-600 ring-2 ring-indigo-500/30' : 'border-slate-200 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={c} alt={`Cover ${idx}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>

                  <input
                    type="url"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="Veya özel kapak fotoğrafı URL'i..."
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Galeri & Dükkan İçi Fotoğrafları */}
          {currentStep === 5 && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Grid className="w-5 h-5 text-indigo-600" />
                    5. Dükkan İçi ve Saç Kesim Fotoğrafları
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">Dükkan içi, berber koltukları ve yaptığınız saç kesim fotoğraflarını ekleyin.</p>
                </div>

                <div>
                  <input
                    type="file"
                    ref={galleryFileRef}
                    onChange={handleGalleryUpload}
                    accept="image/*"
                    multiple
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => galleryFileRef.current?.click()}
                    className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Cihazdan Fotoğraf Ekle
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {gallery.map((img, idx) => (
                  <div key={idx} className="h-32 rounded-xl overflow-hidden relative group border border-slate-200 shadow-xs">
                    <img src={img} alt={`Gallery ${idx}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setGallery(gallery.filter((_, i) => i !== idx))}
                      className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-lg opacity-90 hover:opacity-100 shadow transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setGallery([...gallery, PRESET_COVERS[Math.floor(Math.random() * PRESET_COVERS.length)]])}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Örnek Fotoğraf Ekle
                </button>
              </div>
            </div>
          )}

          {/* STEP 6: Hizmetler */}
          {currentStep === 6 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Scissors className="w-5 h-5 text-indigo-600" />
                    6. Hizmetler & Fiyat Listesi
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">Müşterilerin randevu alabileceği hizmetleri ve fiyatları belirleyin.</p>
                </div>
                <button
                  type="button"
                  onClick={addService}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 shadow-sm shadow-indigo-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Hizmet Ekle
                </button>
              </div>

              <div className="space-y-3">
                {services.map((srv, idx) => (
                  <div key={srv.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={srv.name}
                        onChange={(e) => {
                          const updated = [...services];
                          updated[idx].name = e.target.value;
                          setServices(updated);
                        }}
                        placeholder="Hizmet Adı"
                        className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-slate-500">Süre:</span>
                        <input
                          type="number"
                          value={srv.durationMinutes}
                          onChange={(e) => {
                            const updated = [...services];
                            updated[idx].durationMinutes = Number(e.target.value);
                            setServices(updated);
                          }}
                          className="w-20 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <span className="text-xs text-slate-500">dk</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-slate-500">Fiyat:</span>
                        <input
                          type="number"
                          value={srv.price}
                          onChange={(e) => {
                            const updated = [...services];
                            updated[idx].price = Number(e.target.value);
                            setServices(updated);
                          }}
                          className="w-24 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-indigo-600"
                        />
                        <span className="text-xs text-slate-500">₺</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setServices(services.filter((_, i) => i !== idx))}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 7: Çalışanlar */}
          {currentStep === 7 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-600" />
                    7. Çalışan Berberler & Ekip
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">Dükkanda hizmet veren ustaları ve personeli listeleyin.</p>
                </div>
                <button
                  type="button"
                  onClick={addEmployee}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 shadow-sm shadow-indigo-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Berber Ekle
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {employees.map((emp, idx) => (
                  <div key={emp.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-3">
                    <img src={emp.avatar} alt={emp.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={emp.name}
                        onChange={(e) => {
                          const updated = [...employees];
                          updated[idx].name = e.target.value;
                          setEmployees(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs font-bold text-slate-900 focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={emp.title}
                        onChange={(e) => {
                          const updated = [...employees];
                          updated[idx].title = e.target.value;
                          setEmployees(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-[11px] text-slate-500 mt-1 focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                      />
                    </div>
                    {employees.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setEmployees(employees.filter((_, i) => i !== idx))}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 8: Çalışma Saatleri */}
          {currentStep === 8 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-indigo-600" />
                  8. Çalışma Saatleri
                </h2>
                <p className="text-xs text-slate-500 mt-1">Haftanın günlerine göre açılış ve kapanış saatlerinizi belirleyin.</p>
              </div>

              <div className="space-y-2">
                {workingHours.map((wh, idx) => (
                  <div key={wh.dayKey} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="flex items-center gap-3 w-32">
                      <input
                        type="checkbox"
                        checked={wh.isOpen}
                        onChange={(e) => {
                          const updated = [...workingHours];
                          updated[idx].isOpen = e.target.checked;
                          setWorkingHours(updated);
                        }}
                        className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-600"
                      />
                      <span className={`text-xs font-bold ${wh.isOpen ? 'text-slate-900' : 'text-slate-400 line-through'}`}>
                        {wh.dayName}
                      </span>
                    </div>

                    {wh.isOpen ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={wh.open}
                          onChange={(e) => {
                            const updated = [...workingHours];
                            updated[idx].open = e.target.value;
                            setWorkingHours(updated);
                          }}
                          className="px-2 py-1 bg-white border border-slate-200 rounded text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                        />
                        <span className="text-xs text-slate-400">-</span>
                        <input
                          type="time"
                          value={wh.close}
                          onChange={(e) => {
                            const updated = [...workingHours];
                            updated[idx].close = e.target.value;
                            setWorkingHours(updated);
                          }}
                          className="px-2 py-1 bg-white border border-slate-200 rounded text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 font-semibold px-3 py-1 bg-slate-100 rounded-md">Kapalı</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 9: Hazır Cevaplar */}
          {currentStep === 9 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-indigo-600" />
                    9. Hazır Cevaplar ("Uygulamadan Sor" Sistemi)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">Müşteriler mesaj attığında veya müsaitlik sorduğunda anında iletilecek hazır yanıtlar.</p>
                </div>
                <button
                  type="button"
                  onClick={addQuickReply}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 shadow-sm shadow-indigo-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Cevap Ekle
                </button>
              </div>

              <div className="space-y-3">
                {quickReplies.map((qr, idx) => (
                  <div key={qr.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={qr.triggerQuestion}
                        onChange={(e) => {
                          const updated = [...quickReplies];
                          updated[idx].triggerQuestion = e.target.value;
                          setQuickReplies(updated);
                        }}
                        placeholder="Örn: Bugün müsait misiniz?"
                        className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setQuickReplies(quickReplies.filter((_, i) => i !== idx))}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={qr.answerText}
                      onChange={(e) => {
                        const updated = [...quickReplies];
                        updated[idx].answerText = e.target.value;
                        setQuickReplies(updated);
                      }}
                      placeholder="Müşteriye iletilecek otomatik yanıt..."
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 10: Yayına Alma */}
          {currentStep === 10 && (
            <div className="space-y-6 text-center py-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow">
                <Rocket className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Tebrikler! İşletmeniz Yayına Hazır
                </h2>
                <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                  Tüm 10 kurulum adımı başarıyla tamamlandı. Aşağıdaki özeti kontrol edip tek tıkla işletmenizi canlıya alabilirsiniz.
                </p>
              </div>

              {/* Summary Box */}
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-left max-w-lg mx-auto space-y-3">
                <div className="flex items-center gap-3">
                  <img src={logo} alt="Logo" className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                  <div>
                    <h3 className="font-bold text-slate-900">{name || business?.name}</h3>
                    <p className="text-xs text-slate-500">{city} / {district} • {category}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200 text-center">
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <div className="text-xs text-slate-500">Hizmetler</div>
                    <div className="font-bold text-sm text-slate-900">{services.length} Adet</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <div className="text-xs text-slate-500">Berberler</div>
                    <div className="font-bold text-sm text-slate-900">{employees.length} Usta</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <div className="text-xs text-slate-500">Hazır Cevap</div>
                    <div className="font-bold text-sm text-slate-900">{quickReplies.length} Şablon</div>
                  </div>
                </div>
              </div>

              <button
                id="publish-business-btn"
                type="button"
                disabled={loading}
                onClick={handlePublish}
                className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base rounded-lg shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 mx-auto disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Rocket className="w-5 h-5" />
                    <span>İşletmeyi Canlıya Al ve Yönetim Paneline Geç</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Navigation Buttons Footer */}
          <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={handleBack}
              disabled={currentStep === 1 || loading}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-30 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Önceki Adım
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => saveCurrentStep()}
                disabled={loading}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              >
                {saveSuccess ? 'Kaydedildi ✓' : 'Taslağı Kaydet'}
              </button>

              {currentStep < 10 && (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={loading}
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-lg shadow-indigo-200 transition-all flex items-center gap-1.5"
                >
                  <span>Sonraki Adım</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
