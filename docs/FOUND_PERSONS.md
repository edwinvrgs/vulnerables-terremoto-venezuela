# Personas encontradas / localizadas

Módulo mínimo para alimentar y publicar una lista de personas encontradas/localizadas desde fuentes públicas.

## Modelo de datos

La tabla `personas_encontradas` mantiene solo lo necesario para búsqueda humana:

- `fullName`
- `relevantInfo`
- `sourceUrl`


> Nota técnica: el código, payloads JSON y archivos de auditoría usan propiedades en inglés (`fullName`, `relevantInfo`, `sourceUrl`, `sourceHash`). Las columnas/RPC SQL existentes pueden permanecer en español y se mapean en el borde de base de datos.

Además conserva campos técnicos (`id`, `sourceHash`, `raw`, `created_at`, `updated_at`) para dedupe y trazabilidad interna.

## Flujo

1. Una fuente pública se detecta por búsqueda social/web u OCR.
2. El provider extrae nombre, contexto relevante y URL original.
3. `POST /api/found-persons/search` hace upsert en `personas_encontradas` usando `sourceHash`.
4. `/encontrados` muestra la lista pública desde `personas_encontradas_publicas()`.

## Proveedores

### SocialCrawl

Si `SOCIALCRAWL_API_KEY` está configurado, se usa `/search/everywhere` con `sources=twitter,instagram,facebook,tiktok`.

### GitHub OCR

También se importa el repo público `ecrespo/OCR-data_Terremoto_Venezuela_24062026`, fijado al commit `8d503853f07f0adab9ffa08e8dd513abe699353d`.

- Lee archivos Markdown.
- Extrae filas de tablas.
- Genera una fuente por fila (`commit + path + línea + nombre`).

## Variables

```env
SOCIALCRAWL_API_KEY=
FOUND_PERSONS_CRON_SECRET=
SUPABASE_SERVICE_ROLE_KEY=
```

`SOCIALCRAWL_API_KEY` y `SUPABASE_SERVICE_ROLE_KEY` son server-only; nunca deben usar prefijo `NEXT_PUBLIC_`.

## Rutas

```txt
/encontrados                  # público
POST /api/found-persons/search # ingesta server-side protegida
```

### Auditoría de ingesta del bot

Para futuras corridas hacia el bot de Telegram, usar el script permanente:

```bash
npm run ingest:found-people:bot
```

Por defecto corre en modo dry-run y guarda un JSON en `artifacts/found-people-ingest/` con:

- candidatos aceptados
- candidatos descartados antes de publicar
- resultados sociales rechazados por el provider/parser y su razón
- errores de providers

Para subir al bot después de revisar el archivo:

```bash
FOUND_PEOPLE_BOT_INGEST_SECRET=... npm run ingest:found-people:bot --post-to-bot
```

Los resultados sociales no se publican si no tienen un nombre extraído por patrón claro. En particular, el parser no debe usar el título/caption completo como fallback de `fullName`, porque eso produce falsos positivos como “con vida” o “entre los escombros”.

Para ahorrar créditos, SocialCrawl está desactivado por defecto (`queryLimit=0`). Esto hace que la actualización normal use solo la fuente OCR/GitHub. Para auditar redes sociales manualmente, correr una búsqueda pequeña:

```bash
npm run ingest:found-people:bot -- --query-limit 1
```

Cada query de SocialCrawl consume créditos; evita `--query-limit 4` salvo que sea una auditoría deliberada.
