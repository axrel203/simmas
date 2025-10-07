import { X, FileText, Calendar, CheckCircle, Clock, AlertCircle, Download } from 'lucide-react';
import { useEffect, useState } from 'react';

interface DetailJurnalSiswaProps {
  isOpen: boolean;
  onClose: () => void;
  logbookId: number;
}

interface LogbookDetail {
    id: number;
    tanggal: string;
    kegiatan: string;
    kendala?: string | null;
  status_verifikasi: string;
  catatan_guru?: string | null;
  file?: string | null;
}

export default function DetailJurnalSiswa({ isOpen, onClose, logbookId }: DetailJurnalSiswaProps) {
  const [logbook, setLogbook] = useState<LogbookDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && logbookId) {
      fetchLogbookDetail();
    }
  }, [isOpen, logbookId]);

  const fetchLogbookDetail = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('auth-token');
      const response = await fetch(`/api/siswa/logbook/${logbookId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      const data = await response.json();
      
      if (data.success) {
        setLogbook(data.data);
      } else {
        setError(data.message || 'Gagal memuat detail jurnal');
      }
    } catch (err) {
      console.error('Error fetching logbook detail:', err);
      setError('Terjadi kesalahan saat memuat data');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'ditolak':
        return {
          bgClass: 'bg-red-100',
          textClass: 'text-red-700',
          icon: AlertCircle,
          iconColor: 'text-red-600'
        };
      case 'pending':
        return {
          bgClass: 'bg-yellow-100',
          textClass: 'text-yellow-700',
          icon: Clock,
          iconColor: 'text-yellow-600'
        };
      case 'disetujui':
        return {
          bgClass: 'bg-green-100',
          textClass: 'text-green-700',
          icon: CheckCircle,
          iconColor: 'text-green-600'
        };
      default:
        return {
          bgClass: 'bg-gray-100',
          textClass: 'text-gray-700',
          icon: Clock,
          iconColor: 'text-gray-600'
        };
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'ditolak':
        return 'Ditolak';
      case 'pending':
        return 'Menunggu Verifikasi';
      case 'disetujui':
        return 'Disetujui';
      default:
        return status;
    }
  };

  const handleFileDownload = () => {
    if (logbook?.file) {
      const link = document.createElement('a');
      link.href = logbook.file;
      link.download = logbook.file.split('/').pop() || 'file';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-200">
            <div>
            <h2 className="text-xl font-semibold text-gray-900">Detail Jurnal Harian</h2>
            <p className="text-sm text-gray-500 mt-1">
              Informasi lengkap jurnal kegiatan magang
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600"></div>
              <span className="ml-2 text-gray-600">Memuat data...</span>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <span className="text-red-700">{error}</span>
            </div>
          ) : logbook ? (
            <div className="space-y-6">
              {/* Status & Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tanggal
                  </label>
                  <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-900">
                      {new Date(logbook.tanggal).toLocaleDateString('id-ID', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status Verifikasi
                  </label>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const statusStyle = getStatusStyle(logbook.status_verifikasi);
                      const StatusIcon = statusStyle.icon;
                      return (
                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${statusStyle.bgClass}`}>
                          <StatusIcon className={`w-4 h-4 ${statusStyle.iconColor}`} />
                          <span className={`font-medium ${statusStyle.textClass}`}>
                            {getStatusText(logbook.status_verifikasi)}
                          </span>
                  </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Kegiatan */}
                <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Kegiatan Harian
                </label>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-900 leading-relaxed whitespace-pre-wrap">
                    {logbook.kegiatan}
                  </p>
            </div>
          </div>

              {/* Kendala */}
              {logbook.kendala && (
          <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Kendala yang Dihadapi
                  </label>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-gray-900 leading-relaxed whitespace-pre-wrap">
                      {logbook.kendala}
                    </p>
              </div>
            </div>
          )}

              {/* File Dokumentasi */}
              {logbook.file && (
            <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Dokumentasi Pendukung
                  </label>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {logbook.file.split('/').pop()}
                        </p>
                        <p className="text-sm text-gray-600">
                          File dokumentasi kegiatan
                        </p>
                  </div>
                    </div>
                    <button
                      onClick={handleFileDownload}
                      className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
              </div>
            </div>
          )}

              {/* Feedback Guru */}
              {logbook.catatan_guru && (
            <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Feedback dari Guru
                  </label>
                  <div className={`rounded-lg p-4 ${
                    logbook.status_verifikasi === 'ditolak' 
                      ? 'bg-red-50 border border-red-200' 
                      : 'bg-green-50 border border-green-200'
                  }`}>
                    <p className="text-gray-900 leading-relaxed whitespace-pre-wrap">
                      {logbook.catatan_guru}
                    </p>
                </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <button
              onClick={onClose}
            className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors"
            >
              Tutup
            </button>
        </div>
      </div>
    </div>
  );
}