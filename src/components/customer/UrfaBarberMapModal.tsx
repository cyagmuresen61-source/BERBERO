import React, { useState } from 'react';
import { Business } from '../../types.ts';
import { MapPin, X, Navigation, Phone, Star, Calendar, ExternalLink, Scissors, Compass, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UrfaBarberMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  barbers: Business[];
  userLocation: { lat: number; lng: number; name?: string } | null;
  selectedBarber?: Business | null;
  onSelectBarberForBooking: (barber: Business) => void;
  onSelectBarberForChat: (barber: Business) => void;
}

export const UrfaBarberMapModal: React.FC<UrfaBarberMapModalProps> = ({
  isOpen,
  onClose,
  barbers,
  userLocation,
  selectedBarber: initialSelectedBarber,
  onSelectBarberForBooking,
  onSelectBarberForChat,
}) => {
  const [activeBarber, setActiveBarber] = useState<Business | null>(
    initialSelectedBarber || (barbers.length > 0 ? barbers[0] : null)
  );
  const [mapType, setMapType] = useState<'standard' | 'satellite'>('standard');

  if (!isOpen) return null;

  // Calculate distance between two coordinates in km
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  const getDirectionsUrl = (b: Business) => {
    if (userLocation) {
      return `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${b.coordinates.lat},${b.coordinates.lng}&travelmode=driving`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.name + ' ' + b.address)}`;
  };

  const currentLat = activeBarber?.coordinates.lat || 37.1685;
  const currentLng = activeBarber?.coordinates.lng || 38.7995;

  // OpenStreetMap embed URL with marker
  const mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${currentLng - 0.02}%2C${currentLat - 0.015}%2C${currentLng + 0.02}%2C${currentLat + 0.015}&layer=mapnik&marker=${currentLat}%2C${currentLng}`;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-6xl h-[88vh] bg-[#0F172A] border border-amber-500/30 rounded-3xl shadow-2xl overflow-hidden flex flex-col z-10 text-white"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-800 bg-[#1E293B]/80 backdrop-blur-md flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-black shadow-md">
                <MapPin className="w-5 h-5 text-amber-400 animate-bounce" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <span>Şanlıurfa Berber & Salon Haritası</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30">
                    {barbers.length} Gerçek Salon
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  {userLocation?.name ? (
                    <span className="text-amber-300 font-semibold">
                      📍 Mevcut Konumunuz: {userLocation.name}
                    </span>
                  ) : (
                    'Harita üzerinden salon konumlarını inceleyin ve tek tıkla yol tarifi alın.'
                  )}
                </p>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer border border-slate-700"
            >
              <X className="w-5 h-5" />
            </motion.button>
          </div>

          {/* Main Map Body: Left Sidebar + Right Interactive View */}
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            {/* Left Column: Barber List with live distance */}
            <div className="w-full lg:w-96 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#0B1120] flex flex-col h-48 lg:h-auto overflow-hidden shrink-0">
              <div className="p-3 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between text-xs font-bold text-slate-400">
                <span>Salonlar ({barbers.length})</span>
                <span className="text-[11px] text-amber-400">Tıklayıp Haritada İnceleyin</span>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 p-2 space-y-1">
                {barbers.map((b) => {
                  const isSelected = activeBarber?.id === b.id;
                  const distanceKm = userLocation
                    ? calculateDistance(
                        userLocation.lat,
                        userLocation.lng,
                        b.coordinates.lat,
                        b.coordinates.lng
                      )
                    : null;

                  return (
                    <motion.div
                      key={b.id}
                      whileHover={{ x: 3 }}
                      onClick={() => setActiveBarber(b)}
                      className={`p-3 rounded-2xl cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-amber-500/20 border border-amber-500/50 shadow-lg shadow-amber-950/40 text-white ring-1 ring-amber-400/40'
                          : 'bg-slate-900/40 hover:bg-slate-800/80 border border-slate-800/80 text-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={b.logo}
                          alt={b.name}
                          className="w-10 h-10 rounded-xl object-cover border border-amber-500/30 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <h4 className="text-xs font-bold truncate text-white">
                              {b.name}
                            </h4>
                            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 shrink-0">
                              <Star className="w-3 h-3 fill-amber-400" />
                              <span>{b.rating}</span>
                            </div>
                          </div>

                          <div className="text-[11px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>{b.district} • {b.address.split(',')[0]}</span>
                          </div>

                          {distanceKm !== null && (
                            <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-[10px] font-extrabold text-amber-400 border border-amber-500/20">
                              <Navigation className="w-2.5 h-2.5" />
                              <span>
                                {distanceKm < 1
                                  ? `${Math.round(distanceKm * 1000)} metre yakınınızda`
                                  : `${distanceKm.toFixed(1)} km mesafede`}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Interactive Embedded Map + Active Barber Info Card */}
            <div className="flex-1 flex flex-col relative bg-slate-950 overflow-hidden">
              {/* Map Iframe */}
              <div className="flex-1 relative w-full h-full min-h-[300px]">
                <iframe
                  title="Urfa Berber Haritası"
                  width="100%"
                  height="100%"
                  frameBorder="0"
                  scrolling="no"
                  marginHeight={0}
                  marginWidth={0}
                  src={mapEmbedUrl}
                  className="w-full h-full filter saturate-125 contrast-105"
                />

                {/* Floating GPS Crosshair Badge */}
                <div className="absolute top-4 left-4 z-20 bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-amber-500/30 text-xs font-bold text-slate-200 shadow-xl flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>Şanlıurfa Canlı Konum Navigasyonu</span>
                </div>
              </div>

              {/* Floating Active Barber Detail Card at bottom of map */}
              {activeBarber && (
                <motion.div
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  key={activeBarber.id}
                  className="p-4 sm:p-5 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] border-t border-amber-500/30 backdrop-blur-xl z-20 shrink-0 shadow-2xl"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <img
                        src={activeBarber.coverImage}
                        alt={activeBarber.name}
                        className="w-16 h-16 rounded-2xl object-cover border border-amber-500/40 shrink-0 hidden sm:block"
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm sm:text-base font-black text-white">
                            {activeBarber.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/40">
                            {activeBarber.district}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>{activeBarber.address}</span>
                        </p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                          <span className="flex items-center gap-1 text-amber-400 font-bold">
                            <Star className="w-3 h-3 fill-amber-400" />
                            {activeBarber.rating} ({activeBarber.reviewCount} Yorum)
                          </span>
                          <span>•</span>
                          <span className="text-slate-300 font-semibold">{activeBarber.category}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
                      <a
                        id="map-directions-btn"
                        href={getDirectionsUrl(activeBarber)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-900/30 transition-all cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Yol Tarifi Al (Google)</span>
                        <ExternalLink className="w-3 h-3 opacity-70" />
                      </a>

                      <motion.button
                        whileHover={{ scale: 1.04, y: -1 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          onClose();
                          onSelectBarberForBooking(activeBarber);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-amber-950/40 hover:brightness-110 transition-all cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-slate-950" />
                        <span>Randevu Al</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
