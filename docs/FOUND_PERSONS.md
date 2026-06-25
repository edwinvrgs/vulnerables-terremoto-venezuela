# Personas encontradas / localizadas

Este módulo ayuda a coordinadores a revisar reportes públicos de personas que podrían haber sido encontradas, localizadas, estar con vida, en refugio u hospitalizadas después del terremoto.

## Principios de seguridad

- El escaneo automático solo crea **candidatos**.
- Ningún candidato debe publicarse sin revisión humana.
- Mantener siempre la URL de la fuente original.
- No inferir fallecimientos, lesiones o identidad sensible sin una fuente explícita y verificable.
- Evitar scraping agresivo, sesiones privadas, credenciales personales o saltar controles anti-bot.
- Este dashboard contiene PII potencial y debe permanecer privado para coordinadores.

## Flujo

1. Una fuente pública se detecta por búsqueda social/web o carga manual.
2. Se guarda en `candidatos_persona_encontrada` con texto, URL y score de confianza.
3. Un coordinador revisa la fuente original.
4. Si procede, se confirma como `personas_encontradas` y se vincula en `fuentes_persona_encontrada`.
5. Duplicados o falsos positivos se marcan como `duplicada` o `descartada`.

## Proveedores de búsqueda

La integración está encapsulada en `src/lib/found-persons/search-provider.ts`.

### SocialCrawl — proveedor principal social

Si `SOCIALCRAWL_API_KEY` está configurado, el job consulta SocialCrawl como proveedor principal para redes sociales públicas:

- X/Twitter
- Instagram
- Facebook
- TikTok

Se usa el endpoint universal `/search/everywhere` con `sources=twitter,instagram,facebook,tiktok`, se conservan solo URLs sociales públicas y se guarda metadata mínima (`provider`, `query`, `platform`, `request_id`). No se guarda el payload crudo completo para reducir exposición de PII incidental.

### GitHub OCR — listas hospitalarias transcritas

También se importa como fuente candidata el repo público `ecrespo/OCR-data_Terremoto_Venezuela_24062026`, fijado al commit `8d503853f07f0adab9ffa08e8dd513abe699353d`.

- Lee solo archivos Markdown del dataset.
- Extrae filas de tablas hospitalarias OCR.
- Crea candidatos con `plataforma = github_ocr`.
- Genera `hash_fuente` por fila (`commit + path + línea + nombre`) para evitar colisiones dentro de un mismo archivo.
- No publica automáticamente personas, porque el dataset contiene PII sensible, menores, cédulas, lesiones y lecturas inciertas.

### Brave Search — fallback web

Si `BRAVE_SEARCH_API_KEY` está configurado, Brave se usa como fallback/complemento para resultados web no sociales. Los resultados de dominios sociales se descartan en este proveedor para evitar duplicar la responsabilidad de SocialCrawl.

## Variables

```env
SOCIALCRAWL_API_KEY=
BRAVE_SEARCH_API_KEY=
FOUND_PERSONS_CRON_SECRET=
SUPABASE_SERVICE_ROLE_KEY=
```

Notas:

- `SOCIALCRAWL_API_KEY` y `SUPABASE_SERVICE_ROLE_KEY` son server-only. Nunca usar prefijo `NEXT_PUBLIC_`.
- `FOUND_PERSONS_CRON_SECRET` protege `POST /api/found-persons/search` cuando se use desde cron externo.
- En producción, el endpoint de ingesta se niega a correr si falta `FOUND_PERSONS_CRON_SECRET`.

## Endpoints

- `POST /api/found-persons/search` — busca y guarda candidatos desde proveedores configurados.
- `GET /api/found-persons/candidates` — lista candidatos pendientes visibles al usuario autenticado/coordinador.
- `POST /api/found-persons/candidates` — carga manual de una fuente pública.

## Dashboard

Rutas:

```txt
/encontrados                    # público, solo confirmados vía RPC minimizada
/dashboard/personas-encontradas # privado, coordinadores
```

La página pública muestra únicamente personas revisadas y confirmadas. El dashboard privado muestra personas confirmadas y candidatos pendientes. La edición/confirmación detallada queda como siguiente iteración para mantener este PR pequeño y revisable.
