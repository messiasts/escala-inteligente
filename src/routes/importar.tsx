import { createFileRoute } from '@tanstack/react-router';
import { Workspace, searchSchema } from '@/components/discar/workspace';
export const Route=createFileRoute('/importar')({
 validateSearch:searchSchema,
 head:()=>({meta:[{title:'Importar planilha • Discar Escalas'},{name:'description',content:'Importar planilha da operação de distribuição Ambev Discar.'},{property:'og:title',content:'Importar planilha • Discar Escalas'},{property:'og:description',content:'Organize a equipe e as frotas da Ambev Discar.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component:()=> <Workspace view="import"/>,
});
