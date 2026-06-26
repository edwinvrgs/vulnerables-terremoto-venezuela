import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "El registro en línea no está disponible en este momento" },
    { status: 503 },
  );
}
