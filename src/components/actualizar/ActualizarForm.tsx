"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Turnstile } from "@marsidev/react-turnstile";
import {
  CONDICION_VIVIENDA,
  DIAS_RESTANTES,
  DONDE_ESTA,
  NECESIDADES,
  labelFor,
} from "@/lib/constants";

type Fase = "buscar" | "editar" | "confirmado";

const ESTADO_LABELS: Record<string, string> = {
  pendiente: "Pendiente de revisión",
  asignado: "Asignado a coordinador",
  en_camino: "Ayuda en camino",
  atendido: "Atendido",
  cerrado: "Cerrado",
  duplicado: "Duplicado",
};

type DamnificadoCampos = {
  id?: string;
  telefono?: string;
  atrapado_escombros?: boolean;
  donde_esta?: string;
  nombre_refugio?: string;
  condicion_vivienda?: string;
  pct_dano?: number;
  dias_comida?: string;
  tiene_ropa?: boolean;
  tiene_agua?: boolean;
  tiene_electricidad?: boolean;
  necesidades?: string[];
  notas?: string;
};

export function ActualizarForm() {
  const params = useSearchParams();
  const idParam = params.get("id");

  const [fase, setFase] = useState<Fase>("buscar");
  const [buscando, setBuscando] = useState(false);
  const [buscarError, setBuscarError] = useState<string | null>(null);

  const [cedula, setCedula] = useState("");
  const [numeroCaso, setNumeroCaso] = useState("");
  const [estadoCaso, setEstadoCaso] = useState("");
  const [recordId, setRecordId] = useState<string | null>(null);

  const [campos, setCampos] = useState<DamnificadoCampos>({});
  const [enviando, setEnviando] = useState(false);
  const [enviarError, setEnviarError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const captchaReady = !turnstileSiteKey || !!captchaToken;

  useEffect(() => {
    if (!idParam) return;
    setBuscando(true);
    fetch(`/api/actualizar?id=${encodeURIComponent(idParam)}`)
      .then((r) => r.json() as Promise<{ caso?: Record<string, unknown>; error?: string }>)
      .then((data) => {
        if (data.error || !data.caso) {
          setBuscarError(data.error ?? "No se encontró el registro");
          return;
        }
        const c = data.caso;
        setEstadoCaso(String(c.estado_caso ?? ""));
        setNumeroCaso(String(c.numero_caso ?? ""));
        setRecordId(String(c.id ?? idParam));
        setCampos({
          telefono: String(c.telefono ?? ""),
          atrapado_escombros: Boolean(c.atrapado_escombros),
          donde_esta: String(c.donde_esta ?? ""),
          nombre_refugio: String(c.nombre_refugio ?? ""),
          condicion_vivienda: String(c.condicion_vivienda ?? ""),
          pct_dano: typeof c.pct_dano === "number" ? c.pct_dano : undefined,
          dias_comida: String(c.dias_comida ?? ""),
          tiene_ropa: Boolean(c.tiene_ropa),
          tiene_agua: Boolean(c.tiene_agua),
          tiene_electricidad: Boolean(c.tiene_electricidad),
          necesidades: Array.isArray(c.necesidades) ? (c.necesidades as string[]) : [],
          notas: String(c.notas ?? ""),
        });
        setFase("editar");
      })
      .catch(() => setBuscarError("No se pudo conectar con el servidor"))
      .finally(() => setBuscando(false));
  }, [idParam]);

  async function handleBuscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBuscando(true);
    setBuscarError(null);
    try {
      const resp = await fetch("/api/actualizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cedula: cedula.trim(), numeroCaso: numeroCaso.trim() }),
      });
      const data = (await resp.json()) as {
        caso?: Record<string, unknown>;
        error?: string;
      };
      if (!resp.ok) throw new Error(data.error ?? "Error al buscar");

      const c = data.caso!;
      setEstadoCaso(String(c.estado_caso ?? ""));
      setRecordId(String(c.id ?? ""));
      setCampos({
        telefono: String(c.telefono ?? ""),
        atrapado_escombros: Boolean(c.atrapado_escombros),
        donde_esta: String(c.donde_esta ?? ""),
        nombre_refugio: String(c.nombre_refugio ?? ""),
        condicion_vivienda: String(c.condicion_vivienda ?? ""),
        pct_dano: typeof c.pct_dano === "number" ? c.pct_dano : undefined,
        dias_comida: String(c.dias_comida ?? ""),
        tiene_ropa: Boolean(c.tiene_ropa),
        tiene_agua: Boolean(c.tiene_agua),
        tiene_electricidad: Boolean(c.tiene_electricidad),
        necesidades: Array.isArray(c.necesidades) ? (c.necesidades as string[]) : [],
        notas: String(c.notas ?? ""),
      });
      setFase("editar");
    } catch (err) {
      setBuscarError(err instanceof Error ? err.message : "Error al buscar");
    } finally {
      setBuscando(false);
    }
  }

  async function handleActualizar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setEnviarError(null);
    try {
      const updates = {
        telefono: campos.telefono || null,
        atrapado_escombros: campos.atrapado_escombros,
        donde_esta: campos.donde_esta,
        nombre_refugio: campos.nombre_refugio || null,
        condicion_vivienda: campos.condicion_vivienda || null,
        pct_dano: campos.pct_dano ?? null,
        dias_comida: campos.dias_comida || null,
        tiene_ropa: campos.tiene_ropa,
        tiene_agua: campos.tiene_agua,
        tiene_electricidad: campos.tiene_electricidad,
        necesidades: campos.necesidades,
        notas: campos.notas || null,
      };

      let resp: Response;
      const turnstileToken = captchaToken ?? "";
      if (recordId && idParam) {
        resp = await fetch("/api/actualizar", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: recordId, updates, turnstileToken }),
        });
      } else {
        resp = await fetch("/api/actualizar", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cedula: cedula.trim(), numeroCaso: numeroCaso.trim(), updates, turnstileToken }),
        });
      }
      const result = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok) throw new Error(result.error ?? "Error al actualizar");
      setFase("confirmado");
    } catch (err) {
      setEnviarError(err instanceof Error ? err.message : "Error al actualizar");
    } finally {
      setEnviando(false);
    }
  }

  function set(key: keyof DamnificadoCampos, value: unknown) {
    setCampos((prev) => ({ ...prev, [key]: value }));
  }

  if (buscando && fase === "buscar") {
    return <p className="text-sm text-slate-600">Buscando registro…</p>;
  }

  if (buscarError && fase === "buscar") {
    return (
      <div className="space-y-4">
        <p className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">{buscarError}</p>
        <Link href="/" className="text-sm font-medium text-brand-700 hover:underline">← Volver al inicio</Link>
      </div>
    );
  }

  if (fase === "confirmado") {
    return (
      <div className="space-y-5 text-center">
        <div className="text-5xl" aria-hidden="true">✅</div>
        <h2 className="text-2xl font-bold text-slate-900">¡Reporte actualizado!</h2>
        <p className="mx-auto max-w-md text-slate-600">
          Los coordinadores verán los cambios al revisar el registro.
        </p>
        {numeroCaso && (
          <div className="mx-auto max-w-sm rounded-xl border-2 border-brand-200 bg-brand-50 p-4">
            <p className="text-sm text-slate-600">Número de caso</p>
            <p className="text-2xl font-bold tracking-wide text-brand-800">{numeroCaso}</p>
          </div>
        )}
        <div className="flex justify-center pt-2">
          <Link
            href="/"
            className="min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  if (fase === "editar") {
    return (
      <form onSubmit={handleActualizar} className="space-y-6" noValidate>
        <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm">
          {numeroCaso && <p className="font-semibold text-brand-900">Caso {numeroCaso}</p>}
          <p className="mt-0.5 text-brand-700">
            Estado: {ESTADO_LABELS[estadoCaso] ?? estadoCaso}
          </p>
        </div>

        <p className="text-sm text-slate-600">
          Actualiza solo lo que haya cambiado. El nombre y la cédula no pueden modificarse aquí.
        </p>

        <fieldset className="space-y-4">
          <legend className="text-base font-bold text-slate-900">Contacto</legend>
          <div className="space-y-1.5">
            <label htmlFor="telefono" className="block text-sm font-medium text-slate-800">Teléfono</label>
            <input
              id="telefono"
              type="tel"
              value={campos.telefono ?? ""}
              onChange={(e) => set("telefono", e.target.value)}
              className="w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
            />
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-base font-bold text-slate-900">Situación actual</legend>

          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={campos.atrapado_escombros ?? false}
              onChange={(e) => set("atrapado_escombros", e.target.checked)}
              className="size-5 rounded"
            />
            <span className="font-medium text-red-700">Atrapado bajo escombros</span>
          </label>

          <div className="space-y-1.5">
            <label htmlFor="donde_esta" className="block text-sm font-medium text-slate-800">Dónde se encuentra</label>
            <select
              id="donde_esta"
              value={campos.donde_esta ?? ""}
              onChange={(e) => set("donde_esta", e.target.value)}
              className="w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
            >
              <option value="">Selecciona…</option>
              {DONDE_ESTA.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {campos.donde_esta === "refugio" && (
            <div className="space-y-1.5">
              <label htmlFor="nombre_refugio" className="block text-sm font-medium text-slate-800">Nombre del refugio</label>
              <input
                id="nombre_refugio"
                type="text"
                value={campos.nombre_refugio ?? ""}
                onChange={(e) => set("nombre_refugio", e.target.value)}
                className="w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="condicion_vivienda" className="block text-sm font-medium text-slate-800">Condición de la vivienda</label>
            <select
              id="condicion_vivienda"
              value={campos.condicion_vivienda ?? ""}
              onChange={(e) => set("condicion_vivienda", e.target.value)}
              className="w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
            >
              <option value="">Selecciona…</option>
              {CONDICION_VIVIENDA.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dias_comida" className="block text-sm font-medium text-slate-800">Días de comida disponibles</label>
            <select
              id="dias_comida"
              value={campos.dias_comida ?? ""}
              onChange={(e) => set("dias_comida", e.target.value)}
              className="w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2.5 text-base"
            >
              <option value="">Selecciona…</option>
              {DIAS_RESTANTES.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-800">Servicios disponibles</p>
            {(["tiene_agua", "tiene_electricidad", "tiene_ropa"] as const).map((k) => (
              <label key={k} className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={campos[k] ?? false}
                  onChange={(e) => set(k, e.target.checked)}
                  className="size-5 rounded"
                />
                <span>{k === "tiene_agua" ? "Agua potable" : k === "tiene_electricidad" ? "Electricidad" : "Ropa"}</span>
              </label>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-800">Necesidades urgentes</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {NECESIDADES.map((n) => (
                <label key={n.value} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={(campos.necesidades ?? []).includes(n.value)}
                    onChange={(e) => {
                      const prev = campos.necesidades ?? [];
                      set("necesidades", e.target.checked ? [...prev, n.value] : prev.filter((x) => x !== n.value));
                    }}
                    className="size-4 rounded"
                  />
                  <span>{n.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="notas" className="block text-sm font-medium text-slate-800">Notas adicionales</label>
            <textarea
              id="notas"
              rows={3}
              value={campos.notas ?? ""}
              onChange={(e) => set("notas", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base"
            />
          </div>
        </fieldset>

        {enviarError && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
            {enviarError}
          </p>
        )}

        {turnstileSiteKey && (
          <div className="flex justify-center">
            <Turnstile
              siteKey={turnstileSiteKey}
              onSuccess={setCaptchaToken}
              onError={() => setCaptchaToken(null)}
              onExpire={() => setCaptchaToken(null)}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => { setFase("buscar"); setEnviarError(null); setCaptchaToken(null); }}
            className="min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Atrás
          </button>
          <button
            type="submit"
            disabled={enviando || !captchaReady}
            className="min-h-11 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {enviando ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
    );
  }

  // Fase "buscar"
  return (
    <form onSubmit={handleBuscar} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="cedula" className="block text-sm font-medium text-slate-800">
          Cédula <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <input
          id="cedula"
          type="text"
          value={cedula}
          onChange={(e) => setCedula(e.target.value)}
          required
          placeholder="V12345678"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base min-h-11 focus:border-brand-500"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="numero_caso" className="block text-sm font-medium text-slate-800">
          Número de caso <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <input
          id="numero_caso"
          type="text"
          value={numeroCaso}
          onChange={(e) => setNumeroCaso(e.target.value)}
          required
          placeholder="VEN-2026-XXXXXXXX"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base min-h-11 focus:border-brand-500"
        />
        <p className="text-xs text-slate-500">
          Está en la pantalla de confirmación que viste al enviar tu reporte.
        </p>
      </div>

      {buscarError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
          {buscarError}
        </p>
      )}

      <button
        type="submit"
        disabled={buscando || !cedula.trim() || !numeroCaso.trim()}
        className="w-full min-h-11 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {buscando ? "Buscando…" : "Buscar mi caso"}
      </button>
    </form>
  );
}
