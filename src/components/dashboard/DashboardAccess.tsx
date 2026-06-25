"use client";

import { useState, type FormEvent } from "react";

type SolicitudEstado = "idle" | "loading" | "ok" | "error";

export function DashboardAccess({
  emailInicial = "",
  estadoSolicitud,
}: {
  emailInicial?: string;
  estadoSolicitud?: "pendiente" | "aprobada" | "rechazada";
}) {
  const [estado, setEstado] = useState<SolicitudEstado>("idle");
  const [loginEstado, setLoginEstado] = useState<SolicitudEstado>("idle");
  const [mensaje, setMensaje] = useState("");
  const [email, setEmail] = useState(emailInicial);

  async function solicitarAcceso(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEstado("loading");
    setMensaje("");
    const form = new FormData(e.currentTarget);
    const resp = await fetch("/api/dashboard/request-access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form)),
    });
    const data = (await resp.json()) as { error?: string };
    if (!resp.ok) {
      setEstado("error");
      setMensaje(data.error ?? "No se pudo enviar la solicitud");
      return;
    }
    setEstado("ok");
    setMensaje("Solicitud enviada. Un superadministrador revisará tu acceso.");
  }

  async function enviarLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginEstado("loading");
    setMensaje("");
    const resp = await fetch("/api/dashboard/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = (await resp.json()) as { error?: string };
    if (!resp.ok) {
      setLoginEstado("error");
      setMensaje(data.error ?? "No se pudo enviar el enlace");
      return;
    }
    setLoginEstado("ok");
    setMensaje("Revisa tu correo. Te enviamos un enlace de ingreso.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
          Acceso coordinado
        </p>
        <h2 className="mt-2 text-2xl font-bold text-slate-900">
          Solicita acceso como coordinador o rescatista
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          El panel operativo contiene datos personales y ubicaciones exactas. Por
          seguridad, cada acceso debe ser aprobado manualmente por un
          superadministrador.
        </p>

        {estadoSolicitud && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Estado actual de tu solicitud:{" "}
            <strong className="capitalize">{estadoSolicitud}</strong>.
          </div>
        )}

        <form onSubmit={solicitarAcceso} className="mt-5 grid gap-3">
          <input
            name="nombre"
            required
            placeholder="Nombre y apellido"
            className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
          />
          <input
            name="organizacion"
            placeholder="Organización o grupo comunitario"
            className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
          />
          <input
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo@ejemplo.com"
            className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
          />
          <input
            name="telefono"
            type="tel"
            placeholder="Teléfono"
            className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
          />
          <textarea
            name="mensaje"
            rows={3}
            placeholder="Describe tu rol, zona de trabajo o institución"
            className="rounded-lg border border-slate-300 px-3 py-2.5 text-base"
          />
          <button
            type="submit"
            disabled={estado === "loading"}
            className="min-h-11 rounded-lg bg-brand-600 px-4 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {estado === "loading" ? "Enviando..." : "Solicitar acceso"}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Ya tengo acceso</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Ingresa con el mismo correo aprobado. Recibirás un enlace seguro de
          Supabase para abrir el panel.
        </p>
        <form onSubmit={enviarLogin} className="mt-5 grid gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo aprobado"
            className="min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
          />
          <button
            type="submit"
            disabled={loginEstado === "loading"}
            className="min-h-11 rounded-lg border border-brand-300 px-4 py-2.5 font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
          >
            {loginEstado === "loading" ? "Enviando..." : "Enviar enlace de ingreso"}
          </button>
        </form>

        {mensaje && (
          <p
            role="status"
            className={`mt-4 rounded-lg px-4 py-3 text-sm ${
              estado === "error" || loginEstado === "error"
                ? "bg-red-50 text-red-700"
                : "bg-brand-50 text-brand-800"
            }`}
          >
            {mensaje}
          </p>
        )}
      </section>
    </div>
  );
}
