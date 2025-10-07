import { X, Upload, Info, AlertCircle, Calendar as CalendarIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface TambahJurnalFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editData?: {
    id: number;
    tanggal: string;
    kegiatan: string;
    kendala?: string | null;
    file?: string | null;
    status_verifikasi?: string;
    catatan_guru?: string | null;
  } | null;
}

export default function TambahJurnalForm({ isOpen, onClose, onSuccess, editData }: TambahJurnalFormProps) {
  const [formData, setFormData] = useState({
    tanggal: '',
    kegiatan: '',
    kendala: '',
    file: null as File | null
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [existingFile, setExistingFile] = useState<string | null>(null);

  useEffect(() => {
    if (editData) {
      setFormData({
        tanggal: editData.tanggal?.split('T')[0] || '',
        kegiatan: editData.kegiatan || '',
        kendala: editData.kendala || '',
        file: null
      });
      setExistingFile(editData.file || null);
    } else {
      const today = new Date().toISOString().split('T')[0];
      setFormData({
        tanggal: today,
        kegiatan: '',
        kendala: '',
        file: null
      });
      setExistingFile(null);
    }
    setErrors([]);
  }, [editData, isOpen]);

  if (!isOpen) return null;

  const isEditMode = !!editData;
  const isRejected = editData?.status_verifikasi === 'ditolak';
  const characterCount = formData.kegiatan.length;
  const minCharacters = 50;

  const validateForm = () => {
    const newErrors: string[] = [];
    
    if (!formData.tanggal) {
      newErrors.push('Pilih tanggal yang valid');
    }
    
    if (characterCount < minCharacters) {
      newErrors.push(`Deskripsi kegiatan minimal ${minCharacters} karakter`);
    }
    
    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrors(['Ukuran file maksimal 5MB']);
        return;
      }
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/jpg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        setErrors(['Hanya file PDF, DOC, DOCX, JPG, atau PNG yang diizinkan']);
        return;
      }
      setFormData({ ...formData, file });
      setErrors([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem('auth-token');
      const data = new FormData();
      
      data.append('tanggal', formData.tanggal);
      data.append('kegiatan', formData.kegiatan);
      if (formData.kendala) {
        data.append('kendala', formData.kendala);
      }
      if (formData.file) {
        data.append('file', formData.file);
      }

      let url = '/api/siswa/logbook';
      let method = 'POST';

      if (isEditMode && editData) {
        url = `/api/siswa/logbook/${editData.id}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: data
      });

      const result = await res.json();

      if (result.success) {
        onSuccess();
      } else {
        setErrors([result.message || 'Gagal menyimpan jurnal']);
      }
    } catch (err) {
      console.error('Error submit jurnal:', err);
      setErrors(['Terjadi kesalahan saat menyimpan']);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full sm:max-w-lg md:max-w-xl lg:max-w-2xl max-h-[90vh] overflow-y-auto my-8 shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Tambah Jurnal Harian
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Dokumentasikan kegiatan magang harian Anda
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Panduan Penulisan */}
          <Alert className="bg-blue-50 border-blue-200">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800 text-sm">
              <div className="font-semibold mb-2">Panduan Penulisan Jurnal</div>
              <ul className="space-y-1 text-xs">
                <li>• Minimum 50 karakter untuk deskripsi kegiatan</li>
                <li>• Deskripsikan kegiatan dengan detail dan spesifik</li>
                <li>• Sertakan kendala yang dihadapi (jika ada)</li>
                <li>• Upload dokumentasi pendukung untuk memperkuat laporan</li>
                <li>• Pastikan tanggal sesuai dengan hari kerja</li>
              </ul>
            </AlertDescription>
          </Alert>

          {/* Catatan Guru - Jika Ditolak */}
          {isRejected && editData?.catatan_guru && (
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800 text-sm">
                <div className="font-semibold mb-1">Catatan Guru:</div>
                <p>{editData.catatan_guru}</p>
              </AlertDescription>
            </Alert>
          )}

          {/* Error Messages */}
          {errors.length > 0 && (
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800 text-sm">
                <div className="font-semibold mb-2">Lengkapi form terlebih dahulu:</div>
                <ul className="space-y-1">
                  {errors.map((error, idx) => (
                    <li key={idx}>• {error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Informasi Dasar */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Informasi Dasar</h3>
            <div className="grid grid-cols-2 gap-4">
              {/* Tanggal */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tanggal <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={formData.tanggal}
                    onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                    max={new Date().toISOString().split('T')[0]}
                    disabled={isSubmitting}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                    required
                  />
                  <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm text-gray-600">
                  Menunggu Verifikasi
                </div>
              </div>
            </div>
          </div>

          {/* Kegiatan Harian */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Kegiatan Harian
            </label>
            <div className="relative">
              <label className="block text-xs text-gray-600 mb-2">
                Deskripsi Kegiatan <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.kegiatan}
                onChange={(e) => setFormData({ ...formData, kegiatan: e.target.value })}
                placeholder="Deskripsikan kegiatan yang Anda lakukan hari ini secara detail. Contoh: Membuat wireframe untuk halaman login menggunakan Figma, kemudian melakukan coding HTML dan CSS untuk implementasi desain tersebut..."
                rows={6}
                disabled={isSubmitting}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:bg-gray-50 text-sm"
                required
              />
              <div className="absolute bottom-3 right-3 text-xs text-gray-500">
                <span className={characterCount < minCharacters ? 'text-red-500 font-medium' : 'text-gray-600'}>
                  {characterCount}/{minCharacters} minimum
                </span>
              </div>
            </div>
          </div>

          {/* Dokumentasi Pendukung */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Dokumentasi Pendukung</h3>
            
            <div>
              <label className="block text-xs text-gray-600 mb-2">
                Upload File (Opsional)
              </label>

              {/* Existing File Notice */}
              {existingFile && !formData.file && (
                <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                  <Upload className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-green-700 flex-1">
                    File saat ini: {existingFile.split('/').pop()}
                  </span>
                  <span className="text-xs text-green-600">Tidak diubah</span>
                </div>
              )}

              {/* Upload Area */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                <input
                  type="file"
                  id="file-upload"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                  disabled={isSubmitting}
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <div className="flex flex-col items-center">
                    <Upload className="w-10 h-10 text-gray-400 mb-3" />
                    <div className="font-medium text-gray-700 mb-1">
                      Pilih file dokumentasi
                    </div>
                    <div className="text-xs text-gray-500 mb-2">
                      PDF, DOC, DOCX, JPG, PNG (Max 5MB)
                    </div>
                    {formData.file && (
                      <div className="mt-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                        ✓ {formData.file.name}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => document.getElementById('file-upload')?.click()}
                      className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      Browse File
                    </button>
                  </div>
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Jenis file yang dapat diupload: Screenshot hasil kerja, dokumentasi code, foto kegiatan
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || characterCount < minCharacters || !formData.tanggal}
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Menyimpan...' : isEditMode ? 'Simpan Perubahan' : 'Simpan Jurnal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


