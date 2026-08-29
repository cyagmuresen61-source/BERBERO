import React, { useState } from 'react';
import { Search, MapPin, Sparkles, Filter, X, ChevronRight, Scissors, Star } from 'lucide-react';
import { motion } from 'motion/react';

export interface DistrictNeighborhoodMap {
  [district: string]: string[];
}

export const URFA_DISTRICTS_DATA: DistrictNeighborhoodMap = {
  'Haliliye': ['Tümü', 'Bahçelievler', 'Atatürk Bulvarı', 'Yenişehir', 'Paşabağı', 'Ahmet Yesevi', 'Devteşti', 'Karşıyaka', 'Veysel Karani', 'Sırrın'],
  'Karaköprü': ['Tümü', 'Atakent', 'Batıkent', 'Şenevler', 'Doğukent', 'Çankaya', 'Seyrantepe', 'Akpiyar', 'Maşuk'],
  'Eyyübiye': ['Tümü', 'Haşimiye Meydanı', 'Balıklıgöl Çarşısı', 'Haleplibahçe', 'Eyüpnebi', 'Akşemsettin', 'Muradiye', 'Selçuklu'],
  'Siverek': ['Tümü', 'Hürriyet Cad.', 'Camikebir', 'Kale Mah.', 'Hasan Çelebi', 'Esmerçayır'],
  'Viranşehir': ['Tümü', 'Kışla Mah.', 'Eski Urfa Cad.', 'Ceylanpınar Yolu', 'Yenişehir'],
  'Birecik': ['Tümü', 'Meydan Mah.', 'Sahil Cad. / Fırat', 'Kurtuluş'],
  'Suruç': ['Tümü', 'Cumhuriyet Mah.', 'Çarşı İçi', 'Yıldız Mah.'],
  'Ceylanpınar': ['Tümü', 'Cumhuriyet', 'Bahçelievler', 'Gazi'],
  'Akçakale': ['Tümü', 'Merkez', 'Süleymanşah'],
  'Harran': ['Tümü', 'Sümer', 'İbni Teymiye'],
  'Hilvan': ['Tümü', 'Bağlar', 'İnönü'],
  'Bozova': ['Tümü', 'Gölbaşı', 'Yavuz Selim'],
  'Halfeti': ['Tümü', 'Eski Halfeti', 'Karaotlak'],
};

export const ALL_DISTRICTS = [
  'Tümü',
  'Haliliye',
  'Karaköprü',
  'Eyyübiye',
  'Siverek',
  'Viranşehir',
  'Birecik',
  'Suruç',
  'Ceylanpınar',
  'Akçakale',
  'Harran',
  'Hilvan',
  'Bozova',
  'Halfeti',
];

export const POPULAR_ALL_NEIGHBORHOODS = [
  'Tümü',
  'Devteşti (Haliliye)',
  'Bahçelievler (Haliliye)',
  'Haşimiye (Eyyübiye)',
  'Atakent (Karaköprü)',
  'Şenevler (Karaköprü)',
  'Ahmet Yesevi (Haliliye)',
  'Balıklıgöl Çarşısı (Eyyübiye)',
  'Batıkent (Karaköprü)',
  'Hürriyet Cad. (Siverek)',
  'Sahil Boyu (Birecik)',
];

interface UrfaDistrictFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedDistrict: string;
  onDistrictSelect: (district: string) => void;
  selectedNeighborhood: string;
  onNeighborhoodSelect: (neighborhood: string) => void;
  selectedCategory: string;
  onCategorySelect: (category: string) => void;
  barberCountsByDistrict?: Record<string, number>;
  totalResultsCount: number;
  onOpenMap?: () => void;
  onUseCurrentLocation?: () => void;
  isLocating?: boolean;
  userLocationName?: string | null;
}

