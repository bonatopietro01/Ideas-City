// Fase idee con Claude: disattivata in questa versione (D10, contratto P1 §4). Le idee si stimano in locale
// (src/lib/idee-locali.ts). Nessun import dell'SDK.
import { NextResponse } from "next/server";
import type { CodiceErrore } from "@/lib/progetto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST() {
  return NextResponse.json(
    { errore: "Disattivato in questa versione: l'app non usa Claude.", codice: "ai-disattivata" satisfies CodiceErrore },
    { status: 410 },
  );
}
