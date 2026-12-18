import { createFileRoute } from '@tanstack/react-router';
import { Workspace, searchSchema } from '@/components/discar/workspace';
export const Route=createFileRoute('/fora-da-escala')({
 validateSearch:searchSchema,
 head:()=>({meta:[{title:'Fora da escala • Discar Escalas'},{name:'description',content:'Fora da escala da operação de distribuição Ambev Discar.'},{property:'og:title',content:'Fora da escala • Discar Escalas'},{property:'og:description',content:'Organize a equipe e as frotas da Ambev Discar.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component:()=> <Workspace view="outside"/>,
});
