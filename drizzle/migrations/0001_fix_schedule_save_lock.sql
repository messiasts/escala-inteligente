CREATE OR REPLACE FUNCTION public.save_schedule(payload jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE sid uuid; fid uuid; l jsonb; n integer := 0;
BEGIN
IF NOT EXISTS (SELECT 1 FROM public.app_access WHERE user_id=(select auth.uid())) THEN RAISE EXCEPTION 'Acesso não autorizado'; END IF;
PERFORM pg_advisory_xact_lock(hashtext((payload->>'data') || (payload->>'regiao')));
SELECT id INTO sid FROM public.escalas WHERE data=(payload->>'data')::date AND regiao=payload->>'regiao';
IF sid IS NOT NULL AND NOT coalesce((payload->>'substituir')::boolean,false) THEN RAISE EXCEPTION 'Já existe uma escala neste dia. Confirme a substituição.'; END IF;
IF sid IS NULL THEN INSERT INTO public.escalas(data,regiao,pa,avulsos) VALUES ((payload->>'data')::date,payload->>'regiao',payload->>'pa',payload->'avulsos') RETURNING id INTO sid;
ELSE UPDATE public.escalas SET pa=payload->>'pa',avulsos=payload->'avulsos' WHERE id=sid; DELETE FROM public.escala_linhas WHERE escala_id=sid; END IF;
FOR l IN SELECT * FROM jsonb_array_elements(payload->'linhas') LOOP
fid := nullif(l->>'frota_id','')::uuid;
IF fid IS NULL THEN
SELECT id INTO fid FROM public.frotas WHERE numero=l->>'frota' AND regiao=payload->>'regiao' AND (numero<>'FRET' OR placa=l->>'placa') LIMIT 1;
IF fid IS NULL THEN INSERT INTO public.frotas(numero,placa,tipo,regiao,sufixo) VALUES(l->>'frota',l->>'placa',CASE WHEN l->>'frota'='FRET' THEN 'Fretada' ELSE 'Própria' END,payload->>'regiao','') RETURNING id INTO fid; END IF;
END IF;
INSERT INTO public.escala_linhas(id,escala_id,frota_id,frota,placa,saida,mapa,rota,notas,pa,parada,equipe,ordem) VALUES((l->>'id')::uuid,sid,fid,l->>'frota',l->>'placa',l->>'saida',l->>'mapa',l->>'rota',l->>'notas',(l->>'pa')::boolean,(l->>'parada')::boolean,l->'equipe',n); n:=n+1;
END LOOP;
RETURN sid;
END; $$;
REVOKE ALL ON FUNCTION public.save_schedule(jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.save_schedule(jsonb) TO authenticated;
