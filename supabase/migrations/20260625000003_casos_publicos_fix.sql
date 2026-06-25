-- Fix: migration 20260625000002 created a second overload of casos_publicos
-- instead of replacing the original (CREATE OR REPLACE can't change param count).
-- Drop the no-parameter overload so both call styles resolve to the new one.

DROP FUNCTION IF EXISTS casos_publicos();
GRANT EXECUTE ON FUNCTION casos_publicos(TEXT) TO anon, authenticated;
