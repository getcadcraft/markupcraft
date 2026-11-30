---
title: Menus, teclas e mouse
summary: Escolha a barra de ferramentas do próprio MarkupCraft, uma barra de menus de revisão de PDF ou uma faixa de opções, dê à ferramenta sua própria tecla, mova ferramentas entre menus e defina o que a roda e os botões do mouse fazem.
keywords: estilo de menu, menus, barra de menus, barra de ferramentas, faixa de opções, guias, revisão de PDF, atalhos de teclado, teclas de atalho, teclas, personalizar, remapear, reatribuir, mouse, roda, inverter, direção do zoom, botão do meio, botão direito, pan, exportar, importar, alternar, familiar
from: d1e1c133
---

As ferramentas do MarkupCraft são as mesmas, não importa como você as acessa. Um **estilo de menu** decide apenas onde elas ficam na tela, como são chamadas ali e quais teclas as acionam. Escolha um em {{ui:Configurações}} ({{key:Mod+,}}) › {{ui:MarkupCraft}} › {{ui:Menus, teclas e mouse}}; a mudança é imediata, e este navegador a lembra.

## Os três estilos

| Estilo | O que você recebe |
|---|---|
| {{ui:MarkupCraft}} | A barra de ferramentas própria do MarkupCraft ({{ui:Arquivo}}, {{ui:Editar}}, {{ui:Selecionar}}, Desenhar, Revisar, Anotar, {{ui:Medir}}) e suas teclas de uma letra: {{key:V}} selecionar, {{key:H}} pan, {{key:P}} caneta, {{key:I}} destaque, {{key:L}} linha, {{key:A}} seta, {{key:R}} retângulo, {{key:E}} elipse, {{key:C}} nuvem, {{key:K}} chamada, {{key:T}} texto, {{key:N}} nota, {{key:S}} carimbo, {{key:M}} comprimento, {{key:Q}} área, {{key:U}} contagem. O padrão inicial. |
| {{ui:Revisão de PDF}} | Uma barra de menus ({{ui:Arquivo}}, {{ui:Editar}}, {{ui:Exibir}}, {{ui:Documento}}, {{ui:Marcação}}, {{ui:Medir}}, {{ui:Revisão}}, {{ui:Janela}}) sobre uma linha de ferramentas de revisão, com teclas organizadas como os programas de revisão de PDF organizam as suas: {{key:V}} selecionar, {{key:Shift+V}} pan, {{key:H}} destaque, {{key:Q}} chamada, {{key:N}} polígono, {{key:Shift+N}} polilinha, {{key:Shift+T}} nota, {{key:Shift+A}} arco, e as medições em {{key:Alt+Shift}}: {{key:Alt+Shift+K}} calibrar, {{key:Alt+Shift+L}} comprimento, {{key:Alt+Shift+G}} ângulo, {{key:Alt+Shift+A}} área, {{key:Alt+Shift+C}} contagem. {{key:Alt+L}} abre a lista de marcações. O botão do meio faz pan; o clique com o botão direito não. |
| {{ui:Faixa de opções}} | Guias nomeadas pelo trabalho: {{ui:Marcar}} (selecionar, desenhar, nuvens, chamadas, texto, notas, carimbos), {{ui:Medir}}, {{ui:Editar}}, {{ui:Revisão}} (a lista de marcações e suas exportações, problemas BCF, a lista de pendências, registros de campo, o baú de ferramentas, comparar), {{ui:Páginas}} e {{ui:Exibir}}, com {{ui:Arquivo}} e botões rápidos para abrir, salvar, desfazer e refazer. As ferramentas mantêm as teclas de uma letra próprias do MarkupCraft. Um botão de um painel que não está aberto abre esse painel primeiro. |

Todos os estilos mantêm as teclas {{key:Mod}}: {{key:Mod+Z}}, {{key:Mod+Y}}, {{key:Mod+S}}, {{key:Mod+O}}, {{key:Mod+P}}, {{key:Mod+C}}, {{key:Mod+X}}, {{key:Mod+V}}, {{key:Mod+D}}, {{key:Mod+A}}, {{key:Mod+F}}, {{key:Mod+0}} para ajustar página e {{key:Mod+9}} para ajustar largura; {{key:PageUp}} e {{key:PageDown}} trocam de folha.

