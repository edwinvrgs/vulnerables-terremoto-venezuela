# API Personas Encontradas VE

API para consultar y reportar personas encontradas/localizadas tras los terremotos del 24 de junio de 2026 en Venezuela.

**Base URL**

```txt
https://bot-production-ed0b.up.railway.app
```

## Autenticación

El endpoint de lectura es público.

El endpoint de reportes requiere Bearer Token:

```http
Authorization: Bearer <FOUND_PEOPLE_BOT_API_SECRET>
```

> El token será entregado por separado. No debe compartirse públicamente ni incluirse en repositorios, frontend, logs o capturas.

---

## 1. Listar personas encontradas

Devuelve una lista paginada de registros visibles.

```http
GET /api/v1/found-people?page=1&pageSize=10
```

### Query params

| Parámetro | Tipo | Requerido | Descripción |
|---|---:|---:|---|
| `page` | number | No | Página a consultar. Default: `1`. Máximo: `500`. |
| `pageSize` | number | No | Cantidad por página. Default: `5`. Máximo: `10`. |

### Ejemplo

```bash
curl "https://bot-production-ed0b.up.railway.app/api/v1/found-people?page=1&pageSize=10"
```

### Respuesta `200`

```json
{
  "data": [
    {
      "id": "245e3470-0555-4fcb-858e-6df28627fc82",
      "fullName": "Aarón Villalta",
      "relevantInfo": "Pediatría — AMPC — 25/06 del 26 · #: 1 · nombre: Aarón Villalta · edad: 8 años · nota: sin familiar",
      "sourceUrl": "https://github.com/...",
      "status": "verified"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 10,
    "total": 352,
    "totalPages": 36
  }
}
```

### Notas

- Los registros ocultos/removidos no se devuelven.
- Cada resultado incluye `sourceUrl` para verificación.
- Valores posibles de `status`:
  - `verified`
  - `citizen_report`
  - `needs_review`

---

## 2. Reportar una persona encontrada

Permite que un servicio externo reporte una persona encontrada/localizada.

```http
POST /api/v1/found-people/reports
Authorization: Bearer <FOUND_PEOPLE_BOT_API_SECRET>
Content-Type: application/json
Idempotency-Key: <optional-stable-report-id>
```

### Headers

| Header | Requerido | Descripción |
|---|---:|---|
| `Authorization` | Sí | Bearer token entregado por el administrador. |
| `Content-Type` | Sí | Debe ser `application/json`. |
| `Idempotency-Key` | No | ID estable del reporte para evitar duplicados en reintentos. Recomendado. |

### Payload

```json
{
  "fullName": "Maria Perez",
  "location": "Refugio La Carlota",
  "sourceUrl": "https://example.com/fuente-opcional",
  "notes": "Información adicional opcional",
  "reporter": {
    "service": "nombre-del-servicio",
    "name": "nombre opcional",
    "contact": "contacto opcional"
  }
}
```

### Campos

| Campo | Tipo | Requerido | Límite | Descripción |
|---|---|---:|---:|---|
| `fullName` | string | Sí | 2–200 chars | Nombre completo de la persona encontrada. |
| `location` | string | Sí | 2–300 chars | Lugar donde fue encontrada o donde está reportada. |
| `sourceUrl` | string URL | No | URL http(s) | Enlace de fuente o evidencia, si existe. |
| `notes` | string | No | 1000 chars | Información adicional. |
| `reporter.service` | string | No | 80 chars | Nombre del servicio que reporta. |
| `reporter.name` | string | No | 120 chars | Nombre de quien reporta, si aplica. |
| `reporter.contact` | string | No | 200 chars | Contacto opcional. |

### Ejemplo

```bash
curl -X POST "https://bot-production-ed0b.up.railway.app/api/v1/found-people/reports" \
  -H "Authorization: Bearer <FOUND_PEOPLE_BOT_API_SECRET>" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: external-system-12345" \
  -d '{
    "fullName": "Maria Perez",
    "location": "Refugio La Carlota",
    "sourceUrl": "https://example.com/fuente-opcional",
    "notes": "Vista en listado compartido por voluntarios",
    "reporter": {
      "service": "Servicio Externo"
    }
  }'
```

### Respuesta `201`

```json
{
  "data": {
    "id": "uuid",
    "fullName": "Maria Perez",
    "relevantInfo": "Reporte externo — ubicación: Refugio La Carlota — nota: Vista en listado compartido por voluntarios — fuente enviada por servicio externo",
    "sourceUrl": "https://example.com/fuente-opcional",
    "status": "citizen_report"
  }
}
```

### Notas importantes

- El servicio externo no puede marcar registros como verificados.
- Todo reporte entra como `citizen_report`.
- Si se envía `Idempotency-Key`, reintentos con la misma key actualizan/devuelven el mismo registro lógico.
- El reporte notifica al administrador para revisión operacional.

---

## Errores comunes

| Código | Causa |
|---:|---|
| `400` | JSON inválido o payload que no cumple el schema. |
| `401` | Falta token o token inválido. |
| `413` | Body demasiado grande. Máximo 256 KB. |
| `415` | `Content-Type` distinto a `application/json`. |
| `429` | Rate limit excedido. |
| `500` | Error interno inesperado. |

Ejemplo de error:

```json
{
  "error": "Invalid report payload"
}
```

---

## Buenas prácticas para consumir la API

- Guardar el token solo en backend/servidor, nunca en frontend público.
- Usar `Idempotency-Key` en cada reporte para evitar duplicados por reintentos.
- Enviar `sourceUrl` siempre que exista una fuente verificable.
- No enviar datos sensibles innecesarios.
- Implementar retry con backoff para errores temporales o `429`.
- Respetar `pageSize <= 10`.

---

## Contacto

Para solicitar token, reportar problemas o coordinar integración, contactar al administrador del bot Personas Encontradas VE.