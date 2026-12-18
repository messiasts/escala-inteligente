# Sistema de Escala de Distribuição — Ambev Discar

## O que as planilhas atuais mostram

- **Escala fixa do mês**: equipe padrão de cada frota (motorista + 2 ajudantes), com nomes e placas buscados por fórmulas numa aba "BD". Parte dos nomes foi digitada por cima das fórmulas, então o padrão já não é uniforme.
- **Escala do dia 17.12 (PD)**: 36 linhas, uma por frota (32 próprias e 4 fretadas "FRET"), com Frota, Placa, Saída, Mapa, Motorista, Ajudante 1, 2 e 3, Rota e Notas. Diaristas ficam pintados de amarelo. No topo há a lista "Frotas PA".
- **Fora da escala**: lista solta no rodapé, sem dizer o motivo (folga, falta ou atestado), com erros "#N/A" nas colunas Mapa e Rota.
- **Escala do dia 18.12 (PD), o modelo de importação**: uma única aba, 31 frotas em rota, sem coluna "Ajudante 3" (por isso Rota e Notas ficam uma coluna antes em relação ao dia 17.12), sem fretadas e sem diaristas. Em "Fora da escala" há 4 frotas paradas com a equipe completa (12, 15, 27 e 30) e 7 pessoas avulsas. A lista "Frotas PA" mudou de um dia para o outro.
- **Listagem de empregados**: 119 pessoas — 76 ajudantes, 38 motoristas de caminhão, 5 motoristas puxadores; 84 em Presidente Dutra e 35 em Colinas; 5 afastados.
- **Divergências**: os códigos da listagem não são os mesmos usados na escala, e cerca de 20 nomes estão escritos de forma diferente entre as planilhas.

## Novo modelo proposto

Um sistema na web, com a identidade azul e branca da logo Ambev Discar, substituindo as fórmulas por cadastros e telas.

```text
Importar arquivo do dia  ->  Conferência  ->  Escala do dia (editável)  ->  Exportar Excel / imprimir
                                   |
            Cadastros: Colaboradores | Frotas | Escala fixa do mês
```

### Telas

1. **Painel do dia** — data, total de frotas em rota, colaboradores escalados e contadores de Folga, Falta, Atestado, Afastado e Sem escala.
2. **Escala do dia** — uma linha por frota, na mesma ordem do modelo de 17.12: Frota, Placa, Saída, Mapa, Motorista, Ajudante 1, 2 e 3, Rota, Notas.
   - Edição direto na linha: trocar motorista ou ajudante escolhendo da lista, mudar horário, mapa, rota e notas.
   - Diaristas destacados em amarelo; frotas fretadas e frotas PA com etiqueta própria.
   - Aviso quando a mesma pessoa aparece em duas frotas ou quando uma frota fica sem motorista.
   - Filtro por região (Presidente Dutra / Colinas) e busca por nome, frota ou rota.
3. **Fora da escala** — todos os colaboradores que não estão em nenhuma frota no dia, cada um com o motivo marcado por cor: Folga, Falta, Atestado, Afastado ou Disponível. Frotas paradas também aparecem aqui.
4. **Importar** — envio do arquivo "ESCALA D DIA dd.mm.aa (PD)". O sistema lê, mostra uma conferência (linhas lidas, nomes não reconhecidos, frotas novas) e só então grava a escala.
5. **Escala fixa do mês** — equipe padrão por frota, usada para sugerir quem está fora da escala e para preencher frotas sem equipe no arquivo.
6. **Colaboradores** — lista separada por cargo (Motorista / Ajudante) e por região, com situação (ativo, afastado).
7. **Frotas** — número, placa, tipo (própria, fretada), marcação N/TN, PA e região.
8. **Exportar** — gera um novo arquivo Excel da escala do dia no layout do modelo, com a área "Fora da escala" já com os motivos, além de versão para impressão.

### Como a importação funciona

