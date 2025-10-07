/*'use client';

import { SiswaLayout } from '@/components/SiswaLayout';

export default function SiswaLogbookPage() {
  return (
    <SiswaLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jurnal Harian</h1>
          <p className="text-gray-600">Catat kegiatan harian magang Anda</p>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500">Halaman dalam pengembangan</p>
          <p className="text-sm text-gray-400">Fitur ini akan segera tersedia</p>
        </div>
      </div>
    </SiswaLayout>
  );
}*/

'use client';

import { useEffect, useState } from 'react';
import { SiswaLayout } from '@/components/SiswaLayout';
import TambahJurnalForm from '@/components/TambahJurnal';
import DetailJurnalSiswa from '@/components/DetailJurnalSiswa';
import {
  Plus,
  FileText,
  CheckCircle,
  Clock,
  Eye,
  MessageSquare,
  Trash2,
  Filter,
  AlertCircle,
  X,
  ChevronDown, 
  SquarePen
} from 'lucide-react';

export default function SiswaLogbookPage() {
  const [showFilter, setShowFilter] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    bulan: '',
    tahun: ''
  });

  const [showForm, setShowForm] = useState(false);
  const [selectedJurnal, setSelectedJurnal] = useState<any | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedDetailId, setSelectedDetailId] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    tanggal: '',
    kegiatan: '',
    file: null as File | null
  });
  const [itemsPerPage, setItemsPerPage] = useState('10');

  // Data nyata
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch dari API (pakai header Authorization)
  // ==== app/siswa/logbook/page.tsx ====
