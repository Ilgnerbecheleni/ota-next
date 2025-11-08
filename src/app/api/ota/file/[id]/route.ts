import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { filePath } from "../../../../../../lib/ota";
import fs from "fs";

export const runtime = "nodejs";




export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }   // 👈 params é Promise
) {
  const { id } = await ctx.params;           // 👈 precisa await
  const fw = await prisma.firmware.findUnique({ where: { id } });
  if (!fw) return new NextResponse("Not found", { status: 404 });

  const p = filePath(fw.id, fw.fileName);
  if (!fs.existsSync(p)) return new NextResponse("File missing", { status: 404 });

  const stat = fs.statSync(p);
  const stream = fs.createReadStream(p);

  return new NextResponse(stream as any, {
    headers: {
      "Content-Type": fw.mime,
      "Content-Length": String(stat.size),
      "Content-Disposition": `attachment; filename="${fw.fileName}"`,
      "Cache-Control": "public, max-age=60",
    },
  });
}
