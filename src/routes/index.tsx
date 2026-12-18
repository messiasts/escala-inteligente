import { createFileRoute } from '@tanstack/react-router';
import { Workspace, searchSchema } from '@/components/discar/workspace';
export const Route=createFileRoute('/')({
 validateSearch:searchSchema,
 head:()=>({meta:[{title:'Painel do dia • Discar Escalas'},{name:'description',content:'Painel do dia da operação de distribuição Ambev Discar.'},{property:'og:title',content:'Painel do dia • Discar Escalas'},{property:'og:description',content:'Organize a equipe e as frotas da Ambev Discar.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component:()=> <Workspace view="dashboard"/>,
});
