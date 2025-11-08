// app/api/ota/check/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { compareVersions, validate } from "compare-versions"; // compare(a,b) -> -1/0/1

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const model = url.searchParams.get("model") || "esp32";
  const channel = url.searchParams.get("channel") || "stable";
  const current = url.searchParams.get("current") || "0.0.0";

  const all = await prisma.firmware.findMany({
    where: { model, channel },
    // não ordene por data aqui; vamos ordenar por versão abaixo
  });

  // mantenha só versões > current (semver), depois escolha a MAIOR
// mantenha só versões > current (semver), depois escolha a MAIOR
  const newer = all
  .filter(fw => validate(fw.version) && compareVersions(fw.version, current) === 1) // fw.version > current
  .sort((a, b) => compareVersions(b.version, a.version)); // desc por versão // desc por versão

  const chosen = newer[0] || null;

  if (!chosen) {
    return NextResponse.json({ update: false, version: current });
  }

  // monte a URL do arquivo (garanta OTA_BASE_URL acessível pelo ESP)
  const base = process.env.OTA_BASE_URL?.replace(/\/+$/, "") || "";
  const urlFile = `${base}/api/ota/file/${chosen.id}`;

  return NextResponse.json({
    update: true,
    version: chosen.version,
    url: urlFile,
    size: chosen.fileSize,
    sha256: chosen.sha256,
    required: !!chosen.required,
    notes: chosen.notes || ""
  });
}
