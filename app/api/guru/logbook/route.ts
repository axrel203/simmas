    import { NextResponse } from "next/server";
    import pool from "@/lib/db";

    /**
     * GET: ambil semua jurnal untuk guru (dengan filter opsional)
     * Mengembalikan kolom file yang sudah dinormalisasi agar bisa langsung digunakan di frontend.
     */
    export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const status = searchParams.get("status");
        const bulan = searchParams.get("bulan");
        const tahun = searchParams.get("tahun");
        const siswaId = searchParams.get("siswaId");
        const q = searchParams.get("q");
        const limit = parseInt(searchParams.get("limit") || "10", 10);
        const page = parseInt(searchParams.get("page") || "1", 10);
        const offset = (page - 1) * limit;

        // ambil kolom penting eksplisit agar jelas apa yang dikirim
        let query = `
        SELECT 
            l.id,
            l.tanggal,
            l.kegiatan,
            l.kendala,
            l.file,
            l.status_verifikasi,
            l.catatan_guru,
            m.id AS magang_id,
            s.id AS siswa_id,
            s.nama AS nama_siswa,
            u.email AS email_siswa
        FROM logbook l
        LEFT JOIN magang m ON l.magang_id = m.id
        LEFT JOIN siswa s ON m.siswa_id = s.id
        LEFT JOIN users u ON s.user_id = u.id
        WHERE 1=1
        `;

        const values: any[] = [];

        if (status && status !== "all") {
        values.push(status);
        query += ` AND l.status_verifikasi = $${values.length}`;
        }
        if (bulan && bulan !== "0") {
        values.push(bulan);
        query += ` AND EXTRACT(MONTH FROM l.tanggal) = $${values.length}`;
        }
        if (tahun && tahun !== "0") {
        values.push(tahun);
        query += ` AND EXTRACT(YEAR FROM l.tanggal) = $${values.length}`;
        }
        if (siswaId) {
        values.push(siswaId);
        query += ` AND s.id = $${values.length}`;
        }
        if (q) {
        values.push(`%${q}%`);
        query += ` AND (
            LOWER(s.nama) LIKE LOWER($${values.length})
            OR LOWER(l.kegiatan) LIKE LOWER($${values.length})
            OR LOWER(l.kendala) LIKE LOWER($${values.length})
        )`;
        }

        /*query += " ORDER BY l.tanggal DESC";*/
        query += ` ORDER BY l.tanggal DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
        values.push(limit, offset);


        const result = await pool.query(query, values);

        // Normalisasi field file supaya frontend mudah pakai
        const rows = result.rows.map((r: any) => {
        const fileVal: string | null = r.file ?? null;
        let normalized: string | null = null;

        if (fileVal) {
            const trimmed = String(fileVal).trim();
            if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            normalized = trimmed;
            } else if (trimmed.startsWith("/")) {
            // sudah path absolut relatif root, pakai apa adanya
            normalized = trimmed;
            } else {
            // dianggap nama file, prefix ke /uploads/
            normalized = `/uploads/${trimmed}`;
            }
        }

        let status = r.status_verifikasi;
        if (status === 'pending') status = 'menunggu';

        return {
            ...r,
            file: normalized,
            status_verifikasi: status,
        };
        });

        return NextResponse.json({ success: true, data: rows });
    } catch (err: any) {
        console.error("GET /api/guru/logbook error:", err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
    }

    /**
     * PUT: verifikasi jurnal (set status dan catatan_guru)
     */
    export async function PUT(req: Request) {
    try {
        const body = await req.json();
        const { id, status, catatan } = body;

        if (!id || !status) {
        return NextResponse.json(
            { success: false, message: "ID dan status wajib diisi" },
            { status: 400 }
        );
        }

        const result = await pool.query(
        `UPDATE logbook 
        SET status_verifikasi = $1, catatan_guru = $2, updated_at = NOW()
        WHERE id = $3
        RETURNING *`,
        [status, catatan || null, id]
        );

        return NextResponse.json({ success: true, data: result.rows[0] });
    } catch (err: any) {
        console.error("PUT /api/guru/logbook error:", err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
    }