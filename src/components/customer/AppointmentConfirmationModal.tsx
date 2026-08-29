import React, { useState } from 'react';
import { Appointment, Business } from '../../types.ts';
import { 
  CheckCircle2, Calendar, Clock, MapPin, Scissors, User, 
  ExternalLink, Download, MessageSquare, Share2, Sparkles, X, ChevronRight, Check
} from 'lucide-react';

interface AppointmentConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: Appointment | null;
  business: Business | null;
  onViewAppointments: () => void;
}

export const AppointmentConfirmationModal: React.FC<AppointmentConfirmationModalProps> = ({
  isOpen,
  onClose,
  appointment,
  business,
  onViewAppointments,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen || !appointment) return null;

  // Helper: Format Date for Turkish Display
  const formatTurkishDate = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  // Helper: Build Google Calendar URL
  const getGoogleCalendarUrl = () => {
    try {
      const title = `${appointment.serviceName} Randevusu - ${appointment.businessName}`;
      const location = business ? `${business.address}, ${business.district} / ${business.city}` : 'Şanlıurfa';
      const details = `Berber: ${appointment.businessName}\nUsta: ${appointment.employeeName}\nHizmet: ${appointment.serviceName} (${appointment.serviceDuration} dk)\nTutar: ${appointment.servicePrice} ₺\nRandevu Kodu: URF-${appointment.id.slice(-6).toUpperCase()}\nNotlar: ${appointment.notes || 'Yok'}`;

      // Date parsing
      const [year, month, day] = appointment.date.split('-').map(Number);
      const [hour, minute] = appointment.timeSlot.split(':').map(Number);

      const startDate = new Date(year, month - 1, day, hour, minute);
      const endDate = new Date(startDate.getTime() + (appointment.serviceDuration || 30) * 60000);

      const formatGCalDate = (d: Date) => {
        return d.toISOString().replace(/-|:|\.\d\d\d/g, '');
      };

      const startParam = formatGCalDate(startDate);
      const endParam = formatGCalDate(endDate);

      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${startParam}/${endParam}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(location)}`;
    } catch (e) {
      console.error('Error constructing Google Calendar URL', e);
      return '#';
    }
  };

  // Helper: Download .ics Calendar File (Apple & Outlook)
  const handleDownloadICS = () => {
    try {
      const [year, month, day] = appointment.date.split('-').map(Number);
      const [hour, minute] = appointment.timeSlot.split(':').map(Number);

      const startDate = new Date(year, month - 1, day, hour, minute);
      const endDate = new Date(startDate.getTime() + (appointment.serviceDuration || 30) * 60000);

      const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
      const formatIcsDate = (d: Date) => {
        return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
      };

      const location = business ? `${business.address}, ${business.district} / ${business.city}` : 'Şanlıurfa';
      const summary = `${appointment.serviceName} - ${appointment.businessName}`;
      const description = `Berber: ${appointment.businessName}\\nUsta: ${appointment.employeeName}\\nHizmet: ${appointment.serviceName}\\nTutar: ${appointment.servicePrice} TL\\nRandevu Kodu: URF-${appointment.id.slice(-6).toUpperCase()}`;

      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Berbero Urfa//Randevu Takvimi//TR',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:appt-${appointment.id}@urfaberber.com`,
        `DTSTAMP:${formatIcsDate(new Date())}`,
        `DTSTART:${formatIcsDate(startDate)}`,
        `DTEND:${formatIcsDate(endDate)}`,
        `SUMMARY:${summary}`,
        `DESCRIPTION:${description}`,
        `LOCATION:${location}`,
        'STATUS:CONFIRMED',
        'BEGIN:VALARM',
        'TRIGGER:-PT60M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Hatırlatıcı: Berber Randevunuz 1 saat sonra',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.setAttribute('download', `berber-randevu-${appointment.date}.ics`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error('Failed to generate ICS file:', e);
    }
  };

  // Helper: WhatsApp Message
  const getWhatsAppUrl = () => {
    const rawPhone = business?.phone || '04143136363';
    let cleanPhone = rawPhone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) cleanPhone = '90' + cleanPhone.slice(1);
    else if (!cleanPhone.startsWith('90')) cleanPhone = '90' + cleanPhone;

    const message = `Merhaba ${appointment.businessName}, ${appointment.date} günü saat ${appointment.timeSlot} için ${appointment.serviceName} randevumu Berbero üzerinden onayladım. (Müşteri: ${appointment.customerName}, Kod: URF-${appointment.id.slice(-6).toUpperCase()})`;
    return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
  };

  const bookingCode = `URF-${appointment.id.slice(-6).toUpperCase()}`;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-[#0F172A] border border-amber-500/30 rounded-3xl max-w-lg w-full text-slate-100 shadow-2xl shadow-slate-950/90 relative overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Subtle Decorative Luxury Lighting */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-600/10 rounded-full blur-3xl pointer-events-none -ml-16 -mb-16"></div>

        {/* Modal Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-xl transition-colors z-20"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header Card */}
        <div className="p-6 pb-4 text-center relative z-10 border-b border-slate-800/80">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-400 text-slate-950 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/20 ring-4 ring-amber-500/20 animate-in zoom-in-50 duration-300">
            <Check className="w-9 h-9 stroke-[3]" />
          </div>

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3 h-3" />
            Randevu Başarıyla Oluşturuldu
          </span>

          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Şanlıurfa Berberiniz Sizi Bekliyor
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Randevunuz doğrudan salona iletildi ve takvime işlendi.
          </p>

          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 bg-slate-800/80 rounded-xl border border-slate-700/80 text-xs font-mono text-amber-300">
            <span>Randevu Kodu:</span>
            <strong className="tracking-wider text-amber-400 font-bold">{bookingCode}</strong>
          </div>
        </div>

        {/* Body Details (Scrollable) */}
        <div className="p-6 overflow-y-auto space-y-4 relative z-10 text-xs">
          
          {/* Summary Ticket Card */}
          <div className="bg-[#1E293B] border border-amber-500/20 rounded-2xl p-4 space-y-3 relative overflow-hidden shadow-inner">
            <div className="flex items-start justify-between gap-3 border-b border-slate-700/80 pb-3">
              <div className="flex items-center gap-3">
                <img
                  src={business?.logo || 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=150&auto=format&fit=crop&q=80'}
                  alt={appointment.businessName}
                  className="w-12 h-12 rounded-xl object-cover border border-amber-500/30 shadow-sm"
                />
                <div>
                  <h4 className="font-extrabold text-sm text-white">{appointment.businessName}</h4>
                  <p className="text-[11px] text-amber-400 font-semibold flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" />
                    {business?.district || 'Haliliye'}, Şanlıurfa
                  </p>
                </div>
              </div>

              <div className="text-right">
                <div className="text-base font-extrabold text-amber-400">{appointment.servicePrice} ₺</div>
                <div className="text-[10px] text-slate-400">{appointment.serviceDuration} Dakika</div>
              </div>
            </div>

            {/* Key Information Grid */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3 text-amber-400" />
                  Tarih
                </span>
                <div className="font-bold text-white text-xs">{formatTurkishDate(appointment.date)}</div>
              </div>

              <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                  <Clock className="w-3 h-3 text-amber-400" />
                  Saat
                </span>
                <div className="font-bold text-amber-400 font-mono text-sm">{appointment.timeSlot}</div>
              </div>

              <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                  <Scissors className="w-3 h-3 text-amber-400" />
                  Seçilen Hizmet
                </span>
                <div className="font-bold text-white truncate">{appointment.serviceName}</div>
              </div>

              <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                  <User className="w-3 h-3 text-amber-400" />
                  Berber / Usta
                </span>
                <div className="font-bold text-white truncate">{appointment.employeeName}</div>
              </div>
            </div>

            {business?.address && (
              <div className="text-[11px] text-slate-300 bg-slate-900/40 p-2 rounded-lg border border-slate-800 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{business.address}</span>
              </div>
            )}
          </div>

          {/* Calendar Export & Integrations Box */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-amber-400 block">
              📅 Takviminize Ekleyin & Paylaşın
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {/* Google Calendar */}
              <a
                href={getGoogleCalendarUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/50 rounded-xl flex items-center justify-between text-slate-200 hover:text-white transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                    G
                  </div>
                  <div>
                    <div className="font-bold text-xs">Google Takvim</div>
                    <div className="text-[10px] text-slate-400">Tek tıkla ekle</div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition-colors" />
              </a>

              {/* Apple / Outlook (.ics) */}
              <button
                type="button"
                onClick={handleDownloadICS}
                className="p-3 bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/50 rounded-xl flex items-center justify-between text-slate-200 hover:text-white transition-all group text-left"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    <Download className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-bold text-xs">Apple / Outlook</div>
                    <div className="text-[10px] text-slate-400">.ics dosyası indir</div>
                  </div>
                </div>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition-colors" />
              </button>
            </div>

            {/* WhatsApp Notify */}
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full p-2.5 bg-emerald-950/40 hover:bg-emerald-950/70 border border-emerald-500/30 hover:border-emerald-500/60 rounded-xl flex items-center justify-between text-emerald-300 transition-all text-xs font-semibold"
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>Berber ile WhatsApp'ta Teyit Et</span>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-400" />
            </a>
          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between gap-3 relative z-10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors"
          >
            Kapat / Keşfe Dön
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onViewAppointments();
            }}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold rounded-xl shadow-lg shadow-amber-950/40 flex items-center gap-1.5 transition-all"
          >
            <span>Randevularıma Git</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
