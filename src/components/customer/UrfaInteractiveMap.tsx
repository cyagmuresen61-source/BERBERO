import React, { useState, useMemo } from 'react';
import { Business } from '../../types.ts';
import { 
  MapPin, Navigation, Star, Phone, Calendar, MessageSquare, 
  ExternalLink, Compass, ShieldCheck, Layers, ZoomIn, ZoomOut, 
  Crosshair, Scissors, Award, Info, ChevronRight, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UrfaInteractiveMapProps {
  barbers: Business[];
  userLocation: { lat: number; lng: number; name?: string } | null;
  selectedBarberId?: string | null;
  onSelectBarber: (barber: Business) => void;
  onBookBarber: (barber: Business) => void;
  onMessageBarber: (barber: Business) => void;
  onRecenterGPS: () => void;
  isLocating?: boolean;
  className?: string;
  isLight?: boolean;
}

export const UrfaInteractiveMap: React.FC<UrfaInteractiveMapProps> = ({
  barbers,
  userLocation,
  selectedBarberId,
  onSelectBarber,
  onBookBarber,
  onMessageBarber,
  onRecenterGPS,
  isLocating = false,
  className = '',
  isLight = false,
}) => {
  const [activeBarber, setActiveBarber] = useState<Business | null>(
    barbers.find(b => b.id === selectedBarberId) || (barbers.length > 0 ? barbers[0] : null)
  );
  const [zoomLevel, setZoomLevel] = useState<number>(14);
  const [mapTheme, setMapTheme] = useState<'standard' | 'satellite' | 'transit'>('standard');
  const [maxDistanceRadiusKm, setMaxDistanceRadiusKm] = useState<number | null>(null); // null = all
  const [hoveredBarberId, setHoveredBarberId] = useState<string | null>(null);

  // Haversine Distance helper (km)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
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

  // Center point
  const centerLat = activeBarber?.coordinates.lat || userLocation?.lat || 37.1865;
  const centerLng = activeBarber?.coordinates.lng || userLocation?.lng || 38.8160;

  // Filter barbers by radius if selected
  const visibleBarbers = useMemo(() => {
    if (!maxDistanceRadiusKm || !userLocation) return barbers;
    return barbers.filter(b => {
      const dist = calculateDistance(userLocation.lat, userLocation.lng, b.coordinates.lat, b.coordinates.lng);
      return dist <= maxDistanceRadiusKm;
    });
  }, [barbers, maxDistanceRadiusKm, userLocation]);

  // Google Maps directions URL builder
  const getDirectionsUrl = (b: Business) => {
    if (userLocation) {
      return `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${b.coordinates.lat},${b.coordinates.lng}&travelmode=driving`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.name + ' ' + b.address)}`;
  };

  // Calculate bbox for OpenStreetMap embed
  const delta = zoomLevel === 16 ? 0.008 : zoomLevel === 14 ? 0.02 : 0.05;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${centerLng - delta}%2C${centerLat - delta * 0.75}%2C${centerLng + delta}%2C${centerLat + delta * 0.75}&layer=mapnik&marker=${centerLat}%2C${centerLng}`;

  return (
    <div className={`relative rounded-3xl overflow-hidden border shadow-2xl transition-all ${
      isLight 
        ? 'bg-white border-slate-200 shadow-slate-200/80' 
        : 'bg-[#0B1120] border-amber-500/30 shadow-slate-950/90'
    } ${className}`}>
      
      {/* Top Map Header & Live Status Bar */}
      <div className={`px-4 sm:px-6 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0F172A] border-slate-800'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-500 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/20">
            <Compass className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Şanlıurfa Canlı Berber Haritası
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-extrabold border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                {visibleBarbers.length} Salon Aktif
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate max-w-xs sm:max-w-md">
              {userLocation?.name ? (
                <span>📍 Konum: <strong className="text-amber-400">{userLocation.name}</strong> etrafındaki berberler</span>
              ) : (
                'Şanlıurfa ilçe ve mahallelerindeki tüm ustalar haritada listelenmektedir.'
              )}
            </p>
          </div>
        </div>

        {/* Distance Filter Radius Chips */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden sm:inline-block">Mesafe:</span>
          {[
            { label: 'Tümü', value: null },
            { label: '≤ 2 km', value: 2 },
            { label: '≤ 5 km', value: 5 },
            { label: '≤ 10 km', value: 10 },
          ].map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => setMaxDistanceRadiusKm(r.value)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                maxDistanceRadiusKm === r.value
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm font-black'
                  : isLight
                  ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Map Canvas Container */}
      <div className="relative w-full h-[400px] sm:h-[480px] lg:h-[540px] bg-slate-950 overflow-hidden">
        {/* Map Frame */}
        <iframe
          title="Şanlıurfa İnteraktif Berber Haritası"
          width="100%"
          height="100%"
          frameBorder="0"
          scrolling="no"
          marginHeight={0}
          marginWidth={0}
          src={embedUrl}
          className="w-full h-full filter saturate-125 contrast-105"
        />

        {/* User GPS Location Live Floating Radar Marker Overlay */}
        {userLocation && (
          <div className="absolute top-4 left-4 z-20 pointer-events-none">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-slate-950/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-amber-500/40 shadow-xl flex items-center gap-2.5 text-white"
            >
              <div className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </div>
              <div className="text-left">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Canlı Konum Merkeziniz</div>
                <div className="text-xs font-black truncate max-w-[200px]">{userLocation.name || 'Şanlıurfa'}</div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Floating Quick Controls: Zoom, Recenter GPS, Map Layers */}
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={onRecenterGPS}
            disabled={isLocating}
            className="w-10 h-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-amber-500/40 text-amber-400 hover:text-amber-300 flex items-center justify-center shadow-xl backdrop-blur-md cursor-pointer"
            title="GPS Konumuma Odaklan"
          >
            <Crosshair className={`w-5 h-5 ${isLocating ? 'animate-spin' : ''}`} />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={() => setZoomLevel(prev => Math.min(prev + 2, 16))}
            className="w-10 h-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white flex items-center justify-center shadow-xl backdrop-blur-md cursor-pointer"
            title="Yakınlaştır"
          >
            <ZoomIn className="w-5 h-5" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={() => setZoomLevel(prev => Math.max(prev - 2, 12))}
            className="w-10 h-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white flex items-center justify-center shadow-xl backdrop-blur-md cursor-pointer"
            title="Uzaklaştır"
          >
            <ZoomOut className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Floating Barber Quick Selection Drawer (Left / Bottom on Mobile) */}
        <div className="absolute top-16 sm:top-20 left-4 bottom-4 z-20 w-72 sm:w-80 max-h-[380px] bg-slate-950/90 backdrop-blur-xl border border-slate-800/80 rounded-2xl shadow-2xl p-2.5 overflow-hidden flex flex-col hidden sm:flex">
          <div className="px-2 py-1.5 flex items-center justify-between text-[11px] font-bold text-slate-400 border-b border-slate-800/80">
            <span>Çevredeki Berberler ({visibleBarbers.length})</span>
            <span className="text-[10px] text-amber-400">Tıkla & Seç</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 mt-2 pr-1 scrollbar-thin">
            {visibleBarbers.map((b) => {
              const isSelected = activeBarber?.id === b.id;
              const distanceKm = userLocation
                ? calculateDistance(userLocation.lat, userLocation.lng, b.coordinates.lat, b.coordinates.lng)
                : null;

              return (
                <motion.div
                  key={b.id}
                  whileHover={{ x: 3 }}
                  onClick={() => {
                    setActiveBarber(b);
                    onSelectBarber(b);
                  }}
                  className={`p-2.5 rounded-xl cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-amber-500/20 border border-amber-500/60 shadow-md text-white ring-1 ring-amber-400/40'
                      : 'bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={b.logo}
                      alt={b.name}
                      className="w-8 h-8 rounded-lg object-cover border border-amber-500/30 shrink-0 bg-slate-800"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold truncate text-white">{b.name}</h4>
                        <div className="flex items-center gap-0.5 text-[10px] font-bold text-amber-400 shrink-0">
                          <Star className="w-2.5 h-2.5 fill-amber-400" />
                          <span>{b.rating}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                        <span className="truncate">{b.district}</span>
                        {distanceKm !== null && (
                          <span className="text-emerald-400 font-extrabold shrink-0">
                            {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Floating Active Barber Interactive Detail Card Overlay (Bottom Center/Right) */}
        {activeBarber && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            key={activeBarber.id}
            className="absolute bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-30 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] border border-amber-500/40 backdrop-blur-2xl rounded-2xl shadow-2xl p-4 text-white"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={activeBarber.coverImage}
                  alt={activeBarber.name}
                  className="w-14 h-14 rounded-xl object-cover border border-amber-500/30 shrink-0 shadow-md"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="text-sm font-black truncate text-white">
                      {activeBarber.name}
                    </h4>
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                      {activeBarber.district}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 truncate mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>{activeBarber.address}</span>
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-[11px]">
                    <span className="flex items-center gap-1 text-amber-400 font-bold">
                      <Star className="w-3 h-3 fill-amber-400" />
                      {activeBarber.rating} ({activeBarber.reviewCount})
                    </span>
                    <span className="text-slate-500">•</span>
                    {userLocation && (
                      <span className="text-emerald-400 font-extrabold flex items-center gap-1">
                        <Navigation className="w-2.5 h-2.5" />
                        {(() => {
                          const d = calculateDistance(userLocation.lat, userLocation.lng, activeBarber.coordinates.lat, activeBarber.coordinates.lng);
                          return d < 1 ? `${Math.round(d * 1000)} metre` : `${d.toFixed(1)} km`;
                        })()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-700/80">
              <a
                href={getDirectionsUrl(activeBarber)}
                target="_blank"
                rel="noreferrer"
                className="py-2 px-2 rounded-xl bg-blue-600/30 hover:bg-blue-600/40 text-blue-300 border border-blue-500/40 text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                title="Google Haritalar ile Yol Tarifi"
              >
                <Navigation className="w-3 h-3" />
                <span>Yol Tarifi</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
              </a>

              <button
                type="button"
                onClick={() => onMessageBarber(activeBarber)}
                className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
              >
                <MessageSquare className="w-3 h-3 text-amber-400" />
                <span>Mesaj</span>
              </button>

              <motion.button
                whileHover={{ scale: 1.04, y: -1 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => onBookBarber(activeBarber)}
                className="py-2 px-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1 shadow-md shadow-amber-950/40 hover:brightness-110 transition-all cursor-pointer"
              >
                <Calendar className="w-3 h-3 text-slate-950" />
                <span>Randevu</span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Footer Info Notice */}
      <div className={`px-4 sm:px-6 py-2.5 border-t text-[11px] flex flex-wrap items-center justify-between gap-2 ${
        isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-[#0F172A] border-slate-800 text-slate-400'
      }`}>
        <div className="flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>Harita üzerindeki tüm berberler Şanlıurfa ilçe koordinatlarına göre gerçek zamanlı konumlandırılmıştır.</span>
        </div>
        <div className="flex items-center gap-2 font-bold text-amber-500">
          <span>⚡ Google Maps & OSM Entegrasyonu</span>
        </div>
      </div>
    </div>
  );
};
