-- PostGIS extensions and geography columns for service-area proximity search.
-- Safe to re-run: every statement is guarded.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION ngala_set_geom()
RETURNS trigger
LANGUAGE plpgsql
AS $fn$
BEGIN
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.geom := ST_SetSRID(
      ST_MakePoint(NEW.longitude::double precision, NEW.latitude::double precision),
      4326
    )::geography;
  ELSE
    NEW.geom := NULL;
  END IF;
  RETURN NEW;
END
$fn$;

DO $migration$
DECLARE
  table_name text;
  trigger_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['Provider', 'ProviderLocation', 'GeoLocation'] LOOP
    IF to_regclass('public."' || table_name || '"') IS NOT NULL THEN
      trigger_name := 'ngala_' || lower(table_name) || '_set_geom';

      EXECUTE format(
        'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS geom geography(Point, 4326)',
        table_name
      );

      EXECUTE format(
        'UPDATE public.%I SET geom = ST_SetSRID(ST_MakePoint("longitude"::double precision, "latitude"::double precision), 4326)::geography '
        || 'WHERE geom IS NULL AND "latitude" IS NOT NULL AND "longitude" IS NOT NULL',
        table_name
      );

      EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', trigger_name, table_name);

      EXECUTE format(
        'CREATE TRIGGER %I BEFORE INSERT OR UPDATE OF "latitude", "longitude" ON public.%I '
        || 'FOR EACH ROW EXECUTE FUNCTION ngala_set_geom()',
        trigger_name,
        table_name
      );

      EXECUTE format(
        'CREATE INDEX IF NOT EXISTS %I ON public.%I USING gist (geom)',
        table_name || '_geom_gix',
        table_name
      );
    END IF;
  END LOOP;
END
$migration$;
