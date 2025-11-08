import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { ensureStorage, filePath, guessMime, sha256OfBuffer } from "../../../../lib/ota";

export const runtime = "nodejs"; // necessário para fs

export async function POST(req: Request) {
  try {
    const form = await req.formData();

    const version = String(form.get("version") || "").trim();
    const channel = String(form.get("channel") || "stable").trim();
    const model = String(form.get("model") || "esp32").trim();
    const required = String(form.get("required") || "false") === "true";
    const notes = String(form.get("notes") || "").trim();

    const file = form.get("file") as unknown as File | null;
    if (!file) return NextResponse.json({ error: "Arquivo ausente" }, { status: 400 });
    if (!version) return NextResponse.json({ error: "Version é obrigatória" }, { status: 400 });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const sha256 = sha256OfBuffer(buffer);
    const size = buffer.length;
    const mime = guessMime(file.name);

    // cria linha para obter id
    const row = await prisma.firmware.create({
      data: {
        version,
        channel,
        model,
        required,
        notes,
        fileName: file.name,
        fileSize: size,
        sha256,
        mime,
      },
    });

    ensureStorage();
    const full = filePath(row.id, file.name);
    await import("fs/promises").then(fs => fs.writeFile(full, buffer));

    const base = process.env.OTA_BASE_URL || "http://localhost:3000";
    const url = `${base}/api/ota/file/${row.id}`;

    return NextResponse.json({
      ok: true,
      id: row.id,
      version,
      channel,
      model,
      size,
      sha256,
      url,
    });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e?.message || "Erro ao salvar firmware" }, { status: 500 });
  }
}

export async function GET() {
  // lista últimas 20 versões
  const list = await prisma.firmware.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json(list);
}
