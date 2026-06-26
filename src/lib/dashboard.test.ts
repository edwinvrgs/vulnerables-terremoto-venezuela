import assert from "node:assert/strict";
import test from "node:test";
import type { CasoDashboardBase } from "./dashboard-logic.ts";
import {
  esCasoCritico,
  filtrarCasosDashboard,
  hayFiltrosDashboardActivos,
  ordenarCasosDashboard,
} from "./dashboard-logic.ts";

const base: CasoDashboardBase = {
  id: "1",
  numero_caso: "VEN-2026-AAAA1111",
  nombre_completo: "Ana Perez",
  cedula: "V123",
  telefono: "0414",
  estado: "Lara",
  municipio: "Iribarren",
  parroquia: null,
  sector: "Centro",
  direccion: null,
  lat: null,
  lng: null,
  prioridad: 20,
  estado_caso: "pendiente",
  atrapado_escombros: false,
  severidad_lesion: null,
  necesidades: ["agua"],
  dias_comida: "2-3",
  tiene_agua: false,
  created_at: "2026-06-25T10:00:00.000Z",
  coordinador_id: null,
  fuente: null,
};

test("ordena atrapados primero, luego prioridad descendente y fecha reciente", () => {
  const casos: CasoDashboardBase[] = [
    { ...base, id: "b", prioridad: 90, created_at: "2026-06-25T10:00:00.000Z" },
    { ...base, id: "a", prioridad: 10, atrapado_escombros: true },
    { ...base, id: "c", prioridad: 90, created_at: "2026-06-25T11:00:00.000Z" },
  ];

  assert.deepEqual(ordenarCasosDashboard(casos).map((c) => c.id), ["a", "c", "b"]);
});

test("filtra por busqueda, estado, necesidad y casos sin coordenadas", () => {
  const casos: CasoDashboardBase[] = [
    { ...base, id: "a", nombre_completo: "Maria Perez", necesidades: ["agua"], lat: 10, lng: -66 },
    { ...base, id: "b", numero_caso: "VEN-2026-RESCATE", municipio: "Sucre", necesidades: ["medicamentos"] },
  ];

  const result = filtrarCasosDashboard(casos, {
    busqueda: "rescate",
    estadoCaso: "pendiente",
    necesidad: "medicamentos",
    sinGps: true,
  });

  assert.deepEqual(result.map((c) => c.id), ["b"]);
});

test("considera critico un caso por prioridad alta o lesion grave", () => {
  assert.equal(esCasoCritico({ ...base, prioridad: 60 }), true);
  assert.equal(esCasoCritico({ ...base, prioridad: 10, severidad_lesion: "grave" }), true);
  assert.equal(esCasoCritico({ ...base, prioridad: 10, severidad_lesion: null }), false);
});

test("detecta si hay filtros activos incluyendo busqueda y filtros avanzados", () => {
  assert.equal(hayFiltrosDashboardActivos({}), false);
  assert.equal(hayFiltrosDashboardActivos({ busqueda: "ana" }), true);
  assert.equal(hayFiltrosDashboardActivos({ municipio: "Sucre" }), true);
  assert.equal(hayFiltrosDashboardActivos({ criticos: true }), true);
});
