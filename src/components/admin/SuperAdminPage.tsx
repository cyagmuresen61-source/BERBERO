import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { User, Business, AdminStats } from '../../types.ts';
import { 
  ShieldCheck, Users, Store, Calendar, DollarSign, 
  Activity, CheckCircle2, XCircle, AlertTriangle, Eye, RefreshCw 
} from 'lucide-react';

interface SuperAdminPageProps {
  onNavigate: (path: string) => void;
}

export const SuperAdminPage: React.FC<SuperAdminPageProps> = ({ onNavigate }) => {
  const { user, token } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setUsers(data.users || []);
        setBusinesses(data.businesses || []);
        setAuditLogs(data.auditLogs || []);
      }
    } catch (e) {
      console.error('Failed to fetch admin data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  const handleTogglePublish = async (businessId: string, currentStatus: boolean) => {
    try {
      const res = await fetch('/api/admin/toggle-business-publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          businessId,
          isPublished: !currentStatus,
        }),
      });
      if (res.ok) {
        setBusinesses(businesses.map(b => b.id === businessId ? { ...b, isPublished: !currentStatus } : b));
      }
    } catch (e) {
      console.error('Failed to toggle publish:', e);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-stone-100/70 py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Admin Header */}
        <div className="bg-stone-900 text-white rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-600 flex items-center justify-center text-white shadow-lg">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold">Süper Admin Yönetim Paneli</h1>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  Root Yetkisi
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-1">
                BerberPlatform merkezi kullanıcı, işletme denetimi ve güvenlik logları.
              </p>
            </div>
          </div>

          <button
            onClick={fetchAdminData}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors self-start md:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Verileri Yenile
          </button>
        </div>

        {/* Global Metrics */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <div className="text-[11px] font-semibold text-stone-600 uppercase">Toplam Kullanıcı</div>
              <div className="text-xl font-bold text-stone-900 mt-1">{stats.totalUsers}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <div className="text-[11px] font-semibold text-stone-600 uppercase">Kayıtlı İşletme</div>
              <div className="text-xl font-bold text-amber-700 mt-1">{stats.totalBusinesses}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <div className="text-[11px] font-semibold text-stone-600 uppercase">Toplam Randevu</div>
              <div className="text-xl font-bold text-stone-900 mt-1">{stats.totalAppointments}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <div className="text-[11px] font-semibold text-stone-600 uppercase">İşlem Hacmi</div>
              <div className="text-xl font-bold text-emerald-700 mt-1">{stats.totalRevenue} ₺</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <div className="text-[11px] font-semibold text-stone-600 uppercase">Aktif Müşteri</div>
              <div className="text-xl font-bold text-stone-900 mt-1">{stats.activeCustomers}</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <div className="text-[11px] font-semibold text-stone-600 uppercase">Onay Bekleyen</div>
              <div className="text-xl font-bold text-rose-700 mt-1">{stats.pendingApprovals}</div>
            </div>
          </div>
        )}

        {/* Businesses Audit Table */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
          <h2 className="text-lg font-bold text-stone-900 mb-4">Platformdaki İşletmeler & Onay Durumları</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 font-semibold border-b border-stone-200">
                <tr>
                  <th className="py-3 px-4">İşletme</th>
                  <th className="py-3 px-4">Şehir/İlçe</th>
                  <th className="py-3 px-4">Hizmet Sayısı</th>
                  <th className="py-3 px-4">Onboarding</th>
                  <th className="py-3 px-4">Yayın Durumu</th>
                  <th className="py-3 px-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {businesses.map((b) => (
                  <tr key={b.id} className="hover:bg-stone-50/50">
                    <td className="py-3.5 px-4 font-bold text-stone-900 flex items-center gap-2.5">
                      <img src={b.logo || 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=100&auto=format&fit=crop&q=80'} alt={b.name} className="w-8 h-8 rounded-lg object-cover border" />
                      <div>
                        <div>{b.name}</div>
                        <div className="text-[10px] font-normal text-stone-600">{b.email}</div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-stone-700">{b.city} / {b.district}</td>
                    <td className="py-3.5 px-4 font-semibold text-stone-800">{b.services.length} Hizmet</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.isOnboarded ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {b.isOnboarded ? 'Tamamlandı' : `Adım ${b.onboardingStep}/10`}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                      }`}>
                        {b.isPublished ? 'Canlıda' : 'Gizli / Taslak'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleTogglePublish(b.id, b.isPublished)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                          b.isPublished ? 'bg-amber-100 hover:bg-amber-200 text-amber-900' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {b.isPublished ? 'Yayından Kaldır' : 'Yayınla / Onayla'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real-time System Audit Logs */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-stone-700" />
            <h2 className="text-lg font-bold text-stone-900">Güvenlik & Rol Denetim Günlüğü (Audit Log)</h2>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto font-mono text-[11px]">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg flex items-start justify-between gap-4">
                <div className="flex items-start gap-2">
                  <span className="px-1.5 py-0.5 bg-stone-900 text-white rounded text-[10px] font-bold shrink-0">
                    {log.action}
                  </span>
                  <span className="text-stone-800">{log.details}</span>
                </div>
                <span className="text-stone-600 shrink-0 text-[10px]">{new Date(log.timestamp).toLocaleTimeString('tr-TR')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
