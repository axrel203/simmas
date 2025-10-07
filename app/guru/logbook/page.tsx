'use client';

import { useEffect, useState } from 'react';
import { GuruLayout } from '@/components/GuruLayout';
import { CheckCircle, XCircle, Eye, BookOpen, Clock, ThumbsUp, ThumbsDown, Filter } from 'lucide-react';
import JurnalDetailModal from '@/components/JurnalHarianGuru';

interface LogbookEntry {
  id: number;
  tanggal: string;
  nama_siswa: string;
  nis: string;
  kelas: string;
  kegiatan: string;
  kendala: string;
  file: string | null;
  status_verifikasi: 'menunggu' | 'disetujui' | 'ditolak';
  catatan_guru: string | null;
}

interface Stats {
  total: number;
  menunggu: number;
  disetujui: number;
  ditolak: number;
}

export default function GuruLogbookPage() {
  const [entries, setEntries] = useState<LogbookEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [stats, setStats] = useState<Stats>({
    total: 0,
    menunggu: 0,
    disetujui: 0,
    ditolak: 0
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [total, setTotal] = useState(0);
  
  // Modal state
  const [selectedJurnal, setSelectedJurnal] = useState<LogbookEntry | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const fetchEntries = async () => {
    try {
      setLoading(true);
      /*const res = await fetch('/api/guru/logbook');*/
      const res = await fetch(`/api/guru/logbook?limit=${limit}&page=${page}`);
      const data = await res.json();
      if (data.success) {
        setEntries(data.data);
        setTotal(data.total || data.data.length);
        calculateStats(data.data);
      } else {
        setEntries([]);
      }
    } catch (err) {
      console.error('Error fetch guru logbook:', err);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data: LogbookEntry[]) => {
    setStats({
      total: data.length,
      menunggu: data.filter(e => e.status_verifikasi === 'menunggu').length,
      disetujui: data.filter(e => e.status_verifikasi === 'disetujui').length,
      ditolak: data.filter(e => e.status_verifikasi === 'ditolak').length
    });
  };

  useEffect(() => {
    fetchEntries();
  }, [limit, page]);

  const handleOpenDetail = (jurnal: LogbookEntry) => {
    setSelectedJurnal(jurnal);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedJurnal(null);
  };

  const handleVerifikasi = async (id: number, status: string, catatan: string) => {
    try {
      const res = await fetch('/api/guru/logbook', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, catatan }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchEntries();
        return Promise.resolve();
      } else {
        alert('Gagal verifikasi: ' + (data.message || 'tidak diketahui'));
        return Promise.reject(new Error(data.message));
      }
    } catch (err) {
      console.error('Verifikasi error:', err);
      alert('Terjadi kesalahan saat verifikasi');
      return Promise.reject(err);
    }
  };

  const handleQuickVerifikasi = async (id: number, status: string) => {
    const catatan = prompt("Catatan untuk siswa (opsional):") || "";
    await handleVerifikasi(id, status, catatan);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'disetujui': return 'bg-green-100 text-green-700 border-green-200';
      case 'menunggu': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'ditolak': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusText = (status: string) => {
    switch(status) {
      case 'disetujui': return 'Disetujui';
      case 'menunggu': return 'Belum Diverifikasi';
      case 'ditolak': return 'Ditolak';
      default: return status;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const filteredEntries = entries
    .filter(e => selectedStatus === 'all' || e.status_verifikasi === selectedStatus)
    .filter(e => {
      const q = searchQuery.toLowerCase();
      return (
        e.nama_siswa.toLowerCase().includes(q) ||
        e.kegiatan.toLowerCase().includes(q) ||
        (e.kendala?.toLowerCase().includes(q) ?? false)
      );
    });

  return (
    <GuruLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manajemen Jurnal Harian Magang</h1>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="text-sm text-gray-600">Total Logbook</div>
              <BookOpen className="w-5 h-5 text-cyan-500" />
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">{stats.total}</div>
            <div className="text-xs text-gray-500">Laporan harian terdaftar</div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="text-sm text-gray-600">Belum Diverifikasi</div>
              <Clock className="w-5 h-5 text-yellow-500" />
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">{stats.menunggu}</div>
            <div className="text-xs text-gray-500">Menunggu verifikasi</div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="text-sm text-gray-600">Disetujui</div>
              <ThumbsUp className="w-5 h-5 text-green-500" />
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">{stats.disetujui}</div>
            <div className="text-xs text-gray-500">Sudah diverifikasi</div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="text-sm text-gray-600">Ditolak</div>
              <ThumbsDown className="w-5 h-5 text-red-500" />
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">{stats.ditolak}</div>
            <div className="text-xs text-gray-500">Perlu perbaikan</div>
          </div>
        </div>

        {/* Logbook List */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center gap-2 text-gray-700 mb-3">
              <BookOpen className="w-5 h-5" />
              <h2 className="font-semibold">Daftar Logbook Siswa</h2>
            </div>
            <input
              type="text"
              placeholder="Cari siswa, kegiatan, atau kendala..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          {/* Filter Bar */}
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 bg-white rounded-lg hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors"
              >
                <Filter className="w-4 h-4" />
                {showFilters ? 'Sembunyikan Filter' : 'Tampilkan Filter'}
              </button>

              <div className="text-sm text-gray-600">
                Tampilkan: <select value={limit} onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }} className="border border-gray-300 rounded px-2 py-1 bg-white">
                  <option>10</option>
                  <option>25</option>
                  <option>50</option>
                </select> per halaman
              </div>
            </div>

            {/* Filter Options */}
            {showFilters && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedStatus('all')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedStatus === 'all' 
                        ? 'bg-cyan-500 text-white' 
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Semua Status
                  </button>
                  <button
                    onClick={() => setSelectedStatus('menunggu')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedStatus === 'menunggu' 
                        ? 'bg-yellow-500 text-white' 
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Belum Diverifikasi
                  </button>
                  <button
                    onClick={() => setSelectedStatus('disetujui')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedStatus === 'disetujui' 
                        ? 'bg-green-500 text-white' 
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Disetujui
                  </button>
                  <button
                    onClick={() => setSelectedStatus('ditolak')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedStatus === 'ditolak' 
                        ? 'bg-red-500 text-white' 
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Ditolak
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input type="checkbox" className="rounded border-gray-300" />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Siswa & Tanggal
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Kegiatan & Kendala
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Catatan Guru
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8">
                      <div className="flex items-center justify-center gap-2">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-cyan-500"></div>
                        <span className="text-gray-500">Memuat data...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-500">
                      Belum ada jurnal siswa
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((e) => (
                    <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-4">
                        <input type="checkbox" className="rounded border-gray-300" />
                      </td>
                      
                      {/* Siswa & Tanggal */}
                      <td className="px-4 py-4">
                        <div className="space-y-1">
                          <div className="font-medium text-gray-900">{e.nama_siswa}</div>
                          <div className="text-xs text-gray-500">NIS: {e.nis}</div>
                          <div className="text-xs text-gray-500">{e.kelas}</div>
                          <div className="text-xs text-gray-600 font-medium mt-1">
                            {formatDate(e.tanggal)}
                          </div>
                        </div>
                      </td>

                      {/* Kegiatan & Kendala */}
                      <td className="px-4 py-4 max-w-md">
                        <div className="space-y-2">
                          <div>
                            <div className="text-xs font-semibold text-gray-700 mb-1">Kegiatan:</div>
                            <div className="text-sm text-gray-900 leading-relaxed line-clamp-2">
                              {e.kegiatan}
                            </div>
                          </div>
                          {e.kendala && (
                            <div>
                              <div className="text-xs font-semibold text-gray-700 mb-1">Kendala:</div>
                              <div className="text-sm text-gray-600 leading-relaxed line-clamp-2">
                                {e.kendala}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(e.status_verifikasi)}`}>
                          {getStatusText(e.status_verifikasi)}
                        </span>
                      </td>

                      {/* Catatan Guru */}
                      <td className="px-4 py-4">
                        {e.catatan_guru ? (
                          <p className="text-sm text-gray-600 leading-relaxed max-w-xs line-clamp-2">{e.catatan_guru}</p>
                        ) : (
                          <span className="text-sm text-gray-400 italic">Belum ada catatan</span>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleOpenDetail(e)}
                            className="p-2 hover:bg-blue-50 rounded-lg text-blue-600 transition-colors" 
                            title="Lihat Detail"
                          >
                            <Eye className="w-4 h-4" />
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
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-gray-50">
            <div className="text-sm text-gray-600">
              Menampilkan 1 sampai {filteredEntries.length} dari {filteredEntries.length} entri
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page === 1}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Sebelumnya
              </button>

              <span className="px-3 py-2 bg-cyan-500 text-white rounded-lg text-sm font-medium">
                {page}
              </span>

              <button
                onClick={() => setPage((prev) => prev + 1)}
                disabled={entries.length < limit}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Selanjutnya
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      <JurnalDetailModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        jurnal={selectedJurnal}
        onVerifikasi={handleVerifikasi}
      />
    </GuruLayout>
  );
}








/*'use client';

import { useEffect, useState } from 'react';
import { GuruLayout } from '@/components/GuruLayout';
import { CheckCircle, XCircle, Eye } from 'lucide-react';

export default function GuruLogbookPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchEntries = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/guru/logbook');
      const data = await res.json();
      if (data.success) setEntries(data.data);
      else setEntries([]);
    } catch (err) {
      console.error('Error fetch guru logbook:', err);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const handleVerifikasi = async (id: number, status: string) => {
    const catatan = prompt("Catatan untuk siswa (opsional):") || "";
    try {
      const res = await fetch('/api/guru/logbook', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, catatan }),
      });
      const data = await res.json();
      if (data.success) {
        fetchEntries();
      } else {
        alert('Gagal verifikasi: ' + (data.message || 'tidak diketahui'));
      }
    } catch (err) {
      console.error('Verifikasi error:', err);
      alert('Terjadi kesalahan saat verifikasi');
    }
  };

  return (
    <GuruLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-teal-700">Verifikasi Jurnal Siswa</h1>

        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Tanggal</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Siswa</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Kegiatan</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">File</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Catatan</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-6">Loading...</td></tr>
              ) : entries.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-6">Belum ada jurnal siswa</td></tr>
              ) : (
                entries.map((e) => (
                  <tr key={e.id}>
                    <td className="px-6 py-4">{e.tanggal ? new Date(e.tanggal).toLocaleDateString('id-ID') : '-'}</td>
                    <td className="px-6 py-4">{e.nama_siswa || '-'}</td>
                    <td className="px-6 py-4 max-w-md">{e.kegiatan || '-'}</td>
                    <td className="px-6 py-4">
                      {e.file ? (
                        <a
                          href={e.file}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" /> Lihat File
                        </a>
                      ) : (
                        <span className="text-gray-400">Tidak ada</span>
                      )}
                    </td>
                    <td className="px-6 py-4">{e.status_verifikasi || '-'}</td>
                    <td className="px-6 py-4">{e.catatan_guru || '-'}</td>
                    <td className="px-6 py-4 flex gap-2">
                      <button
                        onClick={() => handleVerifikasi(e.id, 'disetujui')}
                        className="flex items-center gap-1 px-3 py-1 bg-green-500 text-white rounded"
                      >
                        <CheckCircle className="w-4 h-4" /> Setujui
                      </button>
                      <button
                        onClick={() => handleVerifikasi(e.id, 'ditolak')}
                        className="flex items-center gap-1 px-3 py-1 bg-red-500 text-white rounded"
                      >
                        <XCircle className="w-4 h-4" /> Tolak
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </GuruLayout>
  );
}*/


/*'use client';

import { GuruLayout } from '@/components/GuruLayout';

export default function GuruLogbookPage() {
  return (
    <GuruLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jurnal Harian</h1>
          <p className="text-gray-600">Logbook siswa bimbingan</p>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500">Halaman dalam pengembangan</p>
          <p className="text-sm text-gray-400">Fitur ini akan segera tersedia</p>
        </div>
      </div>
    </GuruLayout>
  );
}*/