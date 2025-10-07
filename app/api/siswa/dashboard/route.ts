import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getTokenFromRequest, verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    const user = verifyToken(token!);
    
    if (!user || user.role !== 'siswa') {
      return NextResponse.json({ success: false }, { status: 403 });
    }

    // Get siswa ID
    const siswaResult = await pool.query('SELECT id FROM siswa WHERE user_id = $1', [user.id]);
    
    if (siswaResult.rows.length === 0) {
      return NextResponse.json({ success: false, message: 'Data siswa tidak ditemukan' }, { status: 404 });
    }
    
    const siswaId = siswaResult.rows[0].id;

    // Get magang data
    const magangResult = await pool.query(
      `SELECT 
        m.id,
        m.status,
        m.tanggal_mulai,
        m.tanggal_selesai,
        m.nilai_akhir,
        d.nama_perusahaan,
        d.alamat as alamat_perusahaan,
        d.penanggung_jawab,
        g.nama as guru_nama
      FROM magang m
      LEFT JOIN dudi d ON m.dudi_id = d.id
      LEFT JOIN guru g ON m.guru_id = g.id
      WHERE m.siswa_id = $1
      ORDER BY m.created_at DESC
      LIMIT 1`,
      [siswaId]
    );

    // Debug: Check total DUDI in database
    const totalDudiResult = await pool.query('SELECT COUNT(*) as count FROM dudi');
    const activeDudiResult = await pool.query('SELECT COUNT(*) as count FROM dudi WHERE status = $1', ['aktif']);
    console.log('Total DUDI in database:', totalDudiResult.rows[0].count);
    console.log('Active DUDI in database:', activeDudiResult.rows[0].count);

    // Get available DUDI data
    console.log('Fetching DUDI for siswa ID:', siswaId);
    const dudiResult = await pool.query(
      `SELECT 
        d.*,
        CASE WHEN m.id IS NOT NULL THEN true ELSE false END as sudah_daftar,
        m.status as status_pendaftaran,
        COALESCE(d.kuota_magang, 10) as kuota_magang,
        COALESCE(d.kuota_magang, 10) - COUNT(CASE WHEN m2.status IN ('berlangsung', 'diterima') THEN m2.id END) as slot_tersisa
      FROM dudi d
      LEFT JOIN magang m ON d.id = m.dudi_id AND m.siswa_id = $1
      LEFT JOIN magang m2 ON d.id = m2.dudi_id
      WHERE d.status = 'aktif'
      GROUP BY d.id, m.id, m.status
      ORDER BY d.created_at DESC
      LIMIT 6`,
      [siswaId]
    );
    console.log('DUDI query result:', dudiResult.rows.length, 'rows');
    console.log('DUDI data:', dudiResult.rows);

    // Get logbook stats
    let logbookStats = {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
      lastEntry: null as any
    };

    if (magangResult.rows.length > 0) {
      const magangId = magangResult.rows[0].id;
      
      try {
        const logbookStatsResult = await pool.query(
          `SELECT 
            COUNT(*) as total,
            COUNT(CASE WHEN status_verifikasi = 'pending' THEN 1 END) as pending,
            COUNT(CASE WHEN status_verifikasi = 'disetujui' THEN 1 END) as approved,
            COUNT(CASE WHEN status_verifikasi = 'ditolak' THEN 1 END) as rejected
          FROM logbook 
          WHERE magang_id = $1`,
          [magangId]
        );

        const lastEntryResult = await pool.query(
          `SELECT tanggal, kegiatan, status_verifikasi
           FROM logbook 
           WHERE magang_id = $1 
           ORDER BY tanggal DESC 
           LIMIT 1`,
          [magangId]
        );

        if (logbookStatsResult.rows.length > 0) {
          const stats = logbookStatsResult.rows[0];
          logbookStats = {
            total: parseInt(stats.total),
            pending: parseInt(stats.pending),
            approved: parseInt(stats.approved),
            rejected: parseInt(stats.rejected),
            lastEntry: lastEntryResult.rows.length > 0 ? lastEntryResult.rows[0] : null
          };
        }
      } catch (logbookError) {
        console.error('Error fetching logbook stats:', logbookError);
        // Keep default values if there's an error
      }
    }

    const responseData = {
      success: true,
      data: {
        magang: magangResult.rows.length > 0 ? magangResult.rows[0] : null,
        dudi: dudiResult.rows,
        logbook: logbookStats
      }
    };
    
    console.log('Dashboard response data:', JSON.stringify(responseData, null, 2));
    
    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Get siswa dashboard data error:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
