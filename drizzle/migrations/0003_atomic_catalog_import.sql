CREATE OR REPLACE FUNCTION public.import_catalog(payload jsonb) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE item jsonb; target uuid; n integer := 0;
BEGIN
IF NOT EXISTS (SELECT 1 FROM public.app_access WHERE user_id=auth.uid()) THEN RAISE EXCEPTION 'Acesso exclusivo do proprietário.'; END IF;
IF payload->>'kind' NOT IN ('employees','fleets','fixed') OR jsonb_typeof(payload->'rows') IS DISTINCT FROM 'array' OR jsonb_array_length(payload->'rows') NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Importação inválida.'; END IF;
PERFORM pg_advisory_xact_lock(hashtext('discar_catalog_import'));
FOR item IN SELECT value FROM jsonb_array_elements(payload->'rows') LOOP
 target := NULLIF(item->>'id','')::uuid;
 IF payload->>'kind'='employees' THEN
  IF target IS NULL THEN INSERT INTO public.colaboradores(codigo,nome,cargo,tipo_motorista,regiao,situacao) VALUES(item->>'codigo',item->>'nome',item->>'cargo',item->>'tipo_motorista',item->>'regiao',item->>'situacao');
  ELSE UPDATE public.colaboradores SET codigo=item->>'codigo',nome=item->>'nome',cargo=item->>'cargo',tipo_motorista=item->>'tipo_motorista',regiao=item->>'regiao',situacao=item->>'situacao' WHERE id=target; IF NOT FOUND THEN RAISE EXCEPTION 'Cadastro alterado. Reimporte a planilha.'; END IF; END IF;
 ELSIF payload->>'kind'='fleets' THEN
  IF target IS NULL THEN INSERT INTO public.frotas(numero,placa,tipo,regiao,sufixo) VALUES(item->>'numero',item->>'placa',item->>'tipo',item->>'regiao',item->>'sufixo');
  ELSE UPDATE public.frotas SET numero=item->>'numero',placa=item->>'placa',tipo=item->>'tipo',regiao=item->>'regiao',sufixo=item->>'sufixo' WHERE id=target; IF NOT FOUND THEN RAISE EXCEPTION 'Cadastro alterado. Reimporte a planilha.'; END IF; END IF;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM public.frotas WHERE id=(item->>'frota_id')::uuid) THEN RAISE EXCEPTION 'Frota não cadastrada.'; END IF;
  IF target IS NULL THEN INSERT INTO public.escala_fixa(mes,frota_id,frota,equipe,saida) VALUES(item->>'mes',(item->>'frota_id')::uuid,item->>'frota',item->'equipe',item->>'saida');
  ELSE UPDATE public.escala_fixa SET equipe=item->'equipe',saida=item->>'saida' WHERE id=target AND mes=item->>'mes' AND frota_id=(item->>'frota_id')::uuid; IF NOT FOUND THEN RAISE EXCEPTION 'Equipe alterada. Reimporte a planilha.'; END IF; END IF;
 END IF;
 n:=n+1;
END LOOP;
RETURN n;
END; $$;
REVOKE ALL ON FUNCTION public.import_catalog(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_catalog(jsonb) TO authenticated;