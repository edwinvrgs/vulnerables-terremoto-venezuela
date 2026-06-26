# Personas encontradas / localizadas

Módulo mínimo para publicar una lista de personas encontradas/localizadas desde el bot `Personas Encontradas VE`.

## Fuente de datos

La fuente canónica es el bot:

- API pública: `https://bot-production-ed0b.up.railway.app/api/v1/found-people`
- Ingesta privada del bot: `POST https://bot-production-ed0b.up.railway.app/api/ingest`
- Base de datos del bot: Railway Postgres

Este módulo no usa Supabase para personas encontradas.

## Modelo público

La página `/encontrados` muestra solo:

- `fullName`
- `relevantInfo`
- `sourceUrl`

Los campos técnicos (`sourceHash`, `raw`, estados internos, dedupe) viven en el bot.

## Proveedores de ingesta

### SocialCrawl

Si `SOCIALCRAWL_API_KEY` está configurado, el script de ingesta usa `/search/everywhere` con `sources=twitter,instagram,facebook,tiktok`.

### GitHub OCR

También se importa el repo público `ecrespo/OCR-data_Terremoto_Venezuela_24062026`, fijado al commit `8d503853f07f0adab9ffa08e8dd513abe699353d`.

- Lee archivos Markdown.
- Extrae filas de tablas.
- Genera una fuente por fila (`commit + path + línea + nombre`).

## Variables

```env
SOCIALCRAWL_API_KEY=
FOUND_PEOPLE_BOT_INGEST_SECRET=
FOUND_PEOPLE_BOT_INGEST_URL=https://bot-production-ed0b.up.railway.app/api/ingest
FOUND_PEOPLE_BOT_PUBLIC_API_URL=https://bot-production-ed0b.up.railway.app/api/v1/found-people
```

`SOCIALCRAWL_API_KEY` y `FOUND_PEOPLE_BOT_INGEST_SECRET` son server-only; nunca deben usar prefijo `NEXT_PUBLIC_`.

## Rutas

```txt
/encontrados # público; lee desde la API pública del bot
```

## Auditoría de ingesta del bot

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
FOUND_PEOPLE_BOT_INGEST_SECRET=... npm run ingest:found-people:bot -- --post-to-bot
```

Los resultados sociales no se publican si no tienen un nombre extraído por patrón claro. En particular, el parser no debe usar el título/caption completo como fallback de `fullName`, porque eso produce falsos positivos como “con vida” o “entre los escombros”.

Para equilibrar cobertura y costo, cada corrida normal usa OCR/GitHub siempre y una sola búsqueda SocialCrawl compuesta (`queryLimit=1`). Esto cuesta ~20 créditos en vez de 80+ y mantiene cobertura social básica.

```bash
npm run ingest:found-people:bot -- --query-limit 2
```

Cada query de SocialCrawl consume créditos; evita subir el límite salvo que sea una auditoría deliberada.
