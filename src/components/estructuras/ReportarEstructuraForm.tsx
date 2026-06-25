"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Controller,
  FormProvider,
  useForm,
  useFormContext,
  useWatch,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile } from "@marsidev/react-turnstile";
import {
  defaultEstructura,
  estructuraSchema,
  type EstructuraForm,
} from "@/lib/schemas";
import {
  CATEGORIA_ESTRUCTURA,
  ESTADO_ESTRUCTURA,
  SEVERIDAD_ESTRUCTURA,
} from "@/lib/constants";
import { ESTADOS, municipiosDe } from "@/data/venezuela";
import { getDevicePosition } from "@/lib/geocoding";
import { reportarEstructura, subirFotoEstructura } from "@/lib/estructuras";
import { IconCamera, IconLocate, IconX } from "@/components/estructuras/icons";
import {
  SelectField,
  TextField,
  TextareaField,
  ToggleField,
  fieldError,
} from "@/components/form/fields";

const MapPicker = dynamic(() => import("@/components/registro/MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-sm text-slate-400">
      Cargando mapa…
    </div>
  ),
});

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/* --- Severity picker (stores a number 1–3) --- */
function SeveridadField() {
  const { control } = useFormContext<EstructuraForm>();
  return (
    <Controller
      name="severidad"
      control={control}
      render={({ field }) => (
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-800">Gravedad</span>
          <div className="grid grid-cols-3 gap-2">
            {SEVERIDAD_ESTRUCTURA.map((o) => {
              const val = Number(o.value);
              const selected = field.value === val;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => field.onChange(val)}
                  className={`min-h-12 rounded-lg border px-3 py-3 text-sm font-medium ${
                    selected
                      ? "border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600"
                      : "border-slate-300 text-slate-700 hover:border-slate-400"
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    />
  );
}

/* --- Cascading estado → municipio --- */
function UbicacionAdministrativa() {
  const { control } = useFormContext<EstructuraForm>();
  const estado = useWatch({ control, name: "estado" }) as string | undefined;
  const municipios = estado ? municipiosDe(estado) : [];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectField
        name="estado"
        label="Estado"
        options={ESTADOS}
        placeholder="Selecciona…"
      />
      <SelectField
        name="municipio"
        label="Municipio"
        options={municipios}
        disabled={!estado}
        placeholder={estado ? "Selecciona…" : "Elige un estado primero"}
      />
    </div>
  );
}

/* --- Map + GPS location picker bound to lat/lng --- */
function UbicacionMapa() {
  const { control, setValue, formState } = useFormContext<EstructuraForm>();
  const lat = useWatch({ control, name: "lat" }) as number | undefined;
  const lng = useWatch({ control, name: "lng" }) as number | undefined;
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const error = fieldError(formState.errors, "lat");

  function setPos(la: number, ln: number) {
    setValue("lat", la, { shouldDirty: true, shouldValidate: true });
    setValue("lng", ln, { shouldDirty: true, shouldValidate: true });
  }

  async function usarGps() {
    setCargando(true);
    setMensaje(null);
    try {
      const p = await getDevicePosition();
      setPos(p.lat, p.lng);
    } catch (err) {
      const code = (err as GeolocationPositionError | undefined)?.code;
      if (code === 1) {
        setMensaje(
          "Permiso de ubicación denegado. Actívalo en los ajustes del navegador o marca el punto en el mapa.",
        );
      } else if (code === 3) {
        setMensaje("La ubicación tardó demasiado. Intenta otra vez o marca el punto en el mapa.");
      } else {
        setMensaje("No se pudo obtener tu ubicación. Marca el punto en el mapa.");
      }
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-slate-800">
        Ubicación del daño <span className="text-critica">*</span>
      </span>
      <button
        type="button"
        onClick={usarGps}
        disabled={cargando}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 active:scale-95 disabled:opacity-60"
      >
        <IconLocate size={16} />
        {cargando ? "Obteniendo…" : "Usar mi ubicación (GPS)"}
      </button>
      {mensaje && (
        <p role="alert" className="text-sm font-medium text-urgente">
          {mensaje}
        </p>
      )}
      <MapPicker lat={lat} lng={lng} onPick={setPos} />
      <p className="text-xs text-slate-500">Toca el mapa para marcar el punto exacto.</p>
      {typeof lat === "number" && typeof lng === "number" && (
        <p className="text-sm text-slate-700">
          Punto: {lat.toFixed(5)}, {lng.toFixed(5)}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-critica">
          {error}
        </p>
      )}
    </div>
  );
}

/* --- Foto opcional: comprime + sube al subir, guarda la URL en el form --- */
function FotoField() {
  const { setValue } = useFormContext<EstructuraForm>();
  const [preview, setPreview] = useState<string | null>(null);
  const [estado, setEstado] = useState<"idle" | "subiendo" | "ok" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite re-seleccionar el mismo archivo
    if (!file) return;
    setError(null);
    setEstado("subiendo");
    try {
      const url = await subirFotoEstructura(file);
      setValue("foto_url", url, { shouldDirty: true });
      setPreview(url);
      setEstado("ok");
    } catch (err) {
      setEstado("error");
      setError(err instanceof Error ? err.message : "No se pudo subir la foto");
    }
  }

  function quitar() {
    setValue("foto_url", undefined, { shouldDirty: true });
    setPreview(null);
    setEstado("idle");
    setError(null);
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-slate-800">Foto (opcional)</span>
      <p className="text-xs text-slate-500">
        Ayuda a verificar el reporte. Se comprime y se le quitan los metadatos
        (incluida la ubicación GPS de la foto) antes de subir.
      </p>

      {preview ? (
        <div className="relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Vista previa del daño"
            className="h-40 w-auto rounded-lg border border-slate-200 object-cover"
          />
          <button
            type="button"
            onClick={quitar}
            aria-label="Quitar foto"
            className="absolute right-2 top-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-600 shadow hover:bg-white hover:text-critica"
          >
            <IconX size={16} />
          </button>
        </div>
      ) : (
        <label
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-brand-400 hover:bg-slate-50 ${
            estado === "subiendo" ? "pointer-events-none opacity-60" : ""
          }`}
        >
          {estado === "subiendo" ? (
            <>
              <span className="est-spin" aria-hidden="true" />
              Subiendo…
            </>
          ) : (
            <>
              <IconCamera size={18} />
              Añadir foto
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={onFile}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-critica">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ReportarEstructuraForm() {
  const router = useRouter();
  const methods = useForm<EstructuraForm>({
    resolver: zodResolver(estructuraSchema),
    defaultValues: defaultEstructura,
    mode: "onTouched",
  });
  const categoria = useWatch({ control: methods.control, name: "categoria" });
  const [token, setToken] = useState<string>("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  async function onSubmit(data: EstructuraForm) {
    setError(null);
    if (SITE_KEY && !token) {
      setError("Completa la verificación de seguridad.");
      return;
    }
    setEnviando(true);
    try {
      await reportarEstructura(data, token);
      setEnviado(true);
      setTimeout(() => router.push("/estructuras"), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar el reporte");
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-6 text-center">
        <p className="text-lg font-semibold text-brand-900">¡Gracias! Reporte publicado.</p>
        <p className="mt-1 text-sm text-brand-800">
          La comunidad lo confirmará con 👍/👎. Te llevamos al mapa…
        </p>
      </div>
    );
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <SelectField
          name="categoria"
          label="¿Qué tipo de daño es?"
          options={CATEGORIA_ESTRUCTURA}
          required
        />
        {categoria === "estructural" && (
          <SelectField
            name="estado_estructura"
            label="Estado de la estructura"
            options={ESTADO_ESTRUCTURA}
            placeholder="Selecciona…"
          />
        )}
        <TextField
          name="titulo"
          label="Título"
          placeholder="Ej: Edificio con grietas en la fachada"
          required
        />
        <SeveridadField />
        <TextareaField
          name="descripcion"
          label="Descripción (opcional)"
          placeholder="Detalles que ayuden a verificar el reporte"
          rows={3}
        />

        <UbicacionAdministrativa />
        <TextField name="zona" label="Sector / barrio (opcional)" />
        <TextField name="direccion" label="Dirección o referencia (opcional)" />
        <UbicacionMapa />
        <ToggleField
          name="ubicacion_aproximada"
          label="La ubicación es aproximada"
          hint="Marca Sí si no estás seguro del punto exacto."
        />
        <TextField
          name="fuente"
          label="Fuente (opcional)"
          placeholder="Ej: observación directa, medio de prensa…"
        />
        <FotoField />

        {/* honeypot anti-bot */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
          {...methods.register("website")}
        />

        {SITE_KEY && (
          <Turnstile siteKey={SITE_KEY} onSuccess={setToken} />
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-critica">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="min-h-12 w-full rounded-lg bg-brand-600 px-4 text-base font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {enviando ? "Enviando…" : "Publicar reporte"}
        </button>
        <p className="text-center text-xs text-slate-500">
          Sin registro. Se publica al instante y la comunidad lo valida.
        </p>
      </form>
    </FormProvider>
  );
}
