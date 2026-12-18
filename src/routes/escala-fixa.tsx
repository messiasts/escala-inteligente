import { createFileRoute } from '@tanstack/react-router';
import { Workspace, searchSchema } from '@/components/discar/workspace';
export const Route=createFileRoute('/escala-fixa')({
 validateSearch:searchSchema,
 head:()=>({meta:[{title:'Escala fixa • Discar Escalas'},{name:'description',content:'Escala fixa da operação de distribuição Ambev Discar.'},{property:'og:title',content:'Escala fixa • Discar Escalas'},{property:'og:description',content:'Organize a equipe e as frotas da Ambev Discar.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component:()=> <Workspace view="fixed"/>,
});