- O sistema localiza a linha de títulos (Frota, Placa, Saída, Mapa, Motorista, Ajudante…, Rota) em vez de depender de posição fixa, para tolerar colunas a mais, como "Ajudante 3".
- Lê a data do topo e a lista "Frotas PA".
- Tudo acima de "FORA DA ESCALA" vira linha de frota; tudo abaixo vira colaborador ou frota fora da escala.
- Frotas com o mesmo número e marcação diferente, como "29" e "29(N)", são tratadas como frotas distintas.
- Em "Fora da escala", a equipe que aparece na linha de uma frota parada fica ligada a essa frota; os nomes sem frota entram como avulsos. Os erros "#N/A" de Mapa e Rota são ignorados.
- O código da escala se repete entre motoristas e ajudantes (o código 3 é um motorista e também um ajudante), então o reconhecimento usa código + função.
- Cada pessoa é reconhecida pelo código da escala e, se faltar, pelo nome. Quem não for reconhecido aparece na conferência para você escolher o colaborador certo ou marcar como diarista.
- Quem está no cadastro e não aparece em nenhuma frota entra em "Fora da escala" como "Disponível" (ou "Afastado", se assim constar no cadastro), pronto para você marcar Folga, Falta ou Atestado.
- Reimportar o mesmo dia pergunta antes de substituir a escala já editada.

## Dados iniciais

- **Colaboradores**: os 119 da listagem, com código da listagem, nome completo, cargo, região, admissão e situação. O código e o nome curto usados na escala vêm da aba "BD".
- **Cargos**: Motorista (caminhão e puxador, com o tipo guardado) e Ajudante.
- **Regiões**: Presidente Dutra e Colinas.
- **Frotas**: as 32 da aba "BD" mais as que aparecem na escala de 17.12, com a placa em uso na escala do dia quando houver diferença.
- **Escala fixa de dezembro** e as escalas de **17.12** e **18.12** já carregadas.
- Os cerca de 20 nomes divergentes entram numa lista de pendências para você confirmar o par correto.

## Pontos assumidos

- O arquivo de 18.12 é o modelo de importação, e o de 17.12 também será aceito, já que a única diferença de layout é a coluna "Ajudante 3". A aba extra "COLINAS" do arquivo de 17.12 não é importada.
- A escala de 18.12 entra já carregada, junto com a de 17.12, para você ver a comparação entre os dois dias.
- Acesso único: só você entra, com e-mail e senha. Não haverá cadastro aberto para outras pessoas; sem login, nenhuma tela ou dado aparece.
- Motoristas puxadores ficam junto dos motoristas, com o tipo identificado.

## Detalhes técnicos

- Aplicação web (TanStack Start) com Lovable Cloud para banco de dados e login.
- Tabelas: `regioes`, `colaboradores` (cargo, tipo de motorista, região, código da listagem, código da escala, nome curto, situação), `frotas` (número, placa, tipo, sufixo N/TN, PA, região), `escala_fixa` (mês, frota, motorista, ajudantes), `escalas` (data, região), `escala_linhas` (frota, placa, saída, mapa, rota, notas), `escala_alocacoes` (linha, colaborador ou nome de diarista, função), `ausencias` (data, colaborador, motivo: folga, falta, atestado, afastado, disponível).
- Acesso às tabelas restrito ao usuário autenticado; uma única conta, com criação de novas contas desativada depois do primeiro cadastro. Sem tabela de papéis, pois não há níveis de acesso.
- Leitura e geração de Excel no navegador com a biblioteca SheetJS/ExcelJS; exportação formatada com as cores da marca.
- Testes automatizados para as regras de importação: leitura dos arquivos de 17.12 e 18.12 (com e sem "Ajudante 3"), divisão frotas / fora da escala, frotas "29" e "29(N)" separadas, reconhecimento por código + função e por nome, detecção de pessoa duplicada.
- Logo enviada como asset do app e base das cores (azul #1C3F94 e branco).

## Ideias opcionais

- Histórico de folgas, faltas e atestados por colaborador, com relatório mensal.
- Gerar a escala do dia seguinte a partir da escala fixa, sem arquivo.
- Envio da escala em PDF por WhatsApp ou e-mail.