:::tip
Uma tecla que pertence ao layout próprio do MarkupCraft, mas não ao estilo escolhido, não faz nada, e a barra de status informa para onde foi a sua ferramenta ("Em {{ui:Revisão de PDF}}, {{ui:Chamada}} é Q"). {{key:Delete}}, {{key:Esc}}, {{key:Enter}}, {{key:Tab}}, {{key:Space}} e as setas sempre mantêm o seu significado. Enquanto você digita em uma caixa de texto, de chamada ou de nota, todas as teclas são do texto, e números digitados durante um desenho ainda abrem a caixa de comprimento.
:::

## Faça do seu jeito

1. Escolha o estilo mais próximo do que você quer e clique em {{ui:Personalizar…}}.
2. Em {{ui:Teclas e menus}}, encontre uma ferramenta (a caixa de busca ajuda). Clique em {{ui:Adicionar uma tecla}} e pressione a tecla, ou duas teclas em sequência para uma tecla de duas letras. Clique em uma tecla para removê-la.
3. Com a barra de menus, {{ui:Onde fica}} move a ferramenta para outro menu, ou para {{ui:Só por teclas}}.
4. Em {{ui:Mouse}}, defina a roda e os botões que fazem pan na folha.
5. Dê um nome a ele e clique em {{ui:Salvar}}.

Salvar um estilo integrado cria a sua própria cópia ("Minha Revisão de PDF"); o estilo integrado nunca muda. Uma tecla atribuída a duas ferramentas aparece em vermelho e precisa ser corrigida antes de você poder salvar.

## Mouse

- **Roda do mouse**: {{ui:Rolar para cima aproxima}} (o padrão) ou {{ui:Rolar para cima afasta}}, e a velocidade. Um pinçamento no trackpad sempre aproxima ou afasta no sentido em que os dedos se movem.
- **Fazer pan na folha com**: o botão do meio, o botão direito ou ambos. {{key:Space}} com arrastar, e a ferramenta {{ui:Pan}}, sempre fazem pan; o botão esquerdo desenha e seleciona, então marcá-lo não altera nada aqui.
- O MarkupCraft não tem vista 3D, então os botões 3D não fazem nada aqui.

## Leve com você

{{ui:Exportar}} salva o estilo em uso como um pequeno arquivo `.ccinput.json`; {{ui:Importar…}} adiciona um, vindo de outro computador ou de um colega. Um arquivo importado só pode apontar para as ferramentas do próprio MarkupCraft: qualquer outra coisa nele fica de fora e é contada na barra de status. {{ui:Excluir este estilo}} remove um estilo seu.

:::note
Estas configurações ficam neste navegador. {{ui:Usar este estilo em todos os aplicativos}}, sob os cartões de estilo, faz com que todos os aplicativos abram no estilo correspondente: {{ui:Revisão de PDF}} vai com os estilos de barra de menus dos outros aplicativos, {{ui:Faixa de opções}} com as faixas de opções deles, a barra de ferramentas própria do MarkupCraft com a deles. Um aplicativo sem estilo correspondente mantém o seu.
:::

:::tip
Os estilos de interface em {{ui:Configurações}} › {{ui:Global}} › {{ui:Estilo de interface}} ({{ui:Faixa de opções e navegador do projeto}}, {{ui:Caixa de ferramentas e caixa de informações}}) montam a faixa de opções a partir das guias do estilo {{ui:Faixa de opções}} e a caixa de ferramentas a partir da barra de ferramentas do MarkupCraft, para que cada ferramenta funcione do mesmo jeito neles.
:::

Relacionados: [Teclado e mouse](topic:keyboard) · [Configurações do MarkupCraft](topic:settings) · [Vindo de outro software de marcação](topic:coming-from)
