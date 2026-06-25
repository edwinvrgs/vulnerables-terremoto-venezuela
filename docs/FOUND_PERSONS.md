# Personas encontradas / localizadas

Módulo mínimo para alimentar y publicar una lista de personas encontradas/localizadas desde fuentes públicas.

## Modelo de datos

La tabla `personas_encontradas` mantiene solo lo necesario para búsqueda humana:

- `nombre_completo`
- `informacion_relevante`
- `fuente_url`

Además conserva campos técnicos (`id`, `hash_fuente`, `raw`, `created_at`, `updated_at`) para dedupe y trazabilidad interna.

## Flujo

1. Una fuente pública se detecta por búsqueda social/web u OCR.
2. El provider extrae nombre, contexto relevante y URL original.
3. `POST /api/found-persons/search` hace upsert en `personas_encontradas` usando `hash_fuente`.
4. `/encontrados` muestra la lista pública desde `personas_encontradas_publicas()`.

## Proveedores

### SocialCrawl

Si `SOCIALCRAWL_API_KEY` está configurado, se usa `/search/everywhere` con `sources=twitter,instagram,facebook,tiktok`.

### GitHub OCR

También se importa el repo público `ecrespo/OCR-data_Terremoto_Venezuela_24062026`, fijado al commit `8d503853f07f0adab9ffa08e8dd513abe699353d`.

- Lee archivos Markdown.
- Extrae filas de tablas.
- Genera una fuente por fila (`commit + path + línea + nombre`).

### Brave Search

Si `BRAVE_SEARCH_API_KEY` está configurado, Brave se usa como fallback para web abierta no social.

## Variables

```env
SOCIALCRAWL_API_KEY=
BRAVE_SEARCH_API_KEY=
FOUND_PERSONS_CRON_SECRET=
SUPABASE_SERVICE_ROLE_KEY=
```

`SOCIALCRAWL_API_KEY` y `SUPABASE_SERVICE_ROLE_KEY` son server-only; nunca deben usar prefijo `NEXT_PUBLIC_`.

## Rutas

```txt
/encontrados                  # público
POST /api/found-persons/search # ingesta server-side protegida
```
