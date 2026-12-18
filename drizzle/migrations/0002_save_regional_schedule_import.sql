CREATE OR REPLACE FUNCTION public.save_schedule_pair(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
DECLARE
  item jsonb;
  ids uuid[] := '{}';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.app_access WHERE user_id = (select auth.uid())) THEN
    RAISE EXCEPTION 'Acesso não autorizado';
  END IF;
  IF jsonb_typeof(payload->'escalas') <> 'array' OR jsonb_array_length(payload->'escalas') NOT BETWEEN 1 AND 2 THEN
    RAISE EXCEPTION 'Informe uma ou duas escalas regionais.';
  END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(payload->'escalas') LOOP
    ids := array_append(ids, public.save_schedule(item));
  END LOOP;
  RETURN jsonb_build_object('ids', to_jsonb(ids));
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.save_schedule_pair(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_schedule_pair(jsonb) TO authenticated, service_role;