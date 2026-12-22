CREATE OR REPLACE FUNCTION public.import_catalog(payload jsonb) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE item jsonb; target uuid; matches uuid[]; n integer:=0;
BEGIN
IF NOT EXISTS(SELECT 1 FROM public.app_access WHERE user_id=auth.uid()) THEN RAISE EXCEPTION 'Acesso exclusivo do proprietário.'; END IF;
IF payload->>'kind' IS NULL OR payload->>'kind' NOT IN ('employees','fleets','fixed') OR jsonb_typeof(payload->'rows') IS DISTINCT FROM 'array' OR jsonb_array_length(payload->'rows') NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Importação inválida.'; END IF;
PERFORM pg_advisory_xact_lock(hashtext('discar_catalog_import'));
FOR item IN SELECT value FROM jsonb_array_elements(payload->'rows') LOOP
 IF payload->>'kind'='employees' THEN
  SELECT array_agg(id) INTO matches FROM public.colaboradores WHERE upper(trim(codigo))=upper(trim(item->>'codigo')) AND cargo=item->>'cargo' AND regiao=item->>'regiao';
 ELSIF payload->>'kind'='fleets' THEN
  SELECT array_agg(id) INTO matches FROM public.frotas WHERE upper(trim(numero))=upper(trim(item->>'numero')) AND regiao=item->>'regiao' AND (upper(trim(numero))<>'FRET' OR upper(trim(placa))=upper(trim(item->>'placa')));
 ELSE
  SELECT array_agg(id) INTO matches FROM public.escala_fixa WHERE mes=item->>'mes' AND frota_id=(item->>'frota_id')::uuid;
 END IF;
 IF coalesce(array_length(matches,1),0)>1 THEN RAISE EXCEPTION 'Cadastro ambíguo. Corrija os registros repetidos.'; END IF;
 target:=matches[1];
 IF payload->>'kind'='employees' THEN
  IF target IS NULL THEN INSERT INTO public.colaboradores(codigo,nome,cargo,tipo_motorista,regiao,situacao) VALUES(item->>'codigo',item->>'nome',item->>'cargo',item->>'tipo_motorista',item->>'regiao',item->>'situacao');
  ELSE UPDATE public.colaboradores SET nome=item->>'nome',tipo_motorista=item->>'tipo_motorista',situacao=item->>'situacao' WHERE id=target; END IF;
 ELSIF payload->>'kind'='fleets' THEN
  IF target IS NULL THEN INSERT INTO public.frotas(numero,placa,tipo,regiao,sufixo) VALUES(item->>'numero',item->>'placa',item->>'tipo',item->>'regiao',item->>'sufixo');
  ELSE UPDATE public.frotas SET placa=item->>'placa',tipo=item->>'tipo',sufixo=item->>'sufixo' WHERE id=target; END IF;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM public.frotas WHERE id=(item->>'frota_id')::uuid AND numero=item->>'frota') THEN RAISE EXCEPTION 'Frota não cadastrada.'; END IF;
  IF target IS NULL THEN INSERT INTO public.escala_fixa(mes,frota_id,frota,equipe,saida) VALUES(item->>'mes',(item->>'frota_id')::uuid,item->>'frota',item->'equipe',item->>'saida');
  ELSE UPDATE public.escala_fixa SET equipe=item->'equipe',saida=item->>'saida' WHERE id=target; END IF;
 END IF;
 n:=n+1;
END LOOP;
RETURN n;
END; $$;
REVOKE ALL ON FUNCTION public.import_catalog(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.import_catalog(jsonb) TO authenticated;