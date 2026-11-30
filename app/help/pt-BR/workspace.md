---
title: Um tour pela tela
summary: A barra de ferramentas, a lista de folhas, a área da folha, os cinco painéis à direita e a barra de status, pelos nomes que aparecem na tela.
keywords: tela, layout, barra de ferramentas, painéis, barra lateral, miniaturas, propriedades, barra de status, interface, tela cheia, tema, modo escuro
from: 953b3e99
---

O MarkupCraft preenche a janela do navegador. De cima para baixo e da esquerda para a direita:

## A barra no topo

A faixa fina acima de tudo pertence à família CadCraft, não ao próprio MarkupCraft. Ela tem:

- o nome do aplicativo e a versão que você está usando,
- {{ui:Sobre o MarkupCraft}}, que abre a página do aplicativo no site,
- {{ui:Ajuda}}, que abre esta ajuda em um painel lateral (ou pressione {{key:F1}}),
- {{ui:Salvar para uso off-line}}, que mantém o MarkupCraft, o leitor e o gravador de PDF e esta ajuda neste navegador para que abram sem conexão; ela então mostra "Pronto para uso offline" (veja [Trabalhar offline](common:offline)),
- o botão de modo de tela ({{ui:Tela cheia}}), e
- {{ui:Configurações}} (ou {{key:Mod+,}}), com uma guia {{ui:MarkupCraft}} para as configurações próprias deste aplicativo e {{ui:Geral}} para as que todos os aplicativos CadCraft compartilham (veja [Configurações do MarkupCraft](topic:settings)), e
- {{ui:Papel}} e {{ui:Modelo}}, os temas claro e escuro. Em {{ui:Modelo}} as folhas são desenhadas em claro sobre escuro; as suas marcações mantêm as próprias cores.

O botão de modo de tela, ou {{key:Ctrl+Shift+F}}, percorre três modos: normal, tela cheia e tela cheia com as barras ocultas. Com as barras ocultas, mova o ponteiro até a borda superior da tela (ou toque ali) e elas voltam a deslizar. Este atalho usa a tecla Control em todos os computadores, inclusive no Mac.

:::note
Em tela cheia, {{key:Esc}} também faz o navegador sair da tela cheia. Se você queria apenas cancelar um desenho, pressione {{key:Ctrl+Shift+F}} de novo para voltar à tela cheia.
:::

## A barra de ferramentas

Abaixo da barra do topo, as ferramentas estão agrupadas e rotuladas. {{ui:Arquivo}} e {{ui:Editar}} vêm primeiro na barra de ferramentas, depois os grupos de ferramentas:

| Grupo | Botões |
|---|---|
| Arquivo | {{ui:Abrir}}, {{ui:Salvar}}, {{ui:Fechar}} |
| Selecionar | {{ui:Selecionar}}, {{ui:Pan}} |
| Desenhar | {{ui:Caneta}}, {{ui:Destaque}}, {{ui:Linha}}, {{ui:Seta}}, {{ui:Retângulo}}, {{ui:Elipse}}, {{ui:Polilinha}}, {{ui:Polígono}} |
| Revisar | {{ui:Nuvem}}, {{ui:Nuvem livre}} |
| Anotar | {{ui:Chamada}}, {{ui:Texto}}, {{ui:Nota}}, {{ui:Carimbo}} |
| Medir | {{ui:Calibrar}}, {{ui:Comprimento}}, {{ui:Área}}, {{ui:Contagem}} |
| Editar | {{ui:Desfazer}}, {{ui:Refazer}}, {{ui:Copiar}}, {{ui:Colar}}, e {{ui:Mais}}: {{ui:Recortar}}, {{ui:Copiar}}, {{ui:Colar}}, {{ui:Colar no mesmo local}}, {{ui:Duplicar}}, {{ui:Excluir}}, {{ui:Selecionar tudo}}, {{ui:Limpar seleção}} |

A ferramenta que você está usando fica com aparência pressionada. Mantenha o ponteiro sobre um botão para ver a tecla dele (por exemplo "Retângulo (R)"); o menu {{ui:Mais}} lista a tecla de cada comando ao lado dele. Os botões que não podem agir no momento ficam esmaecidos: {{ui:Copiar}} até você selecionar uma marcação, {{ui:Colar}} até que algo seja copiado. Um pequeno ponto depois de {{ui:Salvar}} significa que algumas marcações ainda não foram salvas. A lista completa de teclas está em [Teclado e mouse](topic:keyboard).

