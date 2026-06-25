"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  FormProvider,
  useForm,
  useFormContext,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile } from "@marsidev/react-turnstile";
import Link from "next/link";
import {
  defaultRegistro,
  registroSchema,
  type RegistroForm,
} from "@/lib/schemas";
import {
  fieldError,
  inputClass,
  RadioCards,
  TextField,
  ToggleField,
} from "@/components/form/fields";
import { SEVERIDAD_LESION } from "@/lib/constants";
import { getDevicePosition, reverseGeocode } from "@/lib/geocoding";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { enviarReporte, flushPendingSubmissions } from "@/lib/submit";
import { subirFotoPersona } from "@/lib/desaparecidos";
import { BloqueMedico } from "./BloqueMedico";
import { PasoSituacion } from "./PasoSituacion";
import { Confirmacion } from "./Confirmacion";

/* -------------------------------------------------------------------------- */
/* Photo upload — compressed client-side, then pushed to Supabase Storage    */
/* -------------------------------------------------------------------------- */

function FotoField({
  preview,
  error,
  onChange,
}: {
  preview: string | null;
  error?: string;
  onChange: (file: File | null) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-800" htmlFor={id}>
        Foto de la persona
      </label>
      <label
        htmlFor={id}
        className="flex min-h-24 cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 hover:border-brand-400 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-200"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt="Vista previa de la foto cargada"
            className="h-14 w-14 rounded-lg object-cover"
          />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 16V4M12 4l-4 4M12 4l4 4" />
              <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
            </svg>
          </span>
        )}
        <span>
          <span className="block text-sm font-semibold text-brand-700">
            Cargar una foto
          </span>
          <span className="block text-xs text-slate-500">
            JPG o PNG · opcional pero muy útil
          </span>
        </span>
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-medium text-critica">
          {error}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* "Nombre y apellido" — single visible field, splits into two form fields    */
/* -------------------------------------------------------------------------- */

