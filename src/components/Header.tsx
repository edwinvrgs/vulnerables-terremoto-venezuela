"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, ReactNode } from "react";

export interface HeaderProps {
  backHref?: string;
  hideNav?: boolean;
  actionHref?: string;
  actionLabel?: string;
  actionLabelMobile?: string;
  actionIcon?: ReactNode;
}

function VenezuelanFlag() {
  return (
    <div
      className="flex h-4 w-6 flex-shrink-0 select-none flex-col overflow-hidden rounded-[3px] border border-slate-200/80 shadow-sm"
      aria-label="Bandera de Venezuela"
      title="Venezuela"
    >
      <div className="h-1/3 bg-[#FFCC00]" />
      <div className="h-1/3 bg-[#00247D] relative flex items-center justify-center">
        {/* Representación minimalista de las estrellas */}
        <div className="absolute inset-0 flex items-center justify-center gap-[1px] scale-75">
          <div className="w-[1px] h-[1px] rounded-full bg-white/90" />
          <div className="w-[1px] h-[1px] rounded-full bg-white/90 -translate-y-[0.8px]" />
          <div className="w-[1px] h-[1px] rounded-full bg-white/90" />
        </div>
      </div>
      <div className="h-1/3 bg-[#CF142B]" />
    </div>
  );
}

export function Header({ 
  backHref, 
  hideNav = false,
  actionHref = "/registro",
  actionLabel = "Registrar",
  actionLabelMobile = "Registrar damnificado",
  actionIcon
}: HeaderProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { name: "Mapa de daños", href: "/estructuras" },
    { name: "Resumen", href: "/resumen" },
    { name: "Casos activos", href: "/dashboard", hasPulse: true },
  ];

  return (
    <header className="glass-header sticky top-0 z-40 border-b border-slate-200/70">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-2.5">
          {backHref && (
            <Link 
              href={backHref} 
              className="group mr-1 flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 active:scale-95"
              aria-label="Volver"
            >
              <svg 
                className="h-4 w-4 transition group-hover:-translate-x-0.5" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor" 
                strokeWidth="2.5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
          )}
          
          <div className="flex min-w-0 items-center gap-2">
            <VenezuelanFlag />
            <Link href="/" className="truncate font-bold text-slate-900 transition-colors hover:text-brand-700">
              Damnificados Terremoto Venezuela
            </Link>
          </div>
        </div>

        {!hideNav && (
          <>
            {/* Desktop Navigation */}
            <nav className="hidden items-center gap-2 sm:flex">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      isActive
                        ? "bg-brand-50 text-brand-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {item.name}
                    {item.hasPulse && (
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                        <span className="animate-pulse-glow relative inline-flex h-2 w-2 rounded-full bg-red-600"></span>
                      </span>
                    )}
                  </Link>
                );
              })}
              
              <Link
                href={actionHref}
                className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 hover:shadow active:scale-95"
              >
                {actionIcon}
                {actionLabel}
              </Link>
            </nav>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 sm:hidden"
              aria-label="Abrir menú de navegación"
              aria-expanded={isOpen}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                {isOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </>
        )}
      </div>

      {/* Mobile Navigation Dropdown */}
      {!hideNav && isOpen && (
        <nav className="border-t border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md sm:hidden">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-base font-semibold transition ${
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {item.name}
                  </span>
                  {item.hasPulse && (
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                      <span className="animate-pulse-glow relative inline-flex h-2 w-2 rounded-full bg-red-600"></span>
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              href={actionHref}
              onClick={() => setIsOpen(false)}
              className="mt-2 block w-full rounded-lg bg-brand-600 py-2.5 text-center text-base font-semibold text-white shadow transition hover:bg-brand-700 active:scale-95"
            >
              {actionLabelMobile}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
