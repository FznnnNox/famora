import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";

function generateFamilyCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FAM-${code}`;
}

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        {
          error:
            "Konfigurasi SUPABASE_SERVICE_ROLE_KEY belum dipasang di .env.local.",
        },
        { status: 500 }
      );
    }

    const supabase = await createServerClient();
    const {
      data: { user: requester },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !requester) {
      return NextResponse.json(
        { error: "Sesi login tidak ditemukan." },
        { status: 401 }
      );
    }

    const { data: requesterProfile } = await supabase
      .from("profiles")
      .select("role, family_id")
      .eq("id", requester.id)
      .single();

    if (requesterProfile?.role !== "admin") {
      return NextResponse.json(
        { error: "Akses ditolak. Hanya admin yang dapat menambahkan akun." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const rawUsername = String(body.username || "").trim().toLowerCase();
    const username = rawUsername.replace(/^@+/, "").replace(/[^a-z0-9._]/g, "");
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role: "user" | "admin" = body.role === "admin" ? "admin" : "user";

    if (!fullName || !username || !email || !password) {
      return NextResponse.json(
        { error: "Semua kolom wajib diisi." },
        { status: 400 }
      );
    }

    if (username.length < 3) {
      return NextResponse.json(
        { error: "Username minimal 3 karakter." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password minimal 6 karakter." },
        { status: 400 }
      );
    }

    const admin = createAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: existingUsername } = await admin
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (existingUsername) {
      return NextResponse.json(
        { error: `Username @${username} sudah digunakan.` },
        { status: 409 }
      );
    }

    let targetFamilyId: string | null = requesterProfile.family_id || null;
    let createdNewFamily = false;

    if (role === "user") {
      if (!targetFamilyId) {
        const { data: newFamily, error: familyErr } = await admin
          .from("families")
          .insert({
            name: `Keluarga ${requester.email?.split("@")[0] || "Admin"}`,
            family_code: generateFamilyCode(),
            created_by: requester.id,
          })
          .select("id")
          .single();

        if (familyErr || !newFamily) {
          return NextResponse.json(
            {
              error: `Gagal membuat ID keluarga untuk admin: ${familyErr?.message || ""}`,
            },
            { status: 500 }
          );
        }

        targetFamilyId = newFamily.id;
        createdNewFamily = true;

        await admin
          .from("profiles")
          .update({ family_id: targetFamilyId })
          .eq("id", requester.id);
      }
    } else {
      const { data: newFamily, error: familyErr } = await admin
        .from("families")
        .insert({
          name: `Keluarga ${fullName}`,
          family_code: generateFamilyCode(),
          created_by: requester.id,
        })
        .select("id")
        .single();

      if (familyErr || !newFamily) {
        return NextResponse.json(
          { error: `Gagal membuat keluarga baru: ${familyErr?.message || ""}` },
          { status: 500 }
        );
      }

      targetFamilyId = newFamily.id;
      createdNewFamily = true;
    }

    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: false,
        user_metadata: {
          full_name: fullName,
          username,
          role,
          family_id: targetFamilyId,
        },
      });

    if (createError || !created.user) {
      if (createdNewFamily && role === "admin" && targetFamilyId) {
        await admin.from("families").delete().eq("id", targetFamilyId);
      }
      return NextResponse.json(
        { error: createError?.message || "Gagal membuat akun." },
        { status: 400 }
      );
    }

    const { error: profileError } = await admin.from("profiles").upsert({
      id: created.user.id,
      username,
      full_name: fullName,
      role,
      family_id: targetFamilyId,
    });

    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      if (createdNewFamily && role === "admin" && targetFamilyId) {
        await admin.from("families").delete().eq("id", targetFamilyId);
      }
      return NextResponse.json(
        { error: `Gagal menyimpan profil: ${profileError.message}` },
        { status: 500 }
      );
    }

    const { error: otpError } = await supabase.auth.resend({
      type: "signup",
      email,
    });

    if (otpError) {
      return NextResponse.json(
        {
          error: `Akun dibuat, tapi gagal mengirim OTP: ${otpError.message}`,
          requiresOtp: true,
          email,
          user: {
            id: created.user.id,
            username,
            fullName,
            email,
            role,
            familyId: targetFamilyId,
          },
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      requiresOtp: true,
      message: `Kode OTP telah dikirim ke ${email}.`,
      user: {
        id: created.user.id,
        username,
        fullName,
        email,
        role,
        familyId: targetFamilyId,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}