export const UrfaDistrictFilterBar: React.FC<UrfaDistrictFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedDistrict,
  onDistrictSelect,
  selectedNeighborhood,
  onNeighborhoodSelect,
  selectedCategory,
  onCategorySelect,
  barberCountsByDistrict = {},
  totalResultsCount,
  onOpenMap,
  onUseCurrentLocation,
  isLocating = false,
  userLocationName = null,
}) => {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Determine available neighborhoods
  const availableNeighborhoods =
    selectedDistrict !== 'Tümü' && URFA_DISTRICTS_DATA[selectedDistrict]
      ? URFA_DISTRICTS_DATA[selectedDistrict]
      : POPULAR_ALL_NEIGHBORHOODS;

  const categories = [
    { label: 'Tüm Hizmetler', value: 'Tümü' },
    { label: 'Erkek Kuaförü & Barber', value: 'Erkek Kuaförü' },
    { label: 'VIP Bakım & Spa', value: 'VIP' },
    { label: 'Geleneksel Ustura', value: 'Geleneksel' },
    { label: 'Fade & Modern Stil', value: 'Stil' },
  ];

  return (
    <div className="w-full bg-[#0F172A] border-y sm:border border-amber-500/20 sm:rounded-2xl shadow-xl shadow-slate-950/40 p-4 sm:p-6 text-slate-100 relative overflow-hidden backdrop-blur-md">
      {/* Background Subtle Warm Stone Accent */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
      <div className="absolute bottom-0 left-0 w-60 h-60 bg-amber-600/5 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20"></div>

      <div className="relative z-10 space-y-4">
        {/* Top Search Input & Action */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-amber-400/90">
              <Search className="w-4 h-4" />
            </div>
            <input
              id="urfa-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Şanlıurfa'da berber adı, usta, semt (Devteşti, Eyyübiye, Atakent, Bahçelievler...) veya hizmet ara..."
              className="w-full pl-10 pr-10 py-3 bg-[#1E293B] border border-slate-700/80 hover:border-amber-500/40 focus:border-amber-500 rounded-xl text-xs sm:text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all shadow-inner"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* GPS Live Location Button */}
            {onUseCurrentLocation && (
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                id="gps-location-btn"
                onClick={onUseCurrentLocation}
                disabled={isLocating}
                className={`px-3.5 py-3 rounded-xl border text-xs font-black flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                  userLocationName
                    ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 shadow-md shadow-emerald-950/40'
                    : 'bg-gradient-to-r from-amber-500/20 to-amber-600/20 border-amber-500/50 text-amber-300 hover:bg-amber-500/30'
                }`}
                title="Cihazınızın GPS konumunu kullanarak en yakın berberleri bulun"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>{isLocating ? 'Konum Alınıyor...' : userLocationName ? `📍 ${userLocationName}` : '📍 Yakınımdakileri Bul'}</span>
              </motion.button>
            )}

            {/* Map Modal Trigger Button */}
            {onOpenMap && (
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                id="open-map-view-btn"
                onClick={onOpenMap}
                className="px-3.5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-amber-500/40 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-all shrink-0 cursor-pointer shadow-md"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                <span>Haritada Gör</span>
              </motion.button>
            )}

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`px-3.5 py-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                showAdvancedFilters || selectedCategory !== 'Tümü' || selectedNeighborhood !== 'Tümü'
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-md shadow-amber-500/10'
                  : 'bg-[#1E293B] border-slate-700 hover:border-slate-600 text-slate-300'
              }`}
            >
              <Filter className="w-3.5 h-3.5 text-amber-400" />
              <span>Filtre</span>
              {(selectedCategory !== 'Tümü' || selectedNeighborhood !== 'Tümü') && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              )}
            </motion.button>

            {(searchQuery || selectedDistrict !== 'Tümü' || selectedNeighborhood !== 'Tümü' || selectedCategory !== 'Tümü' || userLocationName) && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onDistrictSelect('Tümü');
                  onNeighborhoodSelect('Tümü');
                  onCategorySelect('Tümü');
                }}
                className="px-3 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
                title="Filtreleri Sıfırla"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Temizle</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* District Selection Bar (Şanlıurfa İlçeleri) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] font-bold tracking-wider text-amber-400/90 uppercase flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              Şanlıurfa İlçe Seçimi
            </label>
            <span className="text-[11px] text-slate-400 font-medium">
              <strong className="text-amber-400 font-bold">{totalResultsCount}</strong> berber listeleniyor
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none no-scrollbar">
            {ALL_DISTRICTS.map((district) => {
              const count = barberCountsByDistrict[district];
              const isSelected = selectedDistrict === district;
              return (
                <motion.button
                  whileHover={{ scale: 1.06, y: -1 }}
                  whileTap={{ scale: 0.94 }}
                  key={district}
                  id={`filter-district-${district.toLowerCase()}`}
                  type="button"
                  onClick={() => {
                    onDistrictSelect(district);
                    onNeighborhoodSelect('Tümü');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 border cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 border-amber-400 text-slate-950 font-bold shadow-md shadow-amber-950/40 ring-1 ring-amber-400/50'
                      : 'bg-[#1E293B]/80 hover:bg-[#1E293B] border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-600'
                  }`}
                >
                  <span>{district}</span>
                  {count !== undefined && count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isSelected ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-amber-300'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Neighborhood & Quarter Selection (Semt / Mahalle Filtrelemesi) */}
        <div className="pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <span>📍</span>
              {selectedDistrict !== 'Tümü' ? `${selectedDistrict} Semtleri / Mahalleleri:` : 'Popüler Urfa Bölgeleri & Semtler:'}
            </span>
            {selectedNeighborhood !== 'Tümü' && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => onNeighborhoodSelect('Tümü')}
                className="text-[10px] text-amber-400 hover:underline font-semibold cursor-pointer"
              >
                Tüm Semtlere Dön
              </motion.button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
            {availableNeighborhoods.map((n) => {
              // Extract clean match string if format is "Bahçelievler (Haliliye)"
              const cleanNeighborhood = n.split(' (')[0];
              const isSelected =
                selectedNeighborhood === n ||
                (selectedNeighborhood !== 'Tümü' && n.toLowerCase().includes(selectedNeighborhood.toLowerCase()));

              return (
                <motion.button
                  whileHover={{ scale: 1.05, y: -1 }}
                  whileTap={{ scale: 0.95 }}
                  key={n}
                  type="button"
                  onClick={() => onNeighborhoodSelect(n === 'Tümü' ? 'Tümü' : cleanNeighborhood)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all shrink-0 border cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300 font-bold shadow-sm shadow-amber-400/20'
                      : 'bg-slate-800/50 hover:bg-slate-800 border-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {n}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Advanced Filters Drawer / Panel */}
        {showAdvancedFilters && (
          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-1 duration-150">
            <div>
              <label className="block text-[11px] font-bold text-amber-400/90 uppercase mb-1.5">
                Hizmet & Salon Kategorisi
              </label>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => onCategorySelect(cat.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                      selectedCategory === cat.value
                        ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                        : 'bg-[#1E293B] hover:bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 self-end">
              <div className="text-xs text-slate-400">
                Seçili: <span className="text-amber-400 font-bold">{selectedDistrict}</span>
                {selectedNeighborhood !== 'Tümü' && (
                  <span> &gt; <span className="text-amber-300 font-medium">{selectedNeighborhood}</span></span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowAdvancedFilters(false)}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg border border-slate-700"
              >
                Filtreleri Kapat
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
