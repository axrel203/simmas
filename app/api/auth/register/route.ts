// app/api/auth/register/route.ts
import { NextResponse } from "next/server";
import pool from "@/lib/db";

import { hashPassword } from "@/lib/auth"; 

export async function POST(req: Request) {
  try {
    const { name, email, password, role } = await req.json();
    const hashedPassword = hashPassword(password);

    await pool.query(
      `INSERT INTO "users" (name, email, password, role)
       VALUES ($1, $2, $3, $4)`,
      [name, email, hashedPassword, role]
    );

    return NextResponse.json({ success: true, message: "User created" });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Error creating user" }, { status: 500 });
  }
}
