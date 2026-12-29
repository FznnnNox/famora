import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { text, target = "en" } = await req.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Teks tidak valid." },
        { status: 400 },
      );
    }

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
      target,
    )}&dt=t&q=${encodeURIComponent(text)}`;

    const res = await fetch(url);
    if (!res.ok) {
      return NextResponse.json(
        { error: "Gagal menerjemahkan teks." },
        { status: 502 },
      );
    }

    const data = await res.json();
    const translated = Array.isArray(data?.[0])
      ? data[0].map((item: [string]) => item[0]).join("")
      : text;

    return NextResponse.json({ translated });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menerjemahkan." },
      { status: 500 },
    );
  }
}