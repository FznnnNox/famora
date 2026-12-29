import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Konfigurasi NEXT_PUBLIC_SUPABASE_URL atau API Key belum terbaca di .env.local." },
        { status: 500 }
      );
    }

    const { email, token, action } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email wajib diisi." },
        { status: 400 }
      );
    }

    const tempClient = createSupabaseClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    if (action === "resend") {
      const { error } = await tempClient.auth.resend({
        type: "signup",
        email: String(email).trim().toLowerCase(),
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: "Kode OTP baru telah dikirim.",
      });
    }

    const cleanToken = String(token || "").replace(/\D/g, "").trim();
    if (cleanToken.length < 6) {
      return NextResponse.json(
        { error: "Kode OTP tidak lengkap." },
        { status: 400 }
      );
    }

    const { error } = await tempClient.auth.verifyOtp({
      email: String(email).trim().toLowerCase(),
      token: cleanToken,
      type: "signup",
    });

    if (error) {
      return NextResponse.json(
        { error: "Kode OTP salah atau sudah kedaluwarsa." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Email berhasil diverifikasi!",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}