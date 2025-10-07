import "dotenv/config";
import pool from "../lib/db";

async function testDB() {
  try {
    const res = await pool.query("SELECT NOW()");
    console.log("✅ Database connected:", res.rows[0]);
  } catch (err) {
    console.error("❌ DB Error:", err);
  } finally {
    await pool.end();
  }
}

testDB();
