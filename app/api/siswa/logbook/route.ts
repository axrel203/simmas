import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getTokenFromRequest, verifyToken } from '@/lib/auth';
import { promises as fs } from 'fs';
import path from 'path';

// Pastikan folder public/uploads sudah ada
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

// ========== GET /api/siswa/logbook ==========
export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    const user = token ? verifyToken(token) : null;

    // hanya siswa yang bisa akses
    if (!user || user.role !== 'siswa') {
      // ✅ PERBAIKAN: pastikan selalu kirim pesan JSON yang jelas
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 403 }
      );
    }

    const magangRes = await pool.query(
      `SELECT m.id 
       FROM magang m
       JOIN siswa s ON m.siswa_id = s.id
       WHERE s.user_id = $1
       LIMIT 1`,
      [user.id]
    );

    if (magangRes.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "Data magang tidak ditemukan untuk siswa ini" },
        { status: 400 }
      );
    }

    const magangId = magangRes.rows[0].id;


    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'all';
    const bulan = searchParams.get('bulan') || '0';
    const tahun = searchParams.get('tahun') || '0';
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const conditions: string[] = ['magang_id = $1'];
    // ✅ PERBAIKAN: hindari `any[]`
    //const params: (string | number)[] = [user.id];
    const params: (string | number)[] = [magangId];
    let idx = 2;

    if (status !== 'all' && status !== '') {
      conditions.push('status_verifikasi = $' + idx++);
      params.push(status);
    }
    if (bulan !== '0' && bulan !== '') {
      conditions.push('EXTRACT(MONTH FROM tanggal) = $' + idx++);
      params.push(parseInt(bulan, 10));
    }
    if (tahun !== '0' && tahun !== '') {
      conditions.push('EXTRACT(YEAR FROM tanggal) = $' + idx++);
      params.push(parseInt(tahun, 10));
    }

    const whereClause =
      conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const query = `
      SELECT id, tanggal, kegiatan, kendala, status_verifikasi, catatan_guru, file
      FROM logbook
      ${whereClause}
      ORDER BY tanggal DESC
      LIMIT $${idx++} OFFSET $${idx}
    `;

    params.push(limit, offset);

    const result = await pool.query(query, params);

    return NextResponse.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    // ✅ PERBAIKAN: sertakan detail error agar frontend tidak menerima {}
    console.error('GET logbook error:', err);
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : 'Server error',
      },
      { status: 500 }
    );
  }
}

// ========== POST /api/siswa/logbook ==========
export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    const user = token ? verifyToken(token) : null;

    if (!user || user.role !== 'siswa') {
      // ✅ PERBAIKAN: pesan error konsisten
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const tanggal = formData.get('tanggal') as string;
    const kegiatan = formData.get('kegiatan') as string;
    const status_verifikasi =
      (formData.get('status_verifikasi') as string) || 'pending';
    const file = formData.get('file') as File | null;

    if (!tanggal || !kegiatan) {
      // ✅ PERBAIKAN: pesan error lebih informatif
      return NextResponse.json(
        { success: false, message: 'Tanggal dan kegiatan wajib diisi' },
        { status: 400 }
      );
    }

    let fileUrl: string | null = null;
    if (file) {
      // Simpan file ke /public/uploads
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const filename = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
      const filepath = path.join(UPLOAD_DIR, filename);
      await fs.writeFile(filepath, buffer);
      fileUrl = `/uploads/${filename}`;
    }

    // cari magang_id berdasarkan user login
    const magangRes = await pool.query(
      `SELECT m.id 
      FROM magang m
      JOIN siswa s ON m.siswa_id = s.id
      WHERE s.user_id = $1
      LIMIT 1`,
      [user.id]
    );

    if (magangRes.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "Data magang tidak ditemukan untuk siswa ini" },
        { status: 400 }
      );
    }

    const magangId = magangRes.rows[0].id;

    // simpan logbook dengan magang_id yang benar
    await pool.query(
      `INSERT INTO logbook (magang_id, tanggal, kegiatan, status_verifikasi, file)
      VALUES ($1, $2, $3, $4, $5)`,
      [magangId, tanggal, kegiatan, status_verifikasi, fileUrl]
    );


    /*await pool.query(
      `INSERT INTO logbook (magang_id, tanggal, kegiatan, status_verifikasi, file)
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, tanggal, kegiatan, status_verifikasi, fileUrl]
    );*/

    return NextResponse.json({ success: true });
  } catch (err) {
    // ✅ PERBAIKAN: kirim detail error ke frontend
    console.error('POST logbook error:', err);
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : 'Server error',
      },
      { status: 500 }
    );
  }
}





/*import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getTokenFromRequest, verifyToken } from '@/lib/auth';
import { promises as fs } from 'fs';
import path from 'path';

// Pastikan folder public/uploads sudah ada
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

// ========== GET /api/siswa/logbook ==========
export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    const user = token ? verifyToken(token) : null;

    // hanya siswa yang bisa akses
    if (!user || user.role !== 'siswa') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'all';
    const bulan = searchParams.get('bulan') || '0';
    const tahun = searchParams.get('tahun') || '0';
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const conditions: string[] = ['siswa_id = $1'];
    const params: any[] = [user.id];
    let idx = 2;

    if (status !== 'all' && status !== '') {
      conditions.push('status_verifikasi = $' + idx++);
      params.push(status);
    }
    if (bulan !== '0' && bulan !== '') {
      conditions.push('EXTRACT(MONTH FROM tanggal) = $' + idx++);
      params.push(parseInt(bulan, 10));
    }
    if (tahun !== '0' && tahun !== '') {
      conditions.push('EXTRACT(YEAR FROM tanggal) = $' + idx++);
      params.push(parseInt(tahun, 10));
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const query = `
      SELECT id, tanggal, kegiatan, kendala, status_verifikasi, catatan_guru, file_url
      FROM logbook
      ${whereClause}
      ORDER BY tanggal DESC
      LIMIT $${idx++} OFFSET $${idx}
    `;

    params.push(limit, offset);

    const result = await pool.query(query, params);

    return NextResponse.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    console.error('GET logbook error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// ========== POST /api/siswa/logbook ==========
export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    const user = token ? verifyToken(token) : null;

    if (!user || user.role !== 'siswa') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const formData = await request.formData();
    const tanggal = formData.get('tanggal') as string;
    const kegiatan = formData.get('kegiatan') as string;
    const status_verifikasi = (formData.get('status_verifikasi') as string) || 'pending';
    const file = formData.get('file') as File | null;

    if (!tanggal || !kegiatan) {
      return NextResponse.json(
        { success: false, message: 'Tanggal dan kegiatan wajib diisi' },
        { status: 400 }
      );
    }

    let fileUrl: string | null = null;
    if (file) {
      // Simpan file ke /public/uploads
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const filename = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
      const filepath = path.join(UPLOAD_DIR, filename);
      await fs.writeFile(filepath, buffer);
      fileUrl = `/uploads/${filename}`;
    }

    await pool.query(
      `INSERT INTO logbook (siswa_id, tanggal, kegiatan, status_verifikasi, file_url)
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, tanggal, kegiatan, status_verifikasi, fileUrl]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('POST logbook error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
*/