Uma ferramenta continua ativa depois que você desenha com ela, para que você possa desenhar várias nuvens em sequência. Pressione {{key:Esc}} (duas vezes se a nova marcação ainda estiver selecionada) ou {{key:V}} para voltar a {{ui:Selecionar}}.

## A lista de folhas (à esquerda)

{{ui:Folhas}} lista cada página de cada PDF aberto. Cada linha mostra uma pequena imagem da folha, o nome dela, o número da folha ou o arquivo e a página, e quantas marcações ela tem. O número depois do título é a quantidade de folhas.

- Clique em uma linha para mostrar essa folha.
- Digite em {{ui:Buscar folhas}} para filtrar pelo nome da folha, número da folha ou nome do arquivo. Pressione {{key:Enter}} para abrir a primeira correspondência.

Os nomes das folhas vêm do PDF, quando ele os tem. Veja [Abrir um conjunto de folhas e mover entre folhas](topic:open-a-plan-set).

## A área da folha (no meio)

A folha em que você está trabalhando. Antes de qualquer coisa estar aberta, ela mostra "Abrir um conjunto de folhas" com um botão {{ui:Abrir PDFs}}. Solte PDFs em qualquer lugar aqui para abri-los.

Abaixo da folha, uma barra estreita tem:

- as setas da folha anterior e da próxima, e "3 de 12: A-101 — Planta baixa" (mantenha o ponteiro sobre o texto para ver o arquivo e a página),
- reduzir zoom, a caixa de zoom (digite uma porcentagem e pressione {{key:Enter}}; 100% é o tamanho real em uma tela típica), aumentar zoom,
- {{ui:Ajustar página}} e {{ui:Ajustar largura}}.

Cada folha lembra o próprio zoom enquanto o conjunto está aberto.

Quando você compara duas folhas, uma legenda aparece aqui: "Somente na folha antiga", "Somente na folha nova" e "Em ambas". Veja [Comparar duas revisões](topic:compare-revisions).

## Os painéis (à direita)

Cinco guias:

| Guia | O que mostra |
|---|---|
| {{ui:Propriedades}} | A marcação selecionada: autor, datas, valores medidos, status, assunto, texto, comentário, estilo, as respostas dela e o item da lista de pendências. Com uma ferramenta de desenho ativa e nada selecionado, as configurações que as novas marcações vão usar. Com nada selecionado e {{ui:Selecionar}} ativo, a folha: número, título, de onde o nome foi lido, tamanho do papel, escala e {{ui:Renomear folha}}. |
| {{ui:Marcações}} | Cada marcação do conjunto aberto, com filtros, e as exportações {{ui:CSV}} e {{ui:BCF}}. Veja [A lista de marcações](topic:markups-list-and-export). |
| {{ui:Lista de pendências}} | Itens numerados da lista de pendências com responsável, data de vencimento e status. Veja [Criar uma lista de pendências](topic:punch-list). |
| {{ui:Ferramentas}} | O baú de ferramentas: ferramentas salvas e com estilo. Veja [O baú de ferramentas](topic:tool-chest). |
| {{ui:Comparar}} | Sobrepõe duas folhas. Veja [Comparar duas revisões](topic:compare-revisions). |

## A barra de status (embaixo)

- À esquerda, onde o ponteiro está sobre a folha, em polegadas (ou milímetros, em [Configurações](topic:settings)) no papel.
- No meio, mensagens: o que uma ferramenta espera em seguida, o que acabou de ser salvo, por que algo foi recusado. **Leia-a quando algo não acontecer.**
- O botão de escala da folha ("Não calibrado", ou a escala). Clique nele para definir a escala. Veja [Calibrar uma folha e medir](topic:calibrate-and-measure).
- Seu nome ("Defina seu nome" até você informar um). Clique nele para alterá-lo.

## Em uma tela pequena

Abaixo de cerca de 1180 pixels de largura, os painéis ficam mais estreitos e as imagens das folhas diminuem. Em uma tela do tamanho de um celular, as partes são empilhadas: barra de ferramentas (role-a para os lados), a folha, a barra de status, os painéis e, por último, a lista de folhas na parte inferior. Um tablet na horizontal mantém o layout completo.
