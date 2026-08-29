import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { Business, Service, Appointment, Message, Review } from '../../types.ts';
import { 
  Scissors, Search, MapPin, Star, Calendar, Clock, 
  MessageSquare, Sparkles, Send, CheckCircle2, ChevronRight, 
  Filter, Phone, X, AlertCircle, ArrowRight, User, ShieldCheck,
  Award, Eye, Check, ExternalLink, Download, ThumbsUp, MessageCircle, RefreshCw,
  Navigation, Compass, Map as MapIcon, Zap, Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UrfaDistrictFilterBar } from './UrfaDistrictFilterBar.tsx';
import { UrfaBarberMapModal } from './UrfaBarberMapModal.tsx';
import { UrfaInteractiveMap } from './UrfaInteractiveMap.tsx';
import { AppointmentConfirmationModal } from './AppointmentConfirmationModal.tsx';
import { ReviewModal } from './ReviewModal.tsx';

interface CustomerDiscoveryPageProps {
  onNavigate: (path: string) => void;
  initialTab?: string;
}

// Preset locations for quick switching
export const URFA_PRESET_LOCATIONS: { name: string; district: string; neighborhood: string; lat: number; lng: number }[] = [
  { name: 'Devteşti (Haliliye)', district: 'Haliliye', neighborhood: 'Devteşti', lat: 37.1865, lng: 38.8160 },
  { name: 'Eyyübiye (Haşimiye / Balıklıgöl)', district: 'Eyyübiye', neighborhood: 'Haşimiye Meydanı', lat: 37.1485, lng: 38.7850 },
  { name: 'Haliliye (Bahçelievler)', district: 'Haliliye', neighborhood: 'Bahçelievler', lat: 37.1645, lng: 38.7950 },
  { name: 'Karaköprü (Atakent / Metre)', district: 'Karaköprü', neighborhood: 'Atakent', lat: 37.1985, lng: 38.7890 },
  { name: 'Karaköprü (Şenevler)', district: 'Karaköprü', neighborhood: 'Şenevler', lat: 37.1945, lng: 38.7885 },
  { name: 'Siverek (Merkez)', district: 'Siverek', neighborhood: 'Tümü', lat: 37.7560, lng: 39.3190 },
  { name: 'Birecik (Fırat Sahili)', district: 'Birecik', neighborhood: 'Tümü', lat: 37.0250, lng: 37.9780 },
  { name: 'Viranşehir (Yenişehir)', district: 'Viranşehir', neighborhood: 'Tümü', lat: 37.2340, lng: 39.7620 },
];