const fetchEntries = async (page = 1) => {
  try {
    setLoading(true);
    const limit = parseInt(itemsPerPage);
    const offset = (page - 1) * limit;
    const params = new URLSearchParams({
      status: filters.status || 'all',
      bulan: filters.bulan || '0',
      tahun: filters.tahun || '0',
      limit: limit.toString(),
      offset: offset.toString()
    });

    const token = localStorage.getItem('auth-token');
    const res = await fetch(`/api/siswa/logbook?${params.toString()}`, {
      headers: token
        ? {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        : { 'Content-Type': 'application/json' }
    });

    // ✅ Cek status HTTP lebih dulu
    if (!res.ok) {
      const text = await res.text();
      console.error(`Fetch logbook gagal: ${res.status} – ${text}`);
      setEntries([]);
      return;
    }

    const data = await res.json();
    if (data.success) {
      setEntries(data.data || []);
    } else {
      console.error('Fetch logbook gagal:', data);
      setEntries([]);
    }
  } catch (err) {
    console.error('Gagal ambil data logbook:', err);
    setEntries([]);
  } finally {
    setLoading(false);
  }
};

  /*const fetchEntries = async (page = 1) => {
    try {
      setLoading(true);
      const limit = parseInt(itemsPerPage);
      const offset = (page - 1) * limit;
      const params = new URLSearchParams({
        status: filters.status || 'all',
        bulan: filters.bulan || '0',
        tahun: filters.tahun || '0',
        limit: limit.toString(),
        offset: offset.toString()
      });

      const token = localStorage.getItem('auth-token');
      const res = await fetch(`/api/siswa/logbook?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      });

      const data = await res.json();
      if (data.success) {
        setEntries(data.data || []);
      } else {
        console.error('Fetch logbook gagal:', data);
        setEntries([]);
      }
    } catch (err) {
      console.error('Gagal ambil data logbook:', err);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };*/

  useEffect(() => {
    // fetch initial and whenever filters / itemsPerPage / page berubah
    fetchEntries(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, itemsPerPage, currentPage]);

  // dipanggil setelah berhasil POST dari modal
  const handleSuccess = () => {
    setShowForm(false);
    setSelectedJurnal(null);
    // reset page ke 1 supaya jurnal baru terlihat
    setCurrentPage(1);
    fetchEntries(1);
  };

  // Handle view detail
  const handleViewDetail = (id: number) => {
    setSelectedDetailId(id);
    setShowDetail(true);
  };

  // Handle edit
  const handleEdit = (entry: any) => {
    setSelectedJurnal(entry);
    setShowForm(true);
  };

  // Handle delete confirmation
  const handleDeleteConfirm = (id: number) => {
    setDeleteId(id);
    setShowDeleteConfirm(true);
  };

  // Handle delete
  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const token = localStorage.getItem('auth-token');
      const response = await fetch(`/api/siswa/logbook/${deleteId}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      const data = await response.json();
      
      if (data.success) {
        setShowDeleteConfirm(false);
        setDeleteId(null);
        fetchEntries(currentPage);
        // Show success message (you can add toast notification here)
      } else {
        alert(data.message || 'Gagal menghapus jurnal');
      }
    } catch (err) {
      console.error('Error deleting logbook:', err);
      alert('Terjadi kesalahan saat menghapus jurnal');
    }
  };

  // Filter entries based on search query
  const filteredEntries = entries.filter(entry =>
    entry.kegiatan?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.kendala?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.catatan_guru?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = [
    {
      label: 'Total Jurnal',
      value: entries.length.toString(),
      sublabel: 'Jurnal yang telah dibuat',
      icon: FileText,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600'
    },
    {
      label: 'Disetujui',
      value: entries.filter((e) => e.status_verifikasi === 'disetujui').length.toString(),
      sublabel: 'Jurnal disetujui guru',
      icon: CheckCircle,
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600'
    },
    {
      label: 'Menunggu',
      value: entries.filter((e) => e.status_verifikasi === 'pending').length.toString(),
      sublabel: 'Belum diverifikasi',
      icon: Clock,
      iconBg: 'bg-yellow-100',
      iconColor: 'text-yellow-600'
    },
    {
      label: 'Ditolak',
      value: entries.filter((e) => e.status_verifikasi === 'ditolak').length.toString(),
      sublabel: 'Perlu diperbaiki',
      icon: AlertCircle,
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600'
    }
  ];

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'ditolak':
        return 'bg-red-100 text-red-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'disetujui':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  // pagination helpers (API tidak mengembalikan total, jadi kita pakai heuristic)
  const limit = parseInt(itemsPerPage);
  const canNext = entries.length === limit; // kalau rows == limit, kemungkinan ada next page
  const canPrev = currentPage > 1;

  return (
    <SiswaLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-teal-700">Jurnal Harian Magang</h1>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2.5 rounded-lg transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Tambah Jurnal
          </button>
        </div>

        {/* Alert }
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-1">Jangan Lupa Jurnal Hari Ini!</h3>
              <p className="text-sm text-gray-700">
                Anda belum membuat jurnal untuk hari ini. Dokumentasikan kegiatan magang Anda sekarang.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors flex-shrink-0"
          >
            Buat Sekarang
          </button>
        </div>*/}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm text-gray-600">{stat.label}</p>
                      <FileText className="w-4 h-4 text-gray-400" />
                    </div>
                    <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.iconBg}`}>
                    <Icon className={`w-5 h-5 ${stat.iconColor}`} />
                  </div>
                </div>
                <p className="text-xs text-gray-500">{stat.sublabel}</p>
              </div>
            );
          })}
        </div>

        {/* Filter Section */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div 
            className="flex items-center justify-between p-4 cursor-pointer"
            onClick={() => setShowFilter(!showFilter)}
          >
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-500" />
              <span className="font-medium text-gray-900">
                {showFilter ? 'Sembunyikan Filter' : 'Tampilkan Filter'}
              </span>
            </div>
            <ChevronDown className={`h-5 w-5 text-gray-500 transition-transform ${showFilter ? 'rotate-180' : ''}`} />
          </div>
          
          {showFilter && (
            <div className="border-t border-gray-200 p-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select 
                    value={filters.status} 
                    onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                  >
                    <option value="">Semua Status</option>
                    <option value="pending">Menunggu Verifikasi</option>
                    <option value="disetujui">Disetujui</option>
                    <option value="ditolak">Ditolak</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bulan</label>
                  <select 
                    value={filters.bulan} 
                    onChange={(e) => setFilters(prev => ({ ...prev, bulan: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                  >
                    <option value="">Semua Bulan</option>
                    <option value="1">Januari</option>
                    <option value="2">Februari</option>
                    <option value="3">Maret</option>
                    <option value="4">April</option>
                    <option value="5">Mei</option>
                    <option value="6">Juni</option>
                    <option value="7">Juli</option>
                    <option value="8">Agustus</option>
                    <option value="9">September</option>
                    <option value="10">Oktober</option>
                    <option value="11">November</option>
                    <option value="12">Desember</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tahun</label>
                  <select 
                    value={filters.tahun} 
                    onChange={(e) => setFilters(prev => ({ ...prev, tahun: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                  >
                    <option value="">Semua Tahun</option>
                    <option value="2024">2024</option>
                    <option value="2023">2023</option>
                    <option value="2022">2022</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button 
                    onClick={() => setFilters({ status: '', bulan: '', tahun: '' })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 text-sm font-medium"
                  >
                    Reset Filter
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Riwayat Jurnal (tetap UI-mu) */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-cyan-600" />
              <h2 className="text-lg font-semibold text-gray-900">Riwayat Jurnal</h2>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Cari kegiatan atau komentar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-sm"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Tanggal</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Kegiatan & Komentar</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Feedback Guru</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Loading...</td>
                  </tr>
                ) : filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      {searchQuery ? 'Tidak ada jurnal yang cocok dengan pencarian.' : 'Belum ada jurnal yang ditambahkan.'}
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900 whitespace-nowrap font-medium">
                        {entry.tanggal ? new Date(entry.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                      </td>
                      <td className="px-6 py-4 max-w-md">
                        <div>
                          <p className="text-xs font-semibold text-gray-900 mb-1">Kegiatan:</p>
                          <p className="text-sm text-gray-600 leading-relaxed">{entry.kegiatan}</p>
                          {entry.kendala && (
                            <p className="text-xs text-gray-400 mt-1">Kendala: {entry.kendala}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(entry.status_verifikasi)}`}>
                            {entry.status_verifikasi === 'pending' ? 'Menunggu Verifikasi' : entry.status_verifikasi === 'disetujui' ? 'Disetujui' : entry.status_verifikasi === 'ditolak' ? 'Ditolak' : entry.status_verifikasi}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 max-w-xs">
                        <div className="line-clamp-2">{entry.catatan_guru || '-'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1">
                          <button 
                            title="Lihat Detail" 
                            onClick={() => handleViewDetail(entry.id)}
                            className="p-2 text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            title="Edit Jurnal" 
                            onClick={() => handleEdit(entry)}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <SquarePen className="w-4 h-4" />
                          </button>
                          <button 
                            title="Hapus Jurnal" 
                            onClick={() => handleDeleteConfirm(entry.id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
            <p className="text-sm text-gray-600">Menampilkan halaman {currentPage}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { if (canPrev) { setCurrentPage((p) => p - 1); } }}
                disabled={!canPrev}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                «
              </button>
              <button
                onClick={() => { /* bisa tambahkan nomor halaman */ }}
                className="px-3.5 py-1.5 bg-cyan-500 text-white rounded-lg text-sm font-medium shadow-sm"
              >
                {currentPage}
              </button>
              <button
                onClick={() => { if (canNext) { setCurrentPage((p) => p + 1); } }}
                disabled={!canNext}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                »
              </button>
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <TambahJurnalForm
          isOpen={showForm}
          onClose={() => {
            setShowForm(false);
            setSelectedJurnal(null);
          }}
          onSuccess={handleSuccess}
          editData={selectedJurnal || undefined}
        />
      )}

      {showDetail && selectedDetailId && (
        <DetailJurnalSiswa
          isOpen={showDetail}
          onClose={() => {
            setShowDetail(false);
            setSelectedDetailId(null);
          }}
          logbookId={selectedDetailId}
        />
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-md shadow-xl">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Hapus Jurnal</h3>
                  <p className="text-sm text-gray-600">Apakah Anda yakin ingin menghapus jurnal ini?</p>
                </div>
              </div>
              <p className="text-sm text-gray-700 mb-6">
                Tindakan ini tidak dapat dibatalkan. Jurnal yang dihapus tidak dapat dikembalikan.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteId(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-lg font-medium transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SiswaLayout>
  );
}



