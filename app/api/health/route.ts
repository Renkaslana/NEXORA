import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const systemName = process.env.NEXT_PUBLIC_BRAND_NAME || "SPECO";

/**
 * Health check yang benar-benar menyentuh database Supabase.
 * Dipakai monitoring eksternal sekaligus jadi bukti aktivitas database.
 */
export async function GET() {
  if (!supabase) {
    return NextResponse.json(
      {
        success: false,
        status_code: 503,
        message: "Kredensial Supabase belum dikonfigurasi di server.",
        meta: { system_name: systemName, timestamp: new Date().toISOString() },
      },
      { status: 503 }
    );
  }

  try {
    const { data, error } = await supabase.rpc("speco_ping");
    if (error) throw error;

    return NextResponse.json({
      success: true,
      status_code: 200,
      message: "Supabase aktif dan merespons query database.",
      data: { ping: data },
      meta: { system_name: systemName, timestamp: new Date().toISOString() },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        success: false,
        status_code: 503,
        message: `Supabase tidak merespons: ${detail}`,
        meta: { system_name: systemName, timestamp: new Date().toISOString() },
      },
      { status: 503 }
    );
  }
}