export const CustomerDiscoveryPage: React.FC<CustomerDiscoveryPageProps> = ({ onNavigate, initialTab }) => {
  const { user, token } = useAuth();
  const { theme, config } = useTheme();

  const [activeView, setActiveView] = useState<'discover' | 'my-appointments'>(
    initialTab === 'appointments' ? 'my-appointments' : 'discover'
  );
  const [allBarbers, setAllBarbers] = useState<Business[]>([]);
  const [filteredBarbers, setFilteredBarbers] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  // User Live Geolocation State
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; name?: string } | null>({
    lat: 37.1865,
    lng: 38.8160,
    name: 'Devteşti, Haliliye',
  });
  const [isLocating, setIsLocating] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  // Map Modal State
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapModalBarber, setMapModalBarber] = useState<Business | null>(null);

  // View Display Mode: 'feed' | 'map' | 'split'
  const [displayMode, setDisplayMode] = useState<'feed' | 'map' | 'split'>('feed');

  // Sorting State
  const [sortBy, setSortBy] = useState<'distance' | 'featured' | 'rating' | 'reviews' | 'price_asc'>('distance');

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('Tümü');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState('Tümü');
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [selectedBarberDetail, setSelectedBarberDetail] = useState<Business | null>(null);
  const [barberDetailReviews, setBarberDetailReviews] = useState<Review[]>([]);
  const [barberDetailTab, setBarberDetailTab] = useState<'services' | 'gallery' | 'reviews'>('services');

  // AI "Uygulamadan Sor" Assistant
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Booking Modal State
  const [selectedBarberForBooking, setSelectedBarberForBooking] = useState<Business | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [bookingDate, setBookingDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [bookingTime, setBookingTime] = useState<string>('14:00');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Confirmation Dialog State
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);
  const [confirmedBusiness, setConfirmedBusiness] = useState<Business | null>(null);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);

  // Review Modal State
  const [reviewModalBusiness, setReviewModalBusiness] = useState<Business | null>(null);
  const [reviewModalAppointmentId, setReviewModalAppointmentId] = useState<string | undefined>(undefined);
  const [reviewModalServiceName, setReviewModalServiceName] = useState<string | undefined>(undefined);
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Chat Drawer State
  const [activeChatBarber, setActiveChatBarber] = useState<Business | null>(null);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');

  // Customer's Appointments & Visited Barbers & Written Reviews
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [myHistoryBusinesses, setMyHistoryBusinesses] = useState<Business[]>([]);
  const [myWrittenReviews, setMyWrittenReviews] = useState<Review[]>([]);

  // Distance calculator helper (Haversine formula in KM)
  const calculateDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Trigger HTML5 GPS Geolocation
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Tarayıcınız konum özelliğini desteklemiyor.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({
          lat: latitude,
          lng: longitude,
          name: 'Canlı GPS Konumunuz',
        });
        setSortBy('distance');
        setIsLocating(false);
      },
      (error) => {
        console.warn('Geolocation failed or denied, using fallback preset:', error);
        // Fallback to Devteşti
        setUserLocation({
          lat: 37.1865,
          lng: 38.8160,
          name: 'Devteşti, Haliliye (Varsayılan)',
        });
        setSortBy('distance');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Quick preset location select handler
  const handleSelectPresetLocation = (preset: typeof URFA_PRESET_LOCATIONS[0]) => {
    setUserLocation({
      lat: preset.lat,
      lng: preset.lng,
      name: preset.name,
    });
    setSelectedDistrict(preset.district);
    setSelectedNeighborhood(preset.neighborhood);
    setSortBy('distance');
    setShowLocationPicker(false);
  };

  // Fetch All Barbers from Server
  const fetchBarbers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/barbers?city=Şanlıurfa`);
      if (res.ok) {
        const data = await res.json();
        const list: Business[] = data.barbers || [];
        setAllBarbers(list);
      }
    } catch (e) {
      console.error('Failed to fetch barbers:', e);
    } finally {
      setLoading(false);
    }
  };

  // Filter Barbers locally based on Query, District, Neighborhood & Category
  useEffect(() => {
    let result = [...allBarbers];

    // 1. District filter
    if (selectedDistrict !== 'Tümü') {
      result = result.filter(
        (b) => b.district.toLowerCase() === selectedDistrict.toLowerCase()
      );
    }

    // 2. Neighborhood filter
    if (selectedNeighborhood !== 'Tümü') {
      const targetNeighborhood = selectedNeighborhood.toLowerCase();
      result = result.filter(
        (b) =>
          b.address.toLowerCase().includes(targetNeighborhood) ||
          b.description.toLowerCase().includes(targetNeighborhood) ||
          b.district.toLowerCase().includes(targetNeighborhood)
      );
    }

    // 3. Category filter
    if (selectedCategory !== 'Tümü') {
      result = result.filter(
        (b) =>
          b.category.toLowerCase().includes(selectedCategory.toLowerCase()) ||
          b.services.some((s) => s.category.toLowerCase().includes(selectedCategory.toLowerCase()))
      );
    }

    // 4. Search Query (name, services, master barber names, address)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.district.toLowerCase().includes(q) ||
          b.address.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.services.some((s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)) ||
          b.employees.some((e) => e.name.toLowerCase().includes(q) || e.title.toLowerCase().includes(q))
      );
    }

    // 5. Apply sorting
    if (sortBy === 'distance' && userLocation) {
      result.sort((a, b) => {
        const distA = calculateDistanceKm(userLocation.lat, userLocation.lng, a.coordinates.lat, a.coordinates.lng);
        const distB = calculateDistanceKm(userLocation.lat, userLocation.lng, b.coordinates.lat, b.coordinates.lng);
        return distA - distB;
      });
    } else if (sortBy === 'rating') {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === 'reviews') {
      result.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
    } else if (sortBy === 'price_asc') {
      const minPrice = (b: Business) => Math.min(...(b.services?.map((s) => s.price) || [9999]));
      result.sort((a, b) => minPrice(a) - minPrice(b));
    } else {
      // Default: featured recommendation score
      const computeScore = (b: Business) => (b.rating || 4.5) * 20 + Math.log10((b.reviewCount || 0) + 1) * 15;
      result.sort((a, b) => computeScore(b) - computeScore(a));
    }

    setFilteredBarbers(result);
  }, [allBarbers, selectedDistrict, selectedNeighborhood, selectedCategory, searchQuery, sortBy, userLocation]);

  // Compute barber counts by district
  const barberCountsByDistrict: Record<string, number> = {};
  allBarbers.forEach((b) => {
    barberCountsByDistrict[b.district] = (barberCountsByDistrict[b.district] || 0) + 1;
  });
  barberCountsByDistrict['Tümü'] = allBarbers.length;

  // Fetch Customer History & Appointments
  const fetchCustomerHistory = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/customer/history', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyAppointments(data.appointments || []);
        setMyHistoryBusinesses(data.visitedBusinesses || []);
        setMyWrittenReviews(data.reviews || []);
      }
    } catch (e) {
      console.error('Failed to fetch history:', e);
    }
  };

  useEffect(() => {
    fetchBarbers();
  }, [sortBy]);

  useEffect(() => {
    if (activeView === 'my-appointments' || token) {
      fetchCustomerHistory();
    }
  }, [activeView, token]);

  // Load reviews when a barber detail modal opens
  const openBarberDetail = async (barber: Business, defaultTab: 'services' | 'gallery' | 'reviews' = 'services') => {
    setSelectedBarberDetail(barber);
    setBarberDetailTab(defaultTab);
    try {
      const res = await fetch(`/api/reviews/business/${barber.id}`);
      if (res.ok) {
        const data = await res.json();
        setBarberDetailReviews(data.reviews || []);
      }
    } catch (e) {
      console.error('Failed to fetch reviews:', e);
    }
  };

  // AI Barber Assistant Question
  const handleAskAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;

    setAiLoading(true);
    setAiAnswer(null);

    try {
      const res = await fetch('/api/ai/ask-barber', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: aiQuestion, userCity: 'Şanlıurfa' }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiAnswer(data.answer);
      }
    } catch (e) {
      console.error('AI error:', e);
    } finally {
      setAiLoading(false);
    }
  };

  // Open Booking Modal
  const openBookingModal = (barber: Business) => {
    if (!user) {
      onNavigate('/login');
      return;
    }
    setSelectedBarberForBooking(barber);
    setSelectedServiceId(barber.services[0]?.id || '');
    setSelectedEmployeeId(barber.employees[0]?.id || '');
  };

  // Open Review Modal
  const openReviewModal = (barber: Business, apptId?: string, srvName?: string) => {
    if (!user) {
      onNavigate('/login');
      return;
    }
    setReviewModalBusiness(barber);
    setReviewModalAppointmentId(apptId);
    setReviewModalServiceName(srvName);
    setShowReviewModal(true);
  };

  // Handle Review Submitted
  const handleReviewSubmitted = (newReview: Review, updatedRating: number, updatedCount: number) => {
    // Update local barbers list
    setAllBarbers((prev) =>
      prev.map((b) => (b.id === newReview.businessId ? { ...b, rating: updatedRating, reviewCount: updatedCount } : b))
    );
    setBarberDetailReviews((prev) => [newReview, ...prev]);
    fetchCustomerHistory();
  };

  // Confirm Appointment & Trigger Confirmation Modal with Calendar options
  const handleConfirmBooking = async () => {
    if (!selectedBarberForBooking || !selectedServiceId) return;

    setBookingSubmitting(true);
    try {
      const res = await fetch('/api/appointments/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          businessId: selectedBarberForBooking.id,
          serviceId: selectedServiceId,
          employeeId: selectedEmployeeId,
          date: bookingDate,
          timeSlot: bookingTime,
          notes: bookingNotes,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const createdAppt: Appointment = data.appointment;
        
        // Setup Confirmation Dialog
        setConfirmedAppointment(createdAppt);
        setConfirmedBusiness(selectedBarberForBooking);
        setSelectedBarberForBooking(null);
        setShowConfirmationModal(true);

        fetchCustomerHistory();
      }
    } catch (e) {
      console.error('Failed to create appointment:', e);
    } finally {
      setBookingSubmitting(false);
    }
  };

  // Open Chat Drawer
  const openChatWithBarber = async (barber: Business) => {
    if (!user) {
      onNavigate('/login');
      return;
    }
    setActiveChatBarber(barber);

    try {
      const res = await fetch(`/api/messages/${barber.id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setChatMessages(data.messages || []);
      }
    } catch (e) {
      console.error('Error fetching chat:', e);
    }
  };

  // Send Message from Customer
  const handleSendCustomerMessage = async (customText?: string) => {
    const text = customText || chatInput;
    if (!text.trim() || !activeChatBarber) return;

    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          businessId: activeChatBarber.id,
          text,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setChatMessages((prev) => {
          const list = [...prev, data.message];
          if (data.autoReply) list.push(data.autoReply);
          return list;
        });
        setChatInput('');
      }
    } catch (e) {
      console.error('Error sending message:', e);
    }
  };

  const isLight = theme === 'light-stone';

  return (
    <div className={`min-h-[calc(100vh-4rem)] transition-colors ${
      isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#0B1120] text-slate-100'
    }`}>
      
      {/* Top Hero Banner - BERBERO Style */}
      <div className={`border-b py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-colors ${
        isLight
          ? 'bg-gradient-to-b from-white to-slate-100 border-slate-200 text-slate-900'
          : 'bg-gradient-to-b from-[#0F172A] to-[#0B1120] border-amber-500/20 text-white'
      }`}>
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-10 w-80 h-80 bg-amber-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="max-w-2xl text-center lg:text-left"
            >
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-500 text-xs font-bold mb-4 shadow-xs"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-500 animate-bounce" />
                <span>Şanlıurfa Berber & Erkek Kuaförü Ağı</span>
              </motion.div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                Şanlıurfa'da Usta Berberini Bul,<br />
                <span className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
                  Sıra Beklemeden Randevunu Al.
                </span>
              </h1>
              <p className="text-sm sm:text-base mt-3.5 max-w-xl leading-relaxed opacity-80">
                Haliliye, Karaköprü, Eyyübiye ve tüm ilçelerdeki berberleri gerçek müşteri değerlendirmeleriyle inceleyin, usta seçin ve 10 saniyede randevu oluşturun.
              </p>

              {/* View Navigation Switch */}
              {user && (
                <div className="flex items-center gap-2.5 mt-6 justify-center lg:justify-start">
                  <motion.button
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveView('discover')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      activeView === 'discover'
                        ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-lg shadow-amber-950/40'
                        : isLight
                        ? 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                        : 'bg-[#1E293B] text-slate-300 hover:text-white border border-slate-700'
                    }`}
                  >
                    <Scissors className="w-4 h-4" />
                    <span>Berberleri Keşfet</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveView('my-appointments')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      activeView === 'my-appointments'
                        ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-lg shadow-amber-950/40'
                        : isLight
                        ? 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                        : 'bg-[#1E293B] text-slate-300 hover:text-white border border-slate-700'
                    }`}
                  >
                    <Calendar className="w-4 h-4 text-amber-500" />
                    <span>Ziyaret Geçmişim & Randevularım ({myAppointments.length})</span>
                  </motion.button>
                </div>
              )}
            </motion.div>

            {/* AI Urfa Berber Asistanı Box */}
            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.15 }}
              className={`w-full lg:w-96 p-5 rounded-3xl backdrop-blur-md shadow-2xl border relative ${
                isLight ? 'bg-white/90 border-slate-200 text-slate-900 shadow-slate-200/60' : 'bg-[#1E293B]/90 border-amber-500/25 text-white shadow-slate-950/60'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-500">
                  Uygulamadan Sor (BERBERO Asistanı)
                </h3>
              </div>
              <p className="text-xs opacity-75 mb-3">
                "Haliliye'de en iyi fade nerede?", "Sakal tıraşı ve maske fiyatı nedir?"
              </p>

              <form onSubmit={handleAskAI} className="space-y-2">
                <div className="relative">
                  <input
                    type="text"
                    value={aiQuestion}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    placeholder="Urfa berberleri hakkında usta tavsiyesi sor..."
                    className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                      isLight ? 'bg-slate-100 border border-slate-300 text-slate-900' : 'bg-[#0F172A] border border-slate-700 text-white'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="absolute right-1.5 top-1.5 p-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 font-bold rounded-lg transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>

              {aiLoading && (
                <div className="mt-3 text-xs text-amber-400 flex items-center gap-2 animate-pulse font-medium">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Şanlıurfa berberleri taranıyor...
                </div>
              )}

              {aiAnswer && (
                <div className={`mt-3 p-3 rounded-xl text-xs leading-relaxed max-h-40 overflow-y-auto border ${
                  isLight ? 'bg-slate-50 border-amber-300 text-slate-800' : 'bg-[#0F172A]/90 border-amber-500/30 text-slate-200'
                }`}>
                  {aiAnswer}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* VIEW 1: DISCOVER BARBERS */}
        {activeView === 'discover' && (
          <div className="space-y-6">
            
            {/* ŞANLIURFA DISTRICT & NEIGHBORHOOD SEARCH FILTER BAR */}
            <UrfaDistrictFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedDistrict={selectedDistrict}
              onDistrictSelect={setSelectedDistrict}
              selectedNeighborhood={selectedNeighborhood}
              onNeighborhoodSelect={setSelectedNeighborhood}
              selectedCategory={selectedCategory}
              onCategorySelect={setSelectedCategory}
              barberCountsByDistrict={barberCountsByDistrict}
              totalResultsCount={filteredBarbers.length}
              onOpenMap={() => {
                setMapModalBarber(filteredBarbers[0] || null);
                setShowMapModal(true);
              }}
              onUseCurrentLocation={handleUseCurrentLocation}
              isLocating={isLocating}
              userLocationName={userLocation?.name}
            />

            {/* Quick Location Switcher & Current GPS Active Notice */}
            <div className={`p-3.5 sm:p-4 rounded-2xl border transition-all ${
              isLight ? 'bg-amber-50/80 border-amber-200 text-slate-900' : 'bg-[#1E293B]/70 border-amber-500/20 text-slate-200'
            }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-500 shrink-0">
                    <Navigation className="w-4 h-4 animate-spin-slow" />
                  </div>
                  <div>
                    <div className="text-xs font-black flex items-center gap-2">
                      <span>Mevcut Konum Noktanız:</span>
                      <span className="text-amber-500 underline font-extrabold">{userLocation?.name || 'Şanlıurfa Merkez'}</span>
                    </div>
                    <p className="text-[11px] opacity-75">
                      Berberler bu konuma olan gerçek kuş uçuşu ve yol mesafesine göre canlı hesaplanır.
                    </p>
                  </div>
                </div>

                {/* Quick Switch Preset Buttons */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
                    Hızlı Konum:
                  </span>
                  {URFA_PRESET_LOCATIONS.map((preset) => {
                    const isActive = userLocation?.name === preset.name;
                    return (
                      <motion.button
                        key={preset.name}
                        whileHover={{ scale: 1.05, y: -1 }}
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={() => handleSelectPresetLocation(preset)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all border cursor-pointer ${
                          isActive
                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm font-black'
                            : isLight
                            ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                        }`}
                      >
                        📍 {preset.name.split(' (')[0]}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Ranking & Sorting Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold opacity-75 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  Sıralama:
                </span>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <motion.button
                    whileHover={{ scale: 1.04, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setSortBy('distance')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer flex items-center gap-1 ${
                      sortBy === 'distance'
                        ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 border-amber-400 shadow-md shadow-amber-900/30 font-black'
                        : isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        : 'bg-[#1E293B] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Navigation className="w-3 h-3" />
                    <span>📍 En Yakın Berberler ({userLocation?.name?.split(',')[0] || 'Konum'})</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.04, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setSortBy('featured')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                      sortBy === 'featured'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-900/30'
                        : isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        : 'bg-[#1E293B] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    👑 En Çok Tavsiye Edilen
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.04, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setSortBy('rating')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                      sortBy === 'rating'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-900/30'
                        : isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        : 'bg-[#1E293B] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    ⭐ Puanı En Yüksek (5.0)
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.04, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setSortBy('reviews')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                      sortBy === 'reviews'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-900/30'
                        : isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        : 'bg-[#1E293B] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    💬 En Çok Yorum Alan
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.04, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setSortBy('price_asc')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                      sortBy === 'price_asc'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-900/30'
                        : isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        : 'bg-[#1E293B] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    💵 En Uygun Fiyat
                  </motion.button>
                </div>
              </div>

              {/* Display View Mode Switcher: Cards vs Map vs Split */}
              <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-2xl border border-slate-800 shrink-0 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setDisplayMode('feed')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    displayMode === 'feed'
                      ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Kartlar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDisplayMode('map')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    displayMode === 'map'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black shadow-md shadow-blue-900/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Canlı Harita</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDisplayMode('split')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer hidden md:flex ${
                    displayMode === 'split'
                      ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Harita + Liste</span>
                </button>
              </div>
            </div>

            {/* INLINE INTERACTIVE MAP (When Display Mode is 'map' or 'split') */}
            {(displayMode === 'map' || displayMode === 'split') && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full mb-4"
              >
                <UrfaInteractiveMap
                  barbers={filteredBarbers.length > 0 ? filteredBarbers : allBarbers}
                  userLocation={userLocation}
                  selectedBarberId={mapModalBarber?.id || (filteredBarbers[0]?.id)}
                  onSelectBarber={(barber) => {
                    setMapModalBarber(barber);
                  }}
                  onBookBarber={(barber) => {
                    openBookingModal(barber);
                  }}
                  onMessageBarber={(barber) => {
                    openChatWithBarber(barber);
                  }}
                  onRecenterGPS={handleUseCurrentLocation}
                  isLocating={isLocating}
                  isLight={isLight}
                />
              </motion.div>
            )}

            {/* Barber Cards Feed (When in 'feed' or 'split' mode) */}
            {displayMode !== 'map' && (loading ? (
              <div className="text-center py-20">
                <div className="w-10 h-10 border-3 border-slate-700 border-t-amber-500 rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-xs text-slate-400 font-medium">Şanlıurfa berberleri listeleniyor...</p>
              </div>
            ) : filteredBarbers.length === 0 ? (
              <div className={`rounded-3xl border p-12 text-center shadow-xl ${
                isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0F172A] border-amber-500/20 text-white'
              }`}>
                <Scissors className="w-14 h-14 text-amber-500/40 mx-auto mb-3" />
                <h3 className="font-extrabold text-lg">
                  "{searchQuery || selectedDistrict || selectedNeighborhood}" kriterine uygun berber bulunamadı
                </h3>
                <p className="text-xs opacity-70 mt-1 max-w-md mx-auto">
                  Farklı bir ilçe veya semt seçebilir ya da filtreleri temizleyebilirsiniz.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDistrict('Tümü');
                    setSelectedNeighborhood('Tümü');
                    setSelectedCategory('Tümü');
                  }}
                  className="mt-5 px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 rounded-xl text-xs font-black shadow-md hover:brightness-110 transition-all"
                >
                  Tüm Şanlıurfa Berberlerini Göster
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBarbers.map((barber, index) => {
                  const isTopRanked = index === 0 || (barber.rating >= 4.8 && (barber.reviewCount || 0) >= 100);
                  const distanceKm = userLocation
                    ? calculateDistanceKm(
                        userLocation.lat,
                        userLocation.lng,
                        barber.coordinates.lat,
                        barber.coordinates.lng
                      )
                    : null;

                  const getDirectionsUrl = () => {
                    if (userLocation) {
                      return `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${barber.coordinates.lat},${barber.coordinates.lng}&travelmode=driving`;
                    }
                    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(barber.name + ' ' + barber.address)}`;
                  };

                  return (
                    <motion.div
                      key={barber.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(index * 0.05, 0.4) }}
                      whileHover={{ y: -6, scale: 1.01 }}
                      className={`rounded-3xl border shadow-xl overflow-hidden flex flex-col justify-between transition-all duration-300 group hover:shadow-2xl relative ${
                        isLight
                          ? 'bg-white border-slate-200 hover:border-amber-400 text-slate-900 shadow-slate-200/60'
                          : 'bg-[#0F172A] border-slate-800 hover:border-amber-500/40 text-white shadow-slate-950/80'
                      }`}
                    >
                      <div>
                        {/* Barber Cover Image & Badges */}
                        <div className="h-48 w-full relative overflow-hidden bg-slate-950">
                          <img
                            src={barber.coverImage || 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80'}
                            alt={barber.name}
                            className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 opacity-90"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40"></div>

                          {/* Top Rating Badge */}
                          <button
                            type="button"
                            onClick={() => openBarberDetail(barber, 'reviews')}
                            className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-bold text-white border border-amber-500/30 flex items-center gap-1 shadow-md hover:scale-105 transition-transform cursor-pointer"
                            title="Tüm Müşteri Yorumlarını Gör"
                          >
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{barber.rating}</span>
                            <span className="text-slate-300 font-normal">({barber.reviewCount} yorum)</span>
                          </button>

                          {/* Live Distance Ribbon */}
                          {distanceKm !== null && (
                            <div className="absolute top-3 right-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-[10px] px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1 border border-emerald-400/40 animate-pulse">
                              <Navigation className="w-2.5 h-2.5" />
                              <span>
                                {distanceKm < 1
                                  ? `${Math.round(distanceKm * 1000)} m`
                                  : `${distanceKm.toFixed(1)} km`}
                              </span>
                            </div>
                          )}

                          {/* District Badge */}
                          <div className={`absolute bottom-3 left-3 text-slate-950 font-extrabold text-[11px] px-2.5 py-0.5 rounded-full shadow-md ${
                            isTopRanked ? 'bg-amber-400 text-slate-950' : 'bg-white/90 text-slate-950'
                          }`}>
                            {barber.district} / Urfa
                          </div>

                          {/* Interactive Map Quick Focus Button on Image */}
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            type="button"
                            onClick={() => {
                              setMapModalBarber(barber);
                              setShowMapModal(true);
                            }}
                            className="absolute bottom-3 right-3 bg-slate-950/90 hover:bg-slate-900 text-amber-300 hover:text-white text-[11px] font-bold px-2.5 py-1 rounded-xl border border-amber-500/40 backdrop-blur-md flex items-center gap-1 transition-colors shadow-lg cursor-pointer"
                            title="Bu berberi Urfa haritasında görüntüle"
                          >
                            <MapPin className="w-3 h-3 text-amber-400" />
                            <span>Haritada Gör</span>
                          </motion.button>
                        </div>

                        {/* Barber Information */}
                        <div className="p-5 space-y-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={barber.logo || 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=100&auto=format&fit=crop&q=80'}
                              alt={barber.name}
                              className="w-12 h-12 rounded-2xl object-cover border border-amber-500/30 shadow-md shrink-0 bg-slate-900"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <h3 className="font-black text-base truncate group-hover:text-amber-500 transition-colors">
                                  {barber.name}
                                </h3>
                              </div>
                              <p className="text-xs text-amber-500 font-semibold truncate mt-0.5">{barber.category}</p>
                            </div>
                          </div>

                          <p className="text-xs opacity-75 line-clamp-2 leading-relaxed">
                            {barber.description || `${barber.district} bölgesinde profesyonel saç, sakal ve bakım hizmetleri.`}
                          </p>

                          <div className="space-y-1">
                            <div className="text-[11px] opacity-80 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span className="truncate font-medium">{barber.address || `${barber.district}, Şanlıurfa`}</span>
                            </div>

                            {distanceKm !== null && (
                              <div className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 pl-5">
                                <span>📍 Konumunuza mesafe:</span>
                                <span className="underline">
                                  {distanceKm < 1
                                    ? `${Math.round(distanceKm * 1000)} metre yakınınızda`
                                    : `${distanceKm.toFixed(1)} km mesafede`}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Top Services Preview */}
                          <div className="space-y-1.5 pt-1">
                            {barber.services.slice(0, 2).map((s) => (
                              <div
                                key={s.id}
                                className={`flex items-center justify-between text-xs py-1.5 px-3 rounded-xl border ${
                                  isLight
                                    ? 'bg-slate-50 border-slate-200 text-slate-800'
                                    : 'bg-[#1E293B]/80 border-slate-800 text-slate-200'
                                }`}
                              >
                                <span className="font-medium truncate mr-2">{s.name}</span>
                                <span className="font-black text-amber-500 shrink-0">{s.price} ₺</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Card Actions Footer */}
                      <div className="p-4 pt-0 space-y-2 mt-auto">
                        {/* Action Buttons Row 1: Detay, Harita/Yol Tarifi */}
                        <div className="grid grid-cols-2 gap-2">
                          <motion.button
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => openBarberDetail(barber, 'services')}
                            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                              isLight
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                                : 'bg-[#1E293B] hover:bg-slate-800 text-slate-200 border-slate-700'
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5 text-amber-400" />
                            <span>Hizmet & Detay</span>
                          </motion.button>

                          <a
                            href={getDirectionsUrl()}
                            target="_blank"
                            rel="noreferrer"
                            className="py-2 px-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 hover:text-blue-300 border border-blue-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                            title="Google Haritalar ile Canlı Yol Tarifi"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Yol Tarifi Al</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        </div>

                        {/* Action Buttons Row 2: Soru Sor & Randevu Al */}
                        <div className="grid grid-cols-2 gap-2">
                          <motion.button
                            whileHover={{ scale: 1.03, y: -1 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => openChatWithBarber(barber)}
                            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                              isLight
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                                : 'bg-[#1E293B] hover:bg-slate-800 text-slate-200 border-slate-700'
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-amber-500" />
                            <span>Mesaj Yaz</span>
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.04, y: -2 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => openBookingModal(barber)}
                            className="py-2.5 px-3 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 font-black rounded-xl text-xs shadow-md shadow-amber-950/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Calendar className="w-3.5 h-3.5 text-slate-950" />
                            <span>Randevu Al</span>
                          </motion.button>
                        </div>

                        {/* Quick Review Button */}
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => openReviewModal(barber)}
                          className={`w-full py-2 text-[11px] font-bold rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                            isLight
                              ? 'text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-300'
                              : 'text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span>Bu Berberi Değerlendir & Yorum Yaz</span>
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* VIEW 2: MY APPOINTMENTS & VISITED BARBERS (GEÇMİŞİM) */}
        {activeView === 'my-appointments' && (
          <div className="space-y-6">
            
            {/* Header */}
            <div className={`rounded-3xl border p-6 sm:p-8 space-y-6 shadow-2xl ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#0F172A] border-amber-500/20'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 border-slate-800/80">
                <div>
                  <h2 className="text-xl font-black">Ziyaret Geçmişim & Randevularım</h2>
                  <p className="text-xs opacity-75 mt-0.5">En son gittiğiniz berberler, randevu durumları ve değerlendirdiğiniz salonlar.</p>
                </div>
                <button
                  onClick={() => setActiveView('discover')}
                  className={`px-4 py-2 text-xs font-bold rounded-xl border flex items-center gap-1.5 self-start sm:self-auto ${
                    isLight
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border-slate-700'
                  }`}
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Yeni Berber Keşfet</span>
                </button>
              </div>

              {/* SECTION: En Son Gittiğim Berberler (Ziyaret Ettiğim Yerler) */}
              {myHistoryBusinesses.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                      <Award className="w-4 h-4" />
                      En Son Gittiğim Berberler ({myHistoryBusinesses.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {myHistoryBusinesses.map((b) => (
                      <div
                        key={b.id}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img src={b.logo || b.coverImage} alt={b.name} className="w-10 h-10 rounded-xl object-cover border border-amber-500/30" />
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs truncate">{b.name}</h4>
                            <p className="text-[10px] text-amber-500">{b.district} • {b.rating} ⭐</p>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <button
                            onClick={() => openBookingModal(b)}
                            className="px-2.5 py-1 bg-amber-500 text-slate-950 text-[10px] font-black rounded-lg hover:bg-amber-400"
                          >
                            Tekrar Randevu Al
                          </button>
                          <button
                            onClick={() => openReviewModal(b)}
                            className="px-2.5 py-1 bg-slate-800 text-amber-300 text-[10px] font-bold rounded-lg hover:bg-slate-700"
                          >
                            ⭐ Değerlendir
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION: Tüm Randevular */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider opacity-75 mb-3">
                  Tüm Randevularım ({myAppointments.length})
                </h3>

                {myAppointments.length === 0 ? (
                  <div className="text-center py-12 border border-dashed rounded-2xl border-slate-800">
                    <Calendar className="w-12 h-12 mx-auto mb-3 opacity-40" />
                    <h3 className="font-bold text-sm">Henüz kayıtlı bir randevunuz bulunmuyor</h3>
                    <p className="text-xs opacity-70 mt-1 mb-4">Şanlıurfa berberlerini keşfedip hemen ilk randevunuzu alabilirsiniz.</p>
                    <button
                      onClick={() => setActiveView('discover')}
                      className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black rounded-xl text-xs shadow-lg shadow-amber-950/40"
                    >
                      Berberleri İncele
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {myAppointments.map((appt) => {
                      const matchedBiz = allBarbers.find((b) => b.id === appt.businessId);

                      return (
                        <div
                          key={appt.id}
                          className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 shadow-md transition-all ${
                            isLight
                              ? 'bg-slate-50 border-slate-200 hover:border-amber-300'
                              : 'bg-[#1E293B]/70 border-slate-800 hover:border-amber-500/30'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <h4 className="font-black text-sm">{appt.businessName}</h4>
                              <span className={`px-2.5 py-0.5 text-[10px] font-black rounded-full ${
                                appt.status === 'CONFIRMED' || appt.status === 'COMPLETED'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : appt.status === 'PENDING'
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                  : 'bg-slate-800 text-slate-400'
                              }`}>
                                {appt.status === 'CONFIRMED' ? 'Onaylandı ✓' : appt.status === 'COMPLETED' ? 'Tamamlandı' : appt.status}
                              </span>
                            </div>

                            <p className="text-xs">
                              <strong className="text-amber-500 font-bold">Hizmet:</strong> {appt.serviceName} ({appt.servicePrice} ₺ • {appt.serviceDuration} dk)
                            </p>
                            <p className="text-xs opacity-75 mt-1">
                              <strong>Usta:</strong> {appt.employeeName}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs">
                            <div className="font-bold text-amber-500 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>{appt.date} • {appt.timeSlot}</span>
                            </div>

                            {matchedBiz && (
                              <button
                                type="button"
                                onClick={() => openReviewModal(matchedBiz, appt.id, appt.serviceName)}
                                className="px-3 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 rounded-lg text-[11px] font-bold flex items-center gap-1"
                              >
                                <Star className="w-3 h-3 fill-amber-400" />
                                <span>Değerlendir</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SECTION: Yazdığım Değerlendirmeler */}
              {myWrittenReviews.length > 0 && (
                <div className="pt-4 border-t border-slate-800">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-500 mb-3 flex items-center gap-1.5">
                    <Star className="w-4 h-4 fill-amber-400" />
                    Yazdığım Yorumlar & Puanlarım ({myWrittenReviews.length})
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {myWrittenReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className={`p-4 rounded-2xl border space-y-2 ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/60 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-xs">{rev.businessName}</h4>
                          <div className="flex items-center gap-0.5 text-amber-400 text-xs font-black">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            <span>{rev.rating}.0</span>
                          </div>
                        </div>
                        <p className="text-xs italic opacity-85 leading-relaxed">"{rev.comment}"</p>
                        <div className="text-[10px] opacity-60">
                          {rev.serviceName} • {new Date(rev.createdAt).toLocaleDateString('tr-TR')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: APPOINTMENT BOOKING FORM MODAL */}
      {selectedBarberForBooking && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className={`rounded-3xl max-w-lg w-full p-6 shadow-2xl border relative max-h-[90vh] overflow-y-auto ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0F172A] border-amber-500/30 text-white'
          }`}>
            <button
              onClick={() => setSelectedBarberForBooking(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-slate-800/60 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-500">BERBERO Randevu Talebi</span>
                <h3 className="text-xl font-black mt-0.5">{selectedBarberForBooking.name}</h3>
                <p className="text-xs opacity-75">{selectedBarberForBooking.district}, Şanlıurfa</p>
              </div>

              {/* Select Service */}
              <div>
                <label className="block text-xs font-bold text-amber-500 uppercase tracking-wider mb-2">
                  1. Hizmet Seçiniz
                </label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedBarberForBooking.services.map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => setSelectedServiceId(srv.id)}
                      className={`w-full p-3 rounded-2xl border text-left text-xs flex items-center justify-between transition-all ${
                        selectedServiceId === srv.id
                          ? 'border-amber-500 bg-amber-500/15 ring-1 ring-amber-500'
                          : isLight
                          ? 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                          : 'border-slate-800 bg-[#1E293B]/70 hover:bg-[#1E293B]'
                      }`}
                    >
                      <div>
                        <div className="font-bold">{srv.name}</div>
                        <div className="text-[11px] opacity-70">{srv.durationMinutes} dakika • {srv.description}</div>
                      </div>
                      <span className="font-black text-amber-500 text-sm">{srv.price} ₺</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Select Barber / Employee */}
              <div>
                <label className="block text-xs font-bold text-amber-500 uppercase tracking-wider mb-2">
                  2. Berber / Usta Tercihi
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {selectedBarberForBooking.employees.map((emp) => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => setSelectedEmployeeId(emp.id)}
                      className={`p-2.5 rounded-2xl border text-left text-xs flex items-center gap-2.5 transition-all ${
                        selectedEmployeeId === emp.id
                          ? 'border-amber-500 bg-amber-500/15 ring-1 ring-amber-500 font-bold'
                          : isLight
                          ? 'border-slate-200 bg-slate-50'
                          : 'border-slate-800 bg-[#1E293B]/70 hover:bg-[#1E293B]'
                      }`}
                    >
                      <img src={emp.avatar} alt={emp.name} className="w-8 h-8 rounded-xl object-cover" />
                      <div className="truncate">
                        <div className="font-bold truncate">{emp.name}</div>
                        <div className="text-[10px] opacity-70 truncate">{emp.title}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Date and Time Slot */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-amber-500 uppercase tracking-wider mb-1">
                    3. Tarih
                  </label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 ${
                      isLight ? 'bg-slate-50 border border-slate-300 text-slate-900' : 'bg-[#1E293B] border border-slate-700 text-white'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-500 uppercase tracking-wider mb-1">
                    4. Saat Dilimi
                  </label>
                  <select
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 ${
                      isLight ? 'bg-slate-50 border border-slate-300 text-slate-900' : 'bg-[#1E293B] border border-slate-700 text-white'
                    }`}
                  >
                    {['09:30', '10:15', '11:00', '12:00', '13:30', '14:30', '15:30', '16:30', '17:30', '18:45', '19:30'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-amber-500 uppercase tracking-wider mb-1">
                  Özel İstek / Not
                </label>
                <input
                  type="text"
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Örn: Sıcak havlu sakal ve yanlar sıfır fade kesim..."
                  className={`w-full px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-slate-50 border border-slate-300 text-slate-900' : 'bg-[#1E293B] border border-slate-700 text-white'
                  }`}
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={bookingSubmitting}
                onClick={handleConfirmBooking}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 font-black text-xs rounded-2xl shadow-xl shadow-amber-950/60 transition-all flex items-center justify-center gap-2 mt-3 cursor-pointer"
              >
                {bookingSubmitting ? (
                  <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Randevuyu Onayla ve Tamamla</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: APPOINTMENT CONFIRMATION DIALOG */}
      <AppointmentConfirmationModal
        isOpen={showConfirmationModal}
        onClose={() => setShowConfirmationModal(false)}
        appointment={confirmedAppointment}
        business={confirmedBusiness}
        onViewAppointments={() => {
          setShowConfirmationModal(false);
          setActiveView('my-appointments');
        }}
      />

      {/* MODAL 3: REVIEW MODAL (Değerlendir & Yorum Yaz) */}
      <ReviewModal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        business={reviewModalBusiness}
        appointmentId={reviewModalAppointmentId}
        serviceName={reviewModalServiceName}
        token={token}
        onReviewSubmitted={handleReviewSubmitted}
      />

      {/* MODAL 4: BARBER DETAIL, REVIEWS & GALLERY MODAL */}
      {selectedBarberDetail && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className={`rounded-3xl max-w-3xl w-full p-6 relative max-h-[90vh] overflow-y-auto shadow-2xl border ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0F172A] border-amber-500/30 text-white'
          }`}>
            <button
              onClick={() => setSelectedBarberDetail(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-slate-800/60 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Barber Header */}
            <div className="flex items-center gap-4 mb-6">
              <img
                src={selectedBarberDetail.logo || selectedBarberDetail.coverImage}
                alt={selectedBarberDetail.name}
                className="w-16 h-16 rounded-2xl object-cover border border-amber-500/30 shadow-md bg-slate-900"
              />
              <div>
                <h3 className="text-xl font-black">{selectedBarberDetail.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="flex items-center gap-1 text-amber-500 font-bold text-xs">
                    <Star className="w-4 h-4 fill-amber-400" />
                    {selectedBarberDetail.rating} ({selectedBarberDetail.reviewCount} Değerlendirme)
                  </span>
                  <span className="text-xs opacity-60">•</span>
                  <span className="text-xs opacity-75">{selectedBarberDetail.district}, Şanlıurfa</span>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 border-b pb-3 border-slate-800 mb-5">
              <button
                type="button"
                onClick={() => setBarberDetailTab('services')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  barberDetailTab === 'services'
                    ? 'bg-amber-500 text-slate-950'
                    : isLight
                    ? 'text-slate-600 hover:bg-slate-100'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                ✂️ Hizmetler & Fiyatlar ({selectedBarberDetail.services?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setBarberDetailTab('reviews')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  barberDetailTab === 'reviews'
                    ? 'bg-amber-500 text-slate-950'
                    : isLight
                    ? 'text-slate-600 hover:bg-slate-100'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                ⭐ Müşteri Yorumları ({barberDetailReviews.length || selectedBarberDetail.reviewCount})
              </button>
              <button
                type="button"
                onClick={() => setBarberDetailTab('gallery')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  barberDetailTab === 'gallery'
                    ? 'bg-amber-500 text-slate-950'
                    : isLight
                    ? 'text-slate-600 hover:bg-slate-100'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                📸 Salon Fotoğrafları ({selectedBarberDetail.gallery?.length || 0})
              </button>
            </div>

            {/* Tab 1: Services */}
            {barberDetailTab === 'services' && (
              <div className="space-y-2.5">
                {selectedBarberDetail.services.map((srv) => (
                  <div
                    key={srv.id}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                      isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm">{srv.name}</div>
                      <div className="text-xs opacity-70 mt-0.5">{srv.durationMinutes} dakika • {srv.description}</div>
                    </div>
                    <span className="font-black text-amber-500 text-base">{srv.price} ₺</span>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 2: Reviews */}
            {barberDetailTab === 'reviews' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25">
                  <div>
                    <div className="text-lg font-black text-amber-500 flex items-center gap-1.5">
                      <Star className="w-5 h-5 fill-amber-400" />
                      {selectedBarberDetail.rating} / 5.0
                    </div>
                    <p className="text-xs opacity-75">Toplam {selectedBarberDetail.reviewCount} onaylı müşteri değerlendirmesi</p>
                  </div>
                  <button
                    onClick={() => {
                      const biz = selectedBarberDetail;
                      setSelectedBarberDetail(null);
                      openReviewModal(biz);
                    }}
                    className="px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black rounded-xl text-xs shadow-md"
                  >
                    ⭐ Değerlendir & Yorum Yaz
                  </button>
                </div>

                {barberDetailReviews.length === 0 ? (
                  <div className="text-center py-10 opacity-70 text-xs">
                    Bu berber için ilk değerlendirmeyi ve yorumu siz yazın!
                  </div>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {barberDetailReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className={`p-4 rounded-2xl border space-y-2 ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/60 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center font-bold text-xs">
                              {rev.customerName.charAt(0)}
                            </div>
                            <span className="font-bold text-xs">{rev.customerName}</span>
                          </div>
                          <div className="flex items-center gap-0.5 text-amber-400 text-xs font-black">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            <span>{rev.rating}.0</span>
                          </div>
                        </div>
                        <p className="text-xs leading-relaxed opacity-85">"{rev.comment}"</p>
                        <div className="text-[10px] opacity-60">
                          {rev.serviceName} • {new Date(rev.createdAt).toLocaleDateString('tr-TR')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Gallery */}
            {barberDetailTab === 'gallery' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedBarberDetail.gallery && selectedBarberDetail.gallery.length > 0 ? (
                  selectedBarberDetail.gallery.map((img, i) => (
                    <div key={i} className="h-52 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
                      <img src={img} alt={`Salon ${i + 1}`} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 text-center py-10 opacity-70 text-xs">
                    Henüz salon galerisi yüklenmemiş.
                  </div>
                )}
              </div>
            )}

            {/* Modal Bottom Actions */}
            <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end gap-3">
              <button
                onClick={() => setSelectedBarberDetail(null)}
                className="px-4 py-2.5 text-xs font-bold opacity-75 hover:opacity-100"
              >
                Kapat
              </button>
              <button
                onClick={() => {
                  const b = selectedBarberDetail;
                  setSelectedBarberDetail(null);
                  openBookingModal(b);
                }}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black rounded-xl text-xs shadow-lg shadow-amber-950/40"
              >
                Bu Berberden Randevu Al
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER: CHAT WITH BARBER */}
      {activeChatBarber && (
        <div className={`fixed inset-y-0 right-0 max-w-md w-full shadow-2xl border-l z-50 flex flex-col animate-in slide-in-from-right duration-200 ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0F172A] border-amber-500/20 text-white'
        }`}>
          <div className={`p-4 border-b flex items-center justify-between ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#1E293B]/70 border-slate-800'
          }`}>
            <div className="flex items-center gap-3">
              <img src={activeChatBarber.logo} alt={activeChatBarber.name} className="w-10 h-10 rounded-xl object-cover border border-amber-500/30" />
              <div>
                <h4 className="font-black text-xs">{activeChatBarber.name}</h4>
                <p className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                  Çevrimiçi • Uygulamadan Sor
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveChatBarber(null)}
              className="p-1.5 text-slate-400 hover:text-white bg-slate-800/60 rounded-xl"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Questions */}
          <div className="p-3 bg-slate-950/60 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[10px] font-bold text-amber-500 shrink-0">Hızlı Sor:</span>
            {activeChatBarber.quickReplies.map((qr) => (
              <button
                key={qr.id}
                onClick={() => handleSendCustomerMessage(qr.triggerQuestion)}
                className="px-2.5 py-1 bg-[#1E293B] hover:bg-amber-500 hover:text-slate-950 text-slate-200 border border-slate-700 rounded-lg text-[10px] font-medium shrink-0 transition-colors"
              >
                {qr.triggerQuestion}
              </button>
            ))}
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {chatMessages.length === 0 ? (
              <div className="text-center py-12 opacity-60 text-xs">
                Şanlıurfa berberine müsaitlik, fiyat veya stil hakkında soru sorun.
              </div>
            ) : (
              chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.senderRole === 'CUSTOMER' ? 'items-end' : 'items-start'}`}
                >
                  <div className="text-[10px] opacity-60 mb-0.5">{msg.senderName}</div>
                  <div className={`p-3 rounded-2xl max-w-xs text-xs leading-relaxed ${
                    msg.senderRole === 'CUSTOMER'
                      ? 'bg-amber-500 text-slate-950 font-semibold rounded-br-none'
                      : 'bg-[#1E293B] text-slate-200 border border-slate-700 rounded-bl-none'
                  }`}>
                    {msg.text}
                    {msg.isQuickReply && (
                      <span className="block mt-1 text-[9px] text-amber-300 font-bold font-mono">⚡ Otomatik Yanıt</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Chat Input */}
          <div className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendCustomerMessage()}
              placeholder="Berbere mesaj yazın..."
              className="flex-1 px-3 py-2 bg-[#1E293B] border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
            <button
              onClick={() => handleSendCustomerMessage()}
              className="p-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold rounded-xl shadow-md"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL 5: ŞANLIURFA İLÇE VE SEMT BERBER HARİTASI & CANLI KONUM MODALI */}
      <UrfaBarberMapModal
        isOpen={showMapModal}
        onClose={() => setShowMapModal(false)}
        barbers={filteredBarbers.length > 0 ? filteredBarbers : allBarbers}
        selectedBarber={mapModalBarber}
        userLocation={userLocation}
        onSelectBarber={(barber) => {
          setMapModalBarber(barber);
        }}
        onBookBarber={(barber) => {
          setShowMapModal(false);
          openBookingModal(barber);
        }}
        onMessageBarber={(barber) => {
          setShowMapModal(false);
          openChatWithBarber(barber);
        }}
        onUseCurrentLocation={handleUseCurrentLocation}
        isLocating={isLocating}
      />
    </div>
  );
};
