'use client';

import { useState, useEffect } from 'react';
import { 
  X, 
  AlertCircle, 
  FileText, 
  MessageSquare, 
  Download, 
  CheckCircle, 
  XCircle, 
  Edit 
} from 'lucide-react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

interface JurnalDetailModalProps {
  isOpen?: boolean;
  onClose: () => void;
  jurnal: {
    id: number;
    tanggal: string;
    nama_siswa: string;
    nis: string;
    kelas: string;
    kegiatan: string;
    kendala: string | null;
    file: string | null;
    status_verifikasi: 'menunggu' | 'disetujui' | 'ditolak';
    catatan_guru: string | null;
  } | null;
  onVerifikasi: (id: number, status: string, catatan: string) => Promise<void>;
}

export default function JurnalDetailModal({ isOpen, onClose, jurnal, onVerifikasi }: JurnalDetailModalProps) {
  const [isEditingCatatan, setIsEditingCatatan] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (jurnal) {
      setCatatan(jurnal.catatan_guru || '');
      setIsEditingCatatan(!jurnal.catatan_guru);
    }
  }, [jurnal]);

  if (!isOpen || !jurnal) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const dayName = days[date.getDay()];
    return `${dayName}, ${date.toLocaleDateString('id-ID', { 
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })}`;
  };

  const handleVerifikasi = async (status: string) => {
    if (status === 'ditolak' && !catatan.trim()) {
      alert('Mohon berikan catatan saat menolak jurnal');
      return;
    }

    setIsSubmitting(true);
    try {
      await onVerifikasi(jurnal.id, status, catatan);
      onClose();
      setCatatan('');
      setIsEditingCatatan(false);
    } catch (error) {
      console.error('Error verifikasi:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveCatatan = async () => {
    setIsSubmitting(true);
    try {
      await onVerifikasi(jurnal.id, jurnal.status_verifikasi, catatan);
      setIsEditingCatatan(false);
      onClose();
    } catch (error) {
      console.error('Error save catatan:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  /*const getStatusVariant = (status: string) => {
    switch (status) {
      case 'disetujui': return 'secondary';
      case 'menunggu': return 'outline';
      case 'ditolak': return 'destructive';
      default: return 'default';
    }
  };*/

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'disetujui': return 'success';
      case 'menunggu': return 'warning';
      case 'ditolak': return 'destructive';
      default: return 'secondary';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-600" />
            Detail Jurnal Harian
          </DialogTitle>
          <p className="text-sm text-muted-foreground">{formatDate(jurnal.tanggal)}</p>
        </DialogHeader>

        {/* Student Info */}
        <div className="grid grid-cols-2 gap-4 bg-muted/30 rounded-lg p-4">
          <div>
            <p className="text-xs text-muted-foreground">Nama Siswa</p>
            <p className="font-medium">{jurnal.nama_siswa}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">NIS</p>
            <p className="font-medium">{jurnal.nis}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Kelas</p>
            <p className="font-medium">{jurnal.kelas}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Status</p>
            <Badge variant={getStatusVariant(jurnal.status_verifikasi)}>
              {jurnal.status_verifikasi}
            </Badge>
          </div>
        </div>

        {/* Kegiatan */}
        <div>
          <h3 className="font-semibold flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-muted-foreground" /> Kegiatan Hari Ini
          </h3>
          <div className="border rounded-lg p-4">
            <p>{jurnal.kegiatan}</p>
          </div>
        </div>

        {/* Kendala */}
        {jurnal.kendala && (
          <div>
            <h3 className="font-semibold flex items-center gap-2 mb-2">
              <AlertCircle className="w-4 h-4 text-orange-500" /> Kendala
            </h3>
            <div className="border rounded-lg p-4 bg-orange-50">
              <p>{jurnal.kendala}</p>
            </div>
          </div>
        )}

        {/* Dokumentasi */}
        {jurnal.file && (
          <div>
            <h3 className="font-semibold flex items-center gap-2 mb-2">
              <Download className="w-4 h-4 text-muted-foreground" /> Dokumentasi
            </h3>
            <div className="border rounded-lg p-4 flex items-center justify-between">
              <div>
                <p className="font-medium">{jurnal.file.split('/').pop()}</p>
                <p className="text-xs text-muted-foreground">Dokumen terlampir</p>
              </div>
              <Button asChild>
                <a href={jurnal.file} target="_blank" rel="noopener noreferrer">
                  <Download className="w-4 h-4 mr-1" /> Unduh
                </a>
              </Button>
            </div>
          </div>
        )}

        {/* Catatan Guru */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-500" /> Catatan Guru
            </h3>
            {jurnal.catatan_guru && !isEditingCatatan && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsEditingCatatan(true);
                  setCatatan(jurnal.catatan_guru || '');
                }}
              >
                <Edit className="w-4 h-4 mr-1" /> Edit
              </Button>
            )}
          </div>
          {isEditingCatatan || !jurnal.catatan_guru ? (
            <Textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Tulis catatan..."
              rows={4}
              disabled={isSubmitting}
            />
          ) : (
            <div className="border rounded-lg p-4 bg-blue-50">
              <p>{jurnal.catatan_guru}</p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          {jurnal.status_verifikasi === 'menunggu' ? (
            <>
              <Button 
                onClick={() => handleVerifikasi('disetujui')} 
                disabled={isSubmitting}
                className="flex-1"
              >
                <CheckCircle className="w-4 h-4 mr-1" /> Setujui
              </Button>
              <Button 
                variant="destructive"
                onClick={() => handleVerifikasi('ditolak')} 
                disabled={isSubmitting}
                className="flex-1"
              >
                <XCircle className="w-4 h-4 mr-1" /> Tolak
              </Button>
            </>
          ) : isEditingCatatan ? (
            <>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsEditingCatatan(false);
                  setCatatan(jurnal.catatan_guru || '');
                }}
              >
                Batal
              </Button>
              <Button onClick={handleSaveCatatan} disabled={isSubmitting}>
                Simpan Perubahan
              </Button>
            </>
          ) : (
            <Button onClick={onClose}>Tutup</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
