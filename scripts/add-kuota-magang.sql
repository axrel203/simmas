-- Script untuk menambahkan kolom kuota_magang ke tabel dudi
-- Jalankan script ini jika kolom kuota_magang belum ada di database

-- Tambahkan kolom kuota_magang dengan default value 10
ALTER TABLE dudi 
ADD COLUMN IF NOT EXISTS kuota_magang INTEGER DEFAULT 10;

-- Update data existing yang belum memiliki kuota_magang
UPDATE dudi 
SET kuota_magang = 10 
WHERE kuota_magang IS NULL;

-- Tambahkan constraint untuk memastikan kuota_magang tidak negatif
ALTER TABLE dudi 
ADD CONSTRAINT check_kuota_magang_positive 
CHECK (kuota_magang > 0);

-- Tambahkan comment untuk dokumentasi
COMMENT ON COLUMN dudi.kuota_magang IS 'Jumlah maksimal siswa yang dapat diterima untuk magang di DUDI ini';

-- Tampilkan hasil
SELECT 
  id,
  nama_perusahaan,
  kuota_magang,
  status
FROM dudi 
ORDER BY id;
