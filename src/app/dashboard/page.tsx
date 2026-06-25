import type { Metadata } from "next";
import Link from "next/link";
import { DashboardAccess } from "@/components/dashboard/DashboardAccess";
import { DashboardOperativo } from "@/components/dashboard/DashboardOperativo";
import { createClient } from "@/lib/supabase/server";
import type { SolicitudCoordinador } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Panel de coordinación",
  description:
    "Solicita acceso o ingresa al panel operativo para coordinar ayuda a víctimas del terremoto.",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const hasSupabaseEnv =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const supabase = hasSupabaseEnv ? await createClient() : null;
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } };

  let aprobado = false;
  let solicitud: SolicitudCoordinador | null = null;

  if (user?.email && supabase) {
    const [{ data: approved }, { data: solicitudRows }] = await Promise.all([
      supabase.rpc("es_coordinador_aprobado"),
      supabase
        .from("solicitudes_coordinador")
        .select("*")
        .eq("email", user.email.toLowerCase())
        .order("created_at", { ascending: false })
        .limit(1),
    ]);
    aprobado = approved === true;
    solicitud = ((solicitudRows ?? [])[0] ?? null) as SolicitudCoordinador | null;
  }

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="text-sm font-medium text-brand-700 hover:underline">
            ← Inicio
          </Link>
          <span className="text-sm font-bold text-brand-800">
            Panel de coordinación
          </span>
        </div>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <section className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Rescate y ayuda
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Dashboard de coordinadores
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Superficie pública para solicitar acceso y panel privado para
            priorizar casos, revisar detalles, cambiar estados y registrar notas
            internas. En v1, todo coordinador aprobado puede ver todos los casos.
          </p>
        </section>

        {!user && <DashboardAccess />}

        {user && !aprobado && (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Sesión iniciada como <strong>{user.email}</strong>. Tu acceso
              operativo todavía no está aprobado por un superadministrador.
            </div>
            <DashboardAccess
              emailInicial={user.email ?? ""}
              estadoSolicitud={solicitud?.estado}
            />
          </div>
        )}

        {user && aprobado && <DashboardOperativo />}
      </main>
    </>
  );
}
