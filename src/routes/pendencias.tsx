import { createFileRoute } from '@tanstack/react-router';
import { Workspace, searchSchema } from '@/components/discar/workspace';
export const Route=createFileRoute('/pendencias')({
 validateSearch:searchSchema,
 head:()=>({meta:[{title:'Conferência de nomes • Discar Escalas'},{name:'description',content:'Conferência de nomes da operação de distribuição Ambev Discar.'},{property:'og:title',content:'Conferência de nomes • Discar Escalas'},{property:'og:description',content:'Organize a equipe e as frotas da Ambev Discar.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component:()=> <Workspace view="pending"/>,
});
