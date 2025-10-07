import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getTokenFromRequest, verifyToken } from '@/lib/auth';
import { promises as fs } from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

// ========== GET /api/siswa/logbook/[id] ==========
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = getTokenFromRequest(request);
    const user = token ? verifyToken(token) : null;

    if (!user || user.role !== 'siswa') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const logbookId = parseInt(resolvedParams.id);

    // Get logbook entry with user verification
    const result = await pool.query(
      `SELECT l.*, m.siswa_id 
       FROM logbook l
       JOIN magang m ON l.magang_id = m.id
       JOIN siswa s ON m.siswa_id = s.id
       WHERE l.id = $1 AND s.user_id = $2`,
      [logbookId, user.id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Logbook entry not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    console.error('GET logbook detail error:', err);
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : 'Server error',
      },
      { status: 500 }
    );
  }
}

// ========== PUT /api/siswa/logbook/[id] ==========
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = getTokenFromRequest(request);
    const user = token ? verifyToken(token) : null;

    if (!user || user.role !== 'siswa') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const logbookId = parseInt(resolvedParams.id);

    // Check if logbook belongs to this user
    const checkResult = await pool.query(
      `SELECT l.*, m.siswa_id 
       FROM logbook l
       JOIN magang m ON l.magang_id = m.id
       JOIN siswa s ON m.siswa_id = s.id
       WHERE l.id = $1 AND s.user_id = $2`,
      [logbookId, user.id]
    );

    if (checkResult.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Logbook entry not found or unauthorized' },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const tanggal = formData.get('tanggal') as string;
    const kegiatan = formData.get('kegiatan') as string;
    const kendala = formData.get('kendala') as string;
    const file = formData.get('file') as File | null;

    if (!tanggal || !kegiatan) {
      return NextResponse.json(
        { success: false, message: 'Tanggal dan kegiatan wajib diisi' },
        { status: 400 }
      );
    }

    let fileUrl: string | null = checkResult.rows[0].file; // Keep existing file if no new file

    if (file) {
      // Delete old file if exists
      if (checkResult.rows[0].file) {
        try {
          const oldFilePath = path.join(process.cwd(), 'public', checkResult.rows[0].file);
          await fs.unlink(oldFilePath);
        } catch (err) {
          console.warn('Could not delete old file:', err);
        }
      }

      // Save new file
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const filename = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
      const filepath = path.join(UPLOAD_DIR, filename);
      await fs.writeFile(filepath, buffer);
      fileUrl = `/uploads/${filename}`;
    }

    // Update logbook entry
    const updateResult = await pool.query(
      `UPDATE logbook 
       SET tanggal = $1, kegiatan = $2, kendala = $3, file = $4, 
           status_verifikasi = 'pending', catatan_guru = NULL
       WHERE id = $5
       RETURNING *`,
      [tanggal, kegiatan, kendala || null, fileUrl, logbookId]
    );

    return NextResponse.json({
      success: true,
      data: updateResult.rows[0]
    });
  } catch (err) {
    console.error('PUT logbook error:', err);
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : 'Server error',
      },
      { status: 500 }
    );
  }
}

// ========== DELETE /api/siswa/logbook/[id] ==========
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = getTokenFromRequest(request);
    const user = token ? verifyToken(token) : null;

    if (!user || user.role !== 'siswa') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const logbookId = parseInt(resolvedParams.id);

    // Check if logbook belongs to this user
    const checkResult = await pool.query(
      `SELECT l.*, m.siswa_id 
       FROM logbook l
       JOIN magang m ON l.magang_id = m.id
       JOIN siswa s ON m.siswa_id = s.id
       WHERE l.id = $1 AND s.user_id = $2`,
      [logbookId, user.id]
    );

    if (checkResult.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Logbook entry not found or unauthorized' },
        { status: 404 }
      );
    }

    // Delete associated file if exists
    if (checkResult.rows[0].file) {
      try {
        const filePath = path.join(process.cwd(), 'public', checkResult.rows[0].file);
        await fs.unlink(filePath);
      } catch (err) {
        console.warn('Could not delete file:', err);
      }
    }

    // Delete logbook entry
    await pool.query('DELETE FROM logbook WHERE id = $1', [logbookId]);

    return NextResponse.json({
      success: true,
      message: 'Logbook entry deleted successfully'
    });
  } catch (err) {
    console.error('DELETE logbook error:', err);
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : 'Server error',
      },
      { status: 500 }
    );
  }
}
