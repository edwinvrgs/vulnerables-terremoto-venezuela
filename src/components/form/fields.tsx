"use client";

import { useId, type ReactNode } from "react";
import {
  Controller,
  type FieldErrors,
  useFormContext,
  useWatch,
} from "react-hook-form";
import type { Option } from "@/lib/constants";

/* -------------------------------------------------------------------------- */
/* Shared styles + helpers                                                    */
/* -------------------------------------------------------------------------- */

// text-base (16px) avoids iOS zoom-on-focus; min-h-11 = 44px tap target.
export const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 min-h-11 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";

/** Read a nested error by dotted path (e.g. "grupo.personas.0.nombre"). */
export function fieldError(
  errors: FieldErrors,
  name: string,
): string | undefined {
  const node = name
    .split(".")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .reduce<any>((acc, key) => (acc == null ? acc : acc[key]), errors);
  return node?.message as string | undefined;
}

function FieldShell({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const errId = htmlFor ? `${htmlFor}-err` : undefined;
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-slate-800"
      >
        {label}
        {required && (
          <span className="text-critica" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      {children}
      {error && (
        <p id={errId} role="alert" className="text-sm font-medium text-critica">
          {error}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Text / tel / date                                                          */
/* -------------------------------------------------------------------------- */

export function TextField({
  name,
  label,
  type = "text",
  placeholder,
  hint,
  required,
  inputMode,
  autoComplete,
}: {
  name: string;
  label: string;
  type?: "text" | "tel" | "date" | "email";
  placeholder?: string;
  hint?: string;
  required?: boolean;
  inputMode?: "text" | "tel" | "numeric";
  autoComplete?: string;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const id = useId();
  const error = fieldError(errors, name);
  return (
    <FieldShell
      label={label}
      htmlFor={id}
      error={error}
      hint={hint}
      required={required}
    >
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={inputClass}
        {...register(name)}
      />
    </FieldShell>
  );
}

export function TextareaField({
  name,
  label,
  placeholder,
  hint,
  rows = 3,
}: {
  name: string;
  label: string;
  placeholder?: string;
  hint?: string;
  rows?: number;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const id = useId();
  const error = fieldError(errors, name);
  return (
    <FieldShell label={label} htmlFor={id} error={error} hint={hint}>
      <textarea
        id={id}
        rows={rows}
        placeholder={placeholder}
        className={inputClass}
        {...register(name)}
      />
    </FieldShell>
  );
}

export function NumberField({
  name,
  label,
  hint,
  min = 0,
}: {
  name: string;
  label: string;
  hint?: string;
  min?: number;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const id = useId();
  const error = fieldError(errors, name);
  return (
    <FieldShell label={label} htmlFor={id} error={error} hint={hint}>
      <input
        id={id}
        type="number"
        min={min}
        inputMode="numeric"
        className={inputClass}
        {...register(name, {
          setValueAs: (v) =>
            v === "" || v === null || Number.isNaN(Number(v)) ? 0 : Number(v),
        })}
      />
    </FieldShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Select                                                                     */
/* -------------------------------------------------------------------------- */

export function SelectField({
  name,
  label,
  options,
  required,
  hint,
  placeholder = "Selecciona…",
  disabled,
}: {
  name: string;
  label: string;
  options: readonly Option[] | string[];
  required?: boolean;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const id = useId();
  const error = fieldError(errors, name);
  const opts: Option[] = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
  return (
    <FieldShell
      label={label}
      htmlFor={id}
      error={error}
      hint={hint}
      required={required}
    >
      <select
        id={id}
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
        {...register(name)}
      >
        <option value="">{placeholder}</option>
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Boolean toggle (Sí / No)                                                   */
/* -------------------------------------------------------------------------- */

export function ToggleField({
  name,
  label,
  hint,
}: {
  name: string;
  label: string;
  hint?: string;
}) {
  const { control } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FieldShell label={label} hint={hint}>
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-300">
            {[
              { v: true, t: "Sí" },
              { v: false, t: "No" },
            ].map(({ v, t }) => {
              const active = field.value === v;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={active}
                  onClick={() => field.onChange(v)}
                  className={`min-h-11 px-6 text-sm font-semibold ${
                    active
                      ? "bg-brand-600 text-white"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </FieldShell>
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Radio cards (single choice, large tap targets)                            */
/* -------------------------------------------------------------------------- */

export function RadioCards({
  name,
  label,
  options,
  hint,
  required,
  columns = 1,
}: {
  name: string;
  label: string;
  options: readonly Option[];
  hint?: string;
  required?: boolean;
  columns?: 1 | 2 | 3;
}) {
  const {
    control,
    formState: { errors },
  } = useFormContext();
  const error = fieldError(errors, name);
  const grid =
    columns === 3
      ? "grid-cols-2 sm:grid-cols-3"
      : columns === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1";
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FieldShell label={label} error={error} hint={hint} required={required}>
          <div role="radiogroup" className={`grid gap-2 ${grid}`}>
            {options.map((o) => {
              const selected = field.value === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => field.onChange(o.value)}
                  className={`min-h-12 rounded-lg border px-3 py-3 text-left text-sm font-medium ${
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
        </FieldShell>
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Checkbox group (multi-select)                                              */
/* -------------------------------------------------------------------------- */

export function CheckboxGroupField({
  name,
  label,
  options,
  hint,
  columns = 2,
}: {
  name: string;
  label: string;
  options: readonly Option[];
  hint?: string;
  columns?: 1 | 2;
}) {
  const {
    control,
    formState: { errors },
  } = useFormContext();
  const error = fieldError(errors, name);
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => {
        const value: string[] = field.value ?? [];
        const toggle = (v: string) =>
          field.onChange(
            value.includes(v) ? value.filter((x) => x !== v) : [...value, v],
          );
        return (
          <FieldShell label={label} error={error} hint={hint}>
            <div
              className={`grid gap-2 ${columns === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}
            >
              {options.map((o) => {
                const checked = value.includes(o.value);
                return (
                  <label
                    key={o.value}
                    className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 ${
                      checked
                        ? "border-brand-500 bg-brand-50"
                        : "border-slate-300 hover:border-slate-400"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(o.value)}
                      className="h-5 w-5 accent-brand-600"
                    />
                    <span className="text-sm text-slate-800">{o.label}</span>
                  </label>
                );
              })}
            </div>
          </FieldShell>
        );
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Slider (0–100, e.g. estimated damage %)                                    */
/* -------------------------------------------------------------------------- */

export function SliderField({
  name,
  label,
  min = 0,
  max = 100,
  step = 5,
  hint,
}: {
  name: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}) {
  const { register, control } = useFormContext();
  const raw = useWatch({ control, name });
  const val = typeof raw === "number" ? raw : 0;
  const id = useId();
  return (
    <FieldShell label={`${label}: ${val}%`} htmlFor={id} hint={hint}>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        className="w-full accent-brand-600"
        {...register(name, { valueAsNumber: true })}
      />
    </FieldShell>
  );
}
