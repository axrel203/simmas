# Fitur Kuota Magang DUDI

## Deskripsi
Fitur ini menambahkan manajemen kuota magang untuk setiap DUDI (Dunia Usaha dan Dunia Industri). Admin dapat mengatur berapa banyak siswa yang dapat diterima untuk magang di setiap DUDI.

## Fitur yang Ditambahkan

### 1. Form Tambah/Edit DUDI
- **Field baru**: Kuota Magang
- **Tipe**: Number input (1-100)
- **Default**: 10 siswa
- **Validasi**: Wajib diisi, minimal 1, maksimal 100

### 2. Tampilan Tabel DUDI Admin
- **Kolom baru**: Kuota/Slot
- **Format**: `slot_tersisa/kuota_total`
- **Contoh**: `7/10` (7 slot tersisa dari 10 kuota total)

### 3. Logika Kuota
- **Status yang mengurangi kuota**: `berlangsung`, `diterima`
- **Status yang tidak mengurangi kuota**: `pending`, `ditolak`, `selesai`
- **Pengecekan**: Sistem mencegah pendaftaran jika kuota sudah penuh

### 4. API Endpoints yang Diupdate
- `POST /api/dudi` - Menambah DUDI dengan kuota
- `PUT /api/dudi/[id]` - Update DUDI dengan kuota
- `GET /api/dudi` - Mengembalikan data kuota dan slot tersisa
- `GET /api/siswa/dudi` - Menampilkan kuota untuk siswa
- `GET /api/siswa/dashboard` - Dashboard siswa dengan info kuota
- `POST /api/siswa/magang/daftar` - Validasi kuota sebelum pendaftaran

## Database Schema

### Kolom Baru di Tabel `dudi`
```sql
ALTER TABLE dudi 
ADD COLUMN kuota_magang INTEGER DEFAULT 10;

-- Constraint untuk memastikan kuota positif
ALTER TABLE dudi 
ADD CONSTRAINT check_kuota_magang_positive 
CHECK (kuota_magang > 0);
```

## Perhitungan Slot Tersisa
```sql
slot_tersisa = kuota_magang - COUNT(magang dengan status 'berlangsung' atau 'diterima')
```

## Validasi Pendaftaran
1. Cek apakah DUDI aktif
2. Cek apakah kuota masih tersedia
3. Cek apakah siswa belum pernah daftar di DUDI tersebut
4. Cek batas maksimal pendaftaran siswa (3 DUDI)

## Tampilan untuk Siswa
- Dashboard siswa menampilkan DUDI dengan informasi kuota
- Status pendaftaran: Tersedia/Menunggu/Diterima
- Informasi slot tersisa untuk setiap DUDI

## File yang Dimodifikasi
- `app/admin/dudi/page.tsx` - Form dan tampilan admin
- `app/api/dudi/route.ts` - API CRUD DUDI
- `app/api/dudi/[id]/route.ts` - API update DUDI
- `app/api/siswa/dudi/route.ts` - API DUDI untuk siswa
- `app/api/siswa/dashboard/route.ts` - Dashboard siswa
- `app/api/siswa/magang/daftar/route.ts` - Validasi pendaftaran
- `scripts/add-kuota-magang.sql` - Script database

## Cara Penggunaan

### Untuk Admin:
1. Buka halaman Admin > DUDI
2. Klik "Tambah DUDI" atau edit DUDI existing
3. Isi field "Kuota Magang" (default: 10)
4. Simpan perubahan
5. Lihat kolom "Kuota/Slot" di tabel untuk monitoring

### Untuk Siswa:
1. Buka halaman Siswa > Dashboard
2. Lihat informasi DUDI dengan status dan kuota
3. Daftar magang melalui halaman DUDI
4. Sistem akan memblokir jika kuota penuh

## Catatan Penting
- Kuota hanya berkurang saat status magang `berlangsung` atau `diterima`
- Status `pending` tidak mengurangi kuota (menunggu verifikasi)
- Admin dapat mengubah kuota kapan saja
- Sistem otomatis menghitung slot tersisa secara real-time