function NombreApellidoField() {
  const {
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useFormContext<RegistroForm>();
  const id = useId();
  const tocado = useRef(false);
  const nombre = useWatch({ control, name: "victima.primer_nombre" });
  const apellido = useWatch({ control, name: "victima.primer_apellido" });
  const [texto, setTexto] = useState(
    () => `${getValues("victima.primer_nombre")} ${getValues("victima.primer_apellido")}`.trim(),
  );

  useEffect(() => {
    if (!tocado.current) setTexto(`${nombre} ${apellido}`.trim());
  }, [nombre, apellido]);

  function handleChange(value: string) {
    tocado.current = true;
    setTexto(value);
    const partes = value.trim().split(/\s+/).filter(Boolean);
    const primero = partes[0] ?? "";
    const resto = partes.slice(1).join(" ") || primero;
    setValue("victima.primer_nombre", primero, { shouldValidate: true });
    setValue("victima.primer_apellido", resto, { shouldValidate: true });
  }

  const error =
    fieldError(errors, "victima.primer_nombre") ||
    fieldError(errors, "victima.primer_apellido");

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        Nombre y apellido <span className="text-critica" aria-hidden="true">*</span>
      </label>
      <input
        id={id}
        value={texto}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Ej. María Fernanda Rangel"
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={inputClass}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="text-sm font-medium text-critica">
          {error}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* "Persona inconsciente" — prominent checkbox that relaxes medical questions */
/* -------------------------------------------------------------------------- */

function InconscienteField() {
  const { register, control } = useFormContext<RegistroForm>();
  const inconsciente = useWatch({ control, name: "victima.inconsciente" });
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
        inconsciente ? "border-amber-400 bg-amber-50" : "border-slate-300 hover:border-slate-400"
      }`}
    >
      <input
        type="checkbox"
        className="mt-0.5 h-5 w-5 shrink-0 accent-amber-600"
        {...register("victima.inconsciente")}
      />
      <span>
        <span className="block text-sm font-semibold text-slate-800">
          La persona está inconsciente o no puede responder
        </span>
        <span className="block text-xs text-slate-500">
          Si la marcas, las preguntas sobre condiciones de salud y tratamiento
          quedan opcionales —no pasa nada si no las conoces.
        </span>
      </span>
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/* Optional GPS capture — faster than typing the address                      */
/* -------------------------------------------------------------------------- */

function UbicacionGps() {
  const { control, setValue, getValues } = useFormContext<RegistroForm>();
  const lat = useWatch({ control, name: "ubicacion.lat" });
  const lng = useWatch({ control, name: "ubicacion.lng" });
  const precision = useWatch({ control, name: "ubicacion.precision_gps" });
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const tienePos = typeof lat === "number" && typeof lng === "number";

  async function usarGps() {
    setCargando(true);
    setMensaje(null);
    try {
      const p = await getDevicePosition();
      setValue("ubicacion.lat", p.lat, { shouldDirty: true });
      setValue("ubicacion.lng", p.lng, { shouldDirty: true });
      setValue("ubicacion.precision_gps", Math.round(p.accuracy), { shouldDirty: true });
      setValue("ubicacion.origen_ubicacion", "gps", { shouldDirty: true });
      // If the address field is empty, fill it from a reverse lookup (best-effort).
      if (!getValues("ubicacion.direccion")?.trim()) {
        const dir = await reverseGeocode(p.lat, p.lng);
        if (dir) setValue("ubicacion.direccion", dir, { shouldValidate: true, shouldDirty: true });
      }
    } catch {
      setMensaje("No se pudo obtener tu ubicación. Revisa los permisos del GPS.");
    } finally {
      setCargando(false);
    }
  }

  function quitar() {
    setValue("ubicacion.lat", undefined, { shouldDirty: true });
    setValue("ubicacion.lng", undefined, { shouldDirty: true });
    setValue("ubicacion.precision_gps", undefined, { shouldDirty: true });
    setValue("ubicacion.origen_ubicacion", undefined, { shouldDirty: true });
  }

  return (
    <div className="space-y-2">
      {tienePos ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-brand-700">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span className="font-medium text-brand-900">
            Ubicación GPS guardada
            {typeof precision === "number" ? ` · ~${precision} m` : ""}
          </span>
          <button
            type="button"
            onClick={quitar}
            className="ml-auto text-xs font-semibold text-slate-500 underline hover:text-slate-700"
          >
            Quitar
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={usarGps}
          disabled={cargando}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 disabled:opacity-60"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {cargando ? "Obteniendo ubicación…" : "Usar mi ubicación GPS (opcional)"}
        </button>
      )}
      {mensaje && <p className="text-sm font-medium text-urgente">{mensaje}</p>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Injury block — ¿está herido? → severidad + atención médica                 */
/* -------------------------------------------------------------------------- */

function BloqueLesion() {
  const { control } = useFormContext<RegistroForm>();
  const herido = useWatch({ control, name: "victima.esta_herido" });
  return (
    <div className="space-y-4">
      <ToggleField name="victima.esta_herido" label="¿Está herido/a?" />
      {herido && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <RadioCards
            name="victima.severidad_lesion"
            label="Severidad de la lesión"
            options={SEVERIDAD_LESION}
            columns={3}
          />
          <ToggleField
            name="victima.recibio_atencion"
            label="¿Ha recibido atención médica?"
          />
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step header                                                                */
/* -------------------------------------------------------------------------- */

function PasoHeader({ paso }: { paso: number }) {
  const pasos = ["Sobre la persona", "Situación actual"];
  return (
    <div className="mb-5">
      <div className="flex items-center gap-2">
        {pasos.map((titulo, i) => {
          const activo = i === paso;
          const hecho = i < paso;
          return (
            <div key={titulo} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  activo
                    ? "bg-brand-700 text-white"
                    : hecho
                      ? "bg-brand-100 text-brand-700"
                      : "bg-slate-200 text-slate-500"
                }`}
              >
                {i + 1}
              </span>
              <span
                className={`text-sm font-medium ${activo ? "text-slate-900" : "text-slate-400"}`}
              >
                {titulo}
              </span>
              {i === 0 && <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main form                                                                  */
/* -------------------------------------------------------------------------- */

function ayerComoDatetimeLocal(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ReportarPersonaForm() {
  const methods = useForm<RegistroForm>({
    resolver: zodResolver(registroSchema),
    defaultValues: () => {
      const draft = loadDraft<RegistroForm>();
      const base = draft ?? defaultRegistro;
      // Pre-fill "sin contacto desde" with yesterday when it's still empty —
      // covers both fresh loads and older drafts saved before this default.
      return Promise.resolve({
        ...base,
        victima: {
          ...base.victima,
          sin_contacto_desde: base.victima?.sin_contacto_desde || ayerComoDatetimeLocal(),
        },
      });
    },
    mode: "onTouched",
  });
  const { register, formState } = methods;

  const [paso, setPaso] = useState(0);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoError, setFotoError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ numeroCaso: string; offline: boolean } | null>(null);
  const [online, setOnline] = useState(true);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const captchaReady = !turnstileSiteKey || !!captchaToken;

  useEffect(() => {
    // React Compiler can't memoize watch(); this subscription is intentional.
    // eslint-disable-next-line react-hooks/incompatible-library
    const sub = methods.watch((values) => saveDraft(values));
    return () => sub.unsubscribe();
  }, [methods]);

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

  function onFotoChange(file: File | null) {
    setFotoError(null);
    setFotoFile(file);
    setFotoPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  }

  async function onSubmit(data: RegistroForm) {
    setEnviando(true);
    setError(null);
    try {
      let fotoUrl: string | undefined;
      if (fotoFile) {
        try {
          fotoUrl = await subirFotoPersona(fotoFile);
        } catch (e) {
          setFotoError(e instanceof Error ? e.message : "No se pudo subir la foto");
          setEnviando(false);
          return;
        }
      }

      const contacto = data.reporter.nombre_voluntario?.trim();

      const payload: RegistroForm = {
        ...data,
        victima: {
          ...data.victima,
          foto_url: fotoUrl ?? data.victima.foto_url,
          sin_contacto_desde: data.victima.sin_contacto_desde
            ? new Date(data.victima.sin_contacto_desde).toISOString()
            : undefined,
        },
        reporter: {
          ...data.reporter,
          es_voluntario: !!contacto,
        },
      };

      const r = await enviarReporte(payload, captchaToken ?? undefined);
      clearDraft();
      setResultado(r);
    } catch (e) {
      setCaptchaToken(null);
      setError(
        e instanceof Error ? e.message : "No se pudo enviar el reporte. Intenta de nuevo.",
      );
    } finally {
      setEnviando(false);
    }
  }

  function onInvalid(errors: FieldErrors<RegistroForm>) {
    // Send the user back to the step that holds the first error.
    if (errors.victima || errors.ubicacion) setPaso(0);
    else if (errors.situacion) setPaso(1);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setError("Revisa los campos marcados antes de publicar.");
  }

  function scrollTop() {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function siguiente() {
    setError(null);
    const ok = await methods.trigger(["victima", "ubicacion"]);
    if (!ok) {
      scrollTop();
      return;
    }
    setPaso(1);
    scrollTop();
  }

  function atras() {
    setError(null);
    setPaso(0);
    scrollTop();
  }

  if (resultado) {
    return <Confirmacion numeroCaso={resultado.numeroCaso} offline={resultado.offline} />;
  }

  return (
    <FormProvider {...methods}>
      <div ref={topRef} />

      {!online && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-media">
          Estás sin conexión. Tu reporte se guarda en este dispositivo y se
          enviará automáticamente cuando vuelva el internet.
        </div>
      )}

      <PasoHeader paso={paso} />

      <form
        onSubmit={methods.handleSubmit(onSubmit, onInvalid)}
        noValidate
        // Prevent an Enter keypress in a text input from submitting while on
        // step 1 — advance to step 2 instead.
        onKeyDown={(e) => {
          if (e.key === "Enter" && paso === 0 && e.target instanceof HTMLElement && e.target.tagName !== "TEXTAREA") {
            e.preventDefault();
            void siguiente();
          }
        }}
        className="space-y-5"
      >
        {/* ----- Paso 1: sobre la persona ----- */}
        <div className={paso === 0 ? "space-y-5" : "hidden"}>
          <FotoField preview={fotoPreview} error={fotoError ?? undefined} onChange={onFotoChange} />

          <NombreApellidoField />

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              name="victima.cedula"
              label="Cédula de identidad"
              placeholder="Ej. 12345678"
              hint="Opcional. Ayuda a identificar a la persona."
            />

            <div className="space-y-1.5">
              <label htmlFor="edad" className="block text-sm font-medium text-slate-800">
                Edad
              </label>
              <input
                id="edad"
                type="number"
                min={0}
                max={130}
                inputMode="numeric"
                placeholder="Años"
                className={inputClass}
                {...register("victima.edad", {
                  setValueAs: (v) => (v === "" || v === null ? undefined : Number(v)),
                })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ubicacion-direccion" className="block text-sm font-medium text-slate-800">
              Última ubicación vista <span className="text-critica" aria-hidden="true">*</span>
            </label>
            <input
              id="ubicacion-direccion"
              placeholder="Ej. Catia La Mar, La Guaira"
              aria-invalid={!!fieldError(formState.errors, "ubicacion.direccion")}
              aria-describedby={
                fieldError(formState.errors, "ubicacion.direccion") ? "ubicacion-direccion-err" : undefined
              }
              className={inputClass}
              {...register("ubicacion.direccion")}
            />
            {fieldError(formState.errors, "ubicacion.direccion") && (
              <p id="ubicacion-direccion-err" role="alert" className="text-sm font-medium text-critica">
                {fieldError(formState.errors, "ubicacion.direccion")}
              </p>
            )}
            <UbicacionGps />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="desde-cuando" className="block text-sm font-medium text-slate-800">
              Desde cuándo sin contacto
            </label>
            <input
              id="desde-cuando"
              type="datetime-local"
              className={inputClass}
              {...register("victima.sin_contacto_desde")}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="situacion-notas" className="block text-sm font-medium text-slate-800">
              Descripción y señas particulares
            </label>
            <textarea
              id="situacion-notas"
              rows={3}
              placeholder="Estatura, contextura, ropa que vestía, cicatrices, lentes, condición médica…"
              className={inputClass}
              {...register("situacion.notas")}
            />
          </div>

          {/* Estado de salud */}
          <div className="space-y-4 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
              Estado de salud
            </h3>
            <InconscienteField />
            <BloqueLesion />
            <BloqueMedico base="victima" />
          </div>

          <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4">
            <label htmlFor="reporter-contacto" className="block text-sm font-semibold text-brand-900">
              ¿Cómo te contactan si alguien la reconoce?
            </label>
            <input
              id="reporter-contacto"
              placeholder="Tu nombre y un teléfono o correo"
              autoComplete="name"
              className={`${inputClass} mt-2`}
              {...register("reporter.nombre_voluntario")}
            />
          </div>
        </div>

        {/* ----- Paso 2: situación actual ----- */}
        <div className={paso === 1 ? "block" : "hidden"}>
          <PasoSituacion />
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-critica">
            {error}
          </p>
        )}

        {paso === 1 && turnstileSiteKey && (
          <div className="flex justify-center">
            <Turnstile
              siteKey={turnstileSiteKey}
              onSuccess={setCaptchaToken}
              onError={() => setCaptchaToken(null)}
              onExpire={() => setCaptchaToken(null)}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
          {paso === 0 ? (
            <Link
              href="/"
              className="min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
            >
              Cancelar
            </Link>
          ) : (
            <button
              type="button"
              onClick={atras}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Atrás
            </button>
          )}

          {paso === 0 ? (
            <button
              type="button"
              onClick={siguiente}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              Siguiente
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <button
              type="submit"
              disabled={enviando || !captchaReady}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:opacity-60"
            >
              {enviando ? "Publicando…" : "Publicar reporte"}
              {!enviando && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              )}
            </button>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
