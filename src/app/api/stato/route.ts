import { NextResponse } from "next/server";
import { aiDisponibile } from "@/lib/ai";
import { statoGraphify } from "@/lib/server/graphify";
import { cartelleLocaliAbilitate } from "@/lib/server/locale";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const locale = cartelleLocaliAbilitate(req, "GET");
  // Graphify si interroga solo se le cartelle locali sono abilitate (nessun processo avviato altrimenti).
  const graphify = locale.ok ? await statoGraphify() : { disponibile: false, motivo: locale.motivo };
  return NextResponse.json({ ai: aiDisponibile(), cartelleLocali: locale.ok, graphify });
}
