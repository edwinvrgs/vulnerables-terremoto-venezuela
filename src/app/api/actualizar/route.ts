import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "La actualización de casos no está disponible en este momento" },
    { status: 503 },
  );
}

export async function PATCH() {
  return NextResponse.json(
    { error: "La actualización de casos no está disponible en este momento" },
    { status: 503 },
  );
}
