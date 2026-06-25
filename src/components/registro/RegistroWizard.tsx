"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { FormProvider, useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile } from "@marsidev/react-turnstile";
import {
  defaultRegistro,
  registroSchema,
  type RegistroForm,
} from "@/lib/schemas";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { enviarReporte, flushPendingSubmissions } from "@/lib/submit";
import { PasoReportero } from "./PasoReportero";
import { PasoVictima } from "./PasoVictima";
import { PasoUbicacion } from "./PasoUbicacion";
import { PasoSituacion } from "./PasoSituacion";
import { PasoGrupo } from "./PasoGrupo";
import { PasoResumen } from "./PasoResumen";
import { Confirmacion } from "./Confirmacion";

type PasoDef = {
  id: string;
  titulo: string;
  campos: (keyof RegistroForm)[];
  Componente: () => ReactNode;
};

const PASOS: PasoDef[] = [
  { id: "reportero", titulo: "¿Quién reporta?", campos: ["reporter"], Componente: PasoReportero },
  { id: "victima", titulo: "Víctima principal", campos: ["victima"], Componente: PasoVictima },
  { id: "ubicacion", titulo: "Ubicación", campos: ["ubicacion"], Componente: PasoUbicacion },
  { id: "situacion", titulo: "Situación actual", campos: ["situacion"], Componente: PasoSituacion },
  { id: "grupo", titulo: "Grupo familiar", campos: ["grupo"], Componente: PasoGrupo },
  { id: "resumen", titulo: "Revisar y enviar", campos: [], Componente: PasoResumen },
];

export function RegistroWizard() {
  const methods = useForm<RegistroForm>({
    resolver: zodResolver(registroSchema),
    defaultValues: defaultRegistro,
    mode: "onTouched",
  });

  const [paso, setPaso] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    numeroCaso: string;
    offline: boolean;
  } | null>(null);
  const [online, setOnline] = useState(true);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const captchaReady = !turnstileSiteKey || !!captchaToken;

  // Restore an in-progress draft on first load.
  useEffect(() => {
    const d = loadDraft<RegistroForm>();
    if (d) methods.reset(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save the draft to the device on every change.
  useEffect(() => {
    // React Compiler can't memoize watch(); this subscription is intentional.
    // eslint-disable-next-line react-hooks/incompatible-library
    const sub = methods.watch((values) => saveDraft(values));
    return () => sub.unsubscribe();
  }, [methods]);

  // Track connectivity; flush any queued reports when the connection returns.
  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => {
      setOnline(true);
      void flushPendingSubmissions();
    };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  function scrollTop() {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function siguiente() {
    const { campos } = PASOS[paso];
    const ok = campos.length === 0 ? true : await methods.trigger(campos);
    if (!ok) return;
    setPaso((p) => Math.min(p + 1, PASOS.length - 1));
    scrollTop();
  }

  function anterior() {
    setError(null);
    if (paso === PASOS.length - 1) setCaptchaToken(null);
    setPaso((p) => Math.max(p - 1, 0));
    scrollTop();
  }

  async function onSubmit(data: RegistroForm) {
    setEnviando(true);
    setError(null);
    try {
      const r = await enviarReporte(data, captchaToken ?? undefined);
      clearDraft();
      setResultado(r);
    } catch (e) {
      setCaptchaToken(null); // force fresh token after a failed attempt
      setError(
        e instanceof Error
          ? e.message
          : "No se pudo enviar el reporte. Intenta de nuevo.",
      );
    } finally {
      setEnviando(false);
    }
  }

  function onInvalid(errors: FieldErrors<RegistroForm>) {
    const orden: (keyof RegistroForm)[] = [
      "reporter",
      "victima",
      "ubicacion",
      "situacion",
      "grupo",
    ];
    const primera = orden.findIndex((k) => k in errors);
    if (primera >= 0) {
      setPaso(primera);
      scrollTop();
    }
    setError("Revisa los campos marcados antes de enviar.");
  }

  if (resultado) {
    return (
      <Confirmacion
        numeroCaso={resultado.numeroCaso}
        offline={resultado.offline}
      />
    );
  }

  const esUltimo = paso === PASOS.length - 1;
  const Paso = PASOS[paso].Componente;
  const progreso = Math.round(((paso + 1) / PASOS.length) * 100);

  return (
    <FormProvider {...methods}>
      <div ref={topRef} />

      {!online && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-media">
          Estás sin conexión. Tu reporte se guarda en este dispositivo y se
          enviará automáticamente cuando vuelva el internet.
        </div>
      )}

      <div className="mb-6">
        <div className="flex justify-between text-xs text-slate-500">
          <span>
            Paso {paso + 1} de {PASOS.length}
          </span>
          <span>{PASOS[paso].titulo}</span>
        </div>
        <div
          className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200"
          role="progressbar"
          aria-valuenow={progreso}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-brand-600 transition-all"
            style={{ width: `${progreso}%` }}
          />
        </div>
      </div>

      <form onSubmit={methods.handleSubmit(onSubmit, onInvalid)} noValidate>
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          {PASOS[paso].titulo}
        </h2>

        <Paso />

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-medium text-critica"
          >
            {error}
          </p>
        )}

        {esUltimo && turnstileSiteKey && (
          <div className="mt-6 flex justify-center">
            <Turnstile
              siteKey={turnstileSiteKey}
              onSuccess={setCaptchaToken}
              onError={() => setCaptchaToken(null)}
              onExpire={() => setCaptchaToken(null)}
            />
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={anterior}
            className={`min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${
              paso === 0 ? "invisible" : ""
            }`}
          >
            Atrás
          </button>

          {esUltimo ? (
            <button
              type="submit"
              disabled={enviando || !captchaReady}
              className="min-h-11 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {enviando ? "Enviando…" : "Enviar reporte"}
            </button>
          ) : (
            <button
              type="button"
              onClick={siguiente}
              className="min-h-11 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Siguiente
            </button>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
