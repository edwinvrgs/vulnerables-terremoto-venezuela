"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { Turnstile } from "@marsidev/react-turnstile";
import { VENEZUELA, ESTADOS, municipiosDe } from "@/data/venezuela";
import { getDevicePosition, reverseGeocodePartes } from "@/lib/geocoding";
import {
  CONDICIONES_MEDICAS,
  CONDICION_VIVIENDA,
  DIAS_RESTANTES,
  DONDE_ESTA,
  NECESIDADES,
  SEVERIDAD_LESION,
  SEXO,
} from "@/lib/constants";
import { damnificadoSchema, defaultDamnificado, type DamnificadoForm } from "@/lib/schemas";
import { enviarDamnificado } from "@/lib/submit";
import { inputClass } from "@/components/form/fields";
import { Confirmacion } from "./Confirmacion";

function SeccionExpandible({
  titulo,
  children,
  defaultOpen = false,
}: {
  titulo: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-slate-200">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="text-sm font-semibold text-slate-800">{titulo}</span>
        <svg
          className={`h-4 w-4 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="border-t border-slate-100 px-4 pb-4 pt-3 space-y-4">{children}</div>}
    </div>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-800">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function RegistroSimplificado() {
  const searchParams = useSearchParams();
  const [confirmacion, setConfirmacion] = useState<{ numeroCaso: string; offline: boolean } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const captchaReady = !turnstileSiteKey || !!captchaToken;

  const botId = searchParams.get("bot_id");
  const botNombre = searchParams.get("nombre");
  const botInfo = searchParams.get("info");

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<DamnificadoForm>({
    resolver: zodResolver(damnificadoSchema),
    defaultValues: {
      ...defaultDamnificado,
      // Pre-populate from bot params if available
      nombre_completo: botNombre ?? "",
      fuente: botId ? "bot_api" : "manual",
      fuente_externa_id: botId ?? undefined,
      fuente_externa_info: botInfo
        ? { relevantInfo: botInfo }
        : undefined,
    },
  });

  const dondeEsta = watch("donde_esta");
  const estaHerido = watch("esta_herido");
  const esVoluntario = watch("es_voluntario");
  const estadoSeleccionado = watch("estado");

  const estadoData = VENEZUELA.find((e) => e.estado === estadoSeleccionado);
  const municipios = estadoData?.municipios ?? [];

  // Only reset municipio if it no longer belongs to the newly selected estado.
  useEffect(() => {
    const m = getValues("municipio");
    if (m && !municipiosDe(estadoSeleccionado ?? "").includes(m)) {
      setValue("municipio", "");
    }
  }, [estadoSeleccionado, getValues, setValue]);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  function normalizarTexto(s: string) {
    return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  }

  async function usarGps() {
    setGpsLoading(true);
    setGpsError(null);
    try {
      const p = await getDevicePosition();
      setValue("lat", p.lat, { shouldDirty: true });
      setValue("lng", p.lng, { shouldDirty: true });
      setValue("precision_gps", Math.round(p.accuracy), { shouldDirty: true });
      setValue("origen_ubicacion", "gps", { shouldDirty: true });
      const partes = await reverseGeocodePartes(p.lat, p.lng);
      if (partes) {
        if (partes.state) {
          const estado = ESTADOS.find(
            (e) => normalizarTexto(e) === normalizarTexto(partes.state!),
          );
          if (estado) {
            setValue("estado", estado, { shouldDirty: true });
            if (partes.municipio) {
              const municipio = municipiosDe(estado).find(
                (m) => normalizarTexto(m) === normalizarTexto(partes.municipio!),
              );
              if (municipio) setValue("municipio", municipio, { shouldDirty: true });
            }
          }
        }
        if (!getValues("direccion")?.trim()) {
          const dir = partes.calleRef ?? partes.displayName;
          if (dir) setValue("direccion", dir, { shouldDirty: true });
        }
      }
    } catch {
      setGpsError("No se pudo obtener tu ubicación. Activa el GPS e intenta de nuevo.");
    } finally {
      setGpsLoading(false);
    }
  }

  async function onSubmit(data: DamnificadoForm) {
    setEnviando(true);
    setErrorEnvio("");
    try {
      const result = await enviarDamnificado(data, captchaToken ?? undefined);
      setConfirmacion(result);
    } catch (e) {
      setErrorEnvio(e instanceof Error ? e.message : "Error al enviar. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (confirmacion) {
    return <Confirmacion numeroCaso={confirmacion.numeroCaso} offline={confirmacion.offline} />;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {/* Bot API banner */}
      {botId && (
        <div className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-800">
          Completando registro de persona localizada. Verifica y complementa los datos.
        </div>
      )}

      {botInfo && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Información del sistema de localización</p>
          <p className="mt-1 text-sm text-slate-700">{botInfo}</p>
        </div>
      )}

      {/* Core section */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">Datos de la persona</h2>

        <Field label="Nombre completo" required error={errors.nombre_completo?.message}>
          <input
            {...register("nombre_completo")}
            placeholder="Nombre y apellido"
            className={inputClass}
            autoComplete="off"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cédula de identidad" error={errors.cedula?.message}>
            <input
              {...register("cedula")}
              placeholder="V12345678"
              className={inputClass}
              autoComplete="off"
            />
          </Field>

          <Field label="Teléfono" error={errors.telefono?.message}>
            <input
              {...register("telefono")}
              type="tel"
              placeholder="04XX-XXXXXXX"
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fecha de nacimiento" error={errors.fecha_nacimiento?.message}>
            <input
              {...register("fecha_nacimiento")}
              type="date"
              className={inputClass}
              max={new Date().toISOString().split("T")[0]}
            />
          </Field>

          <Field label="Sexo" error={errors.sexo?.message}>
            <select {...register("sexo")} className={inputClass}>
              <option value="">Selecciona…</option>
              {SEXO.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {/* Situation */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">¿Dónde está la persona?</h2>

        <Field label="Situación actual" required error={errors.donde_esta?.message}>
          <select {...register("donde_esta")} className={inputClass}>
            <option value="">Selecciona…</option>
            {DONDE_ESTA.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </Field>

        {dondeEsta === "refugio" && (
          <Field label="Nombre del refugio" required error={errors.nombre_refugio?.message}>
            <input
              {...register("nombre_refugio")}
              placeholder="Nombre o dirección del refugio"
              className={inputClass}
            />
          </Field>
        )}

        <button
          type="button"
          onClick={usarGps}
          disabled={gpsLoading}
          className="w-full min-h-11 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {gpsLoading ? "Obteniendo ubicación…" : "📍 Usar mi ubicación actual (GPS)"}
        </button>
        {gpsError && (
          <p className="text-xs font-medium text-red-600">{gpsError}</p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Estado" error={errors.estado?.message}>
            <select {...register("estado")} className={inputClass}>
              <option value="">Selecciona…</option>
              {VENEZUELA.map((e) => (
                <option key={e.estado} value={e.estado}>{e.estado}</option>
              ))}
            </select>
          </Field>

          <Field label="Municipio" error={errors.municipio?.message}>
            <select
              {...register("municipio")}
              disabled={municipios.length === 0}
              className={inputClass}
            >
              <option value="">Selecciona…</option>
              {municipios.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Dirección o referencia" error={errors.direccion?.message}>
          <input
            {...register("direccion")}
            placeholder="Calle, sector, referencia cercana…"
            className={inputClass}
          />
        </Field>
      </div>

      {/* Health — expandable */}
      <SeccionExpandible titulo="Salud (opcional)">
        <Field label="¿Está atrapada bajo escombros?" error={errors.atrapado_escombros?.message}>
          <div className="flex gap-3">
            {[
              { label: "Sí", value: true },
              { label: "No", value: false },
            ].map(({ label, value }) => (
              <Controller
                key={String(value)}
                control={control}
                name="atrapado_escombros"
                render={({ field }) => (
                  <button
                    type="button"
                    onClick={() => field.onChange(value)}
                    className={`min-h-11 flex-1 rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                      field.value === value
                        ? value
                          ? "border-red-400 bg-red-50 text-red-700"
                          : "border-brand-400 bg-brand-50 text-brand-700"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {label}
                  </button>
                )}
              />
            ))}
          </div>
        </Field>

        <Field label="¿Está herida?" error={errors.esta_herido?.message}>
          <div className="flex gap-3">
            {[
              { label: "Sí", value: true },
              { label: "No", value: false },
            ].map(({ label, value }) => (
              <Controller
                key={String(value)}
                control={control}
                name="esta_herido"
                render={({ field }) => (
                  <button
                    type="button"
                    onClick={() => field.onChange(value)}
                    className={`min-h-11 flex-1 rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                      field.value === value
                        ? "border-brand-400 bg-brand-50 text-brand-700"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {label}
                  </button>
                )}
              />
            ))}
          </div>
        </Field>

        {estaHerido && (
          <>
            <Field label="Severidad de la lesión" required error={errors.severidad_lesion?.message}>
              <select {...register("severidad_lesion")} className={inputClass}>
                <option value="">Selecciona…</option>
                {SEVERIDAD_LESION.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
            <Field label="¿Recibió atención médica?" error={errors.recibio_atencion?.message}>
              <div className="flex gap-3">
                <Controller
                  control={control}
                  name="recibio_atencion"
                  render={({ field }) => (
                    <>
                      {[{ label: "Sí", value: true }, { label: "No", value: false }].map(({ label, value }) => (
                        <button
                          key={String(value)}
                          type="button"
                          onClick={() => field.onChange(value)}
                          className={`min-h-11 flex-1 rounded-lg border px-4 py-2 text-sm font-semibold ${
                            field.value === value
                              ? "border-brand-400 bg-brand-50 text-brand-700"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </>
                  )}
                />
              </div>
            </Field>
          </>
        )}

        <Field label="Condiciones médicas crónicas" error={errors.condiciones_medicas?.message}>
          <Controller
            control={control}
            name="condiciones_medicas"
            render={({ field }) => (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CONDICIONES_MEDICAS.map((o) => {
                  const checked = field.value.includes(o.value);
                  return (
                    <label
                      key={o.value}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-sm transition ${
                        checked
                          ? "border-brand-400 bg-brand-50 text-brand-800"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          field.onChange(
                            checked
                              ? field.value.filter((v) => v !== o.value)
                              : [...field.value, o.value],
                          );
                        }}
                        className="sr-only"
                      />
                      <span className={`h-4 w-4 flex-none rounded border-2 ${checked ? "border-brand-500 bg-brand-500" : "border-slate-300"}`} aria-hidden="true" />
                      {o.label}
                    </label>
                  );
                })}
              </div>
            )}
          />
        </Field>
      </SeccionExpandible>

      {/* Housing — expandable */}
      <SeccionExpandible titulo="Vivienda y recursos (opcional)">
        <Field label="Condición de la vivienda" error={errors.condicion_vivienda?.message}>
          <select {...register("condicion_vivienda")} className={inputClass}>
            <option value="">No sé / No aplica</option>
            {CONDICION_VIVIENDA.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </Field>

        <Field label="Días de comida disponibles" error={errors.dias_comida?.message}>
          <select {...register("dias_comida")} className={inputClass}>
            <option value="">No sé</option>
            {DIAS_RESTANTES.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </Field>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-800">Recursos básicos</label>
          <div className="flex flex-wrap gap-3">
            {[
              { name: "tiene_agua" as const, label: "Agua potable" },
              { name: "tiene_electricidad" as const, label: "Electricidad" },
              { name: "tiene_ropa" as const, label: "Ropa" },
            ].map(({ name, label }) => (
              <Controller
                key={name}
                control={control}
                name={name}
                render={({ field }) => (
                  <button
                    type="button"
                    onClick={() => field.onChange(!field.value)}
                    className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                      field.value
                        ? "border-green-400 bg-green-50 text-green-700"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {field.value ? "✓ " : ""}{label}
                  </button>
                )}
              />
            ))}
          </div>
        </div>

        <Field label="Necesidades urgentes" error={errors.necesidades?.message}>
          <Controller
            control={control}
            name="necesidades"
            render={({ field }) => (
              <div className="flex flex-wrap gap-2">
                {NECESIDADES.map((o) => {
                  const checked = field.value.includes(o.value);
                  return (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => {
                        field.onChange(
                          checked
                            ? field.value.filter((v) => v !== o.value)
                            : [...field.value, o.value],
                        );
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                        checked
                          ? "border-brand-400 bg-brand-50 text-brand-700"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
            )}
          />
        </Field>
      </SeccionExpandible>

      {/* Notes — expandable */}
      <SeccionExpandible titulo="Notas adicionales (opcional)">
        <Field label="Información adicional" error={errors.notas?.message}>
          <textarea
            {...register("notas")}
            rows={3}
            placeholder="Cualquier información relevante sobre la persona o su situación…"
            className={inputClass}
          />
        </Field>
      </SeccionExpandible>

      {/* Reporter */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">¿Quién reporta?</h2>
        <Field label="" error={undefined}>
          <Controller
            control={control}
            name="es_voluntario"
            render={({ field }) => (
              <button
                type="button"
                onClick={() => field.onChange(!field.value)}
                className={`min-h-11 w-full rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                  field.value
                    ? "border-brand-400 bg-brand-50 text-brand-700"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {field.value ? "✓ " : ""}Soy voluntario / reporto en nombre de otro
              </button>
            )}
          />
        </Field>

        {esVoluntario && (
          <div className="space-y-4">
            <Field label="Tu nombre o cómo te contactan" required error={errors.nombre_voluntario?.message}>
              <input {...register("nombre_voluntario")} placeholder="Nombre o alias" className={inputClass} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Teléfono de contacto" error={errors.telefono_voluntario?.message}>
                <input {...register("telefono_voluntario")} type="tel" placeholder="04XX-XXXXXXX" className={inputClass} />
              </Field>
              <Field label="Organización" error={errors.org_voluntario?.message}>
                <input {...register("org_voluntario")} placeholder="ONG, iglesia, brigada…" className={inputClass} />
              </Field>
            </div>
          </div>
        )}
      </div>

      {errorEnvio && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{errorEnvio}</p>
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

      <button
        type="submit"
        disabled={enviando || !captchaReady}
        className="w-full min-h-14 rounded-xl bg-brand-600 px-6 py-4 text-base font-bold text-white shadow hover:bg-brand-700 disabled:opacity-60"
      >
        {enviando ? "Enviando…" : "Registrar damnificado"}
      </button>
    </form>
  );
}
