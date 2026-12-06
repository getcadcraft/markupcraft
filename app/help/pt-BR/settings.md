---
title: Configurações do MarkupCraft
summary: Altere seu nome, a cor e a espessura de linha de novas marcações, para onde a colagem põe as cópias, e as unidades dos comprimentos e da posição na folha.
keywords: configurações, preferências, opções, nome, autor, cor, cor padrão, espessura da linha, largura da linha, grossa, fina, colar, colar no ponteiro, deslocamento, unidades, métrico, milímetros, polegadas, pés, redefinir, pesquisar configurações, encontrar uma configuração
from: 08cbdc8e
---

Abra {{ui:Configurações}} pela engrenagem na barra superior, ou pressione {{key:Mod+,}}. A primeira guia, {{ui:MarkupCraft}}, reúne as configurações deste aplicativo; {{ui:Geral}} reúne as que todos os aplicativos da CadCraft compartilham (tema, barra de ferramentas, painéis). As configurações do MarkupCraft existem só neste aplicativo: você as altera aqui, e este navegador as guarda (veja [O que fica neste navegador](topic:browser-storage)). Uma alteração vale de imediato; não há nada para salvar.

## Seu nome

{{ui:Nome nas marcações}} é o nome que cada nova marcação e resposta leva, e que os PDFs salvos mostram como autor do comentário. É o mesmo nome do botão no lado direito da barra de status; altere-o em qualquer um dos dois lugares. Marcações já desenhadas mantêm o nome com que foram feitas. Veja [Definir seu nome de autor](topic:set-your-name).

## Novas marcações

- **{{ui:Cor da marcação}}** é a cor com que começam as novas canetas, linhas, setas, retângulos, elipses, polilinhas, polígonos, nuvens, chamadas e textos (vermelho no início). Marca-textos, notas, carimbos, comprimentos, áreas e contagens mantêm as próprias cores, porque as cores deles dizem o que são.
- **{{ui:Linhas finas}}, {{ui:Normal}}, {{ui:Linhas grossas}}** deixam as linhas dessas mesmas marcações com metade da largura, como estão, ou com metade a mais de largura.

Uma cor ou espessura que você escolher para uma ferramenta em {{ui:Propriedades}} (com a ferramenta ligada e nada selecionado) prevalece sobre estas. Ferramentas da [caixa de ferramentas](topic:tool-chest) mantêm o próprio estilo. Marcações já desenhadas não mudam: selecione-as e altere-as em {{ui:Propriedades}}.

## Colar

Onde {{key:Mod+V}} põe o que você copiou:

- **{{ui:No ponteiro}}** (o início): com o ponteiro na folha, a cópia cai centralizada para onde ele aponta. Com o ponteiro em outro lugar, cai ao lado do original.
- **{{ui:Ao lado da cópia}}**: sempre um pouco abaixo e à direita do original, um passo a mais a cada colagem.

O botão {{ui:Colar}} e {{key:Mod+Shift+V}} ({{ui:Colar no mesmo local}}) funcionam do mesmo jeito com qualquer uma das opções. Veja [Copiar, colar e duplicar](topic:select-and-edit#copy-paste-and-duplicate).

## Medições

- **{{ui:Mostrar comprimentos em}}** é a unidade que a caixa de escala oferece primeiro quando você calibra a partir de dois pontos: pés e polegadas, pés decimais, polegadas, metros ou milímetros. Folhas que você já calibrou mantêm a unidade delas. Veja [Calibrar uma folha e medir](topic:calibrate-and-measure).
- **{{ui:Posição na folha}}** escolhe polegadas ou milímetros para a posição do ponteiro no canto inferior esquerdo da tela. É uma posição no papel, não uma distância real.

## Redefinir

{{ui:Redefinir configurações do MarkupCraft}} na parte de baixo da caixa devolve estas configurações, e as configurações de painel e barra de ferramentas em {{ui:Geral}}, ao estado inicial. Mantém o seu nome, porque ele diz quem você é, e não como prefere trabalhar, e mantém as cores que você escolheu no painel de cada ferramenta.

## Pesquisar nas configurações

Digite na caixa **Pesquisar configurações**, no topo de {{ui:Configurações}} (ou pressione {{key:Ctrl+F}} com Configurações aberta), para encontrar uma configuração sem saber em qual guia ou seção ela está. A busca olha o nome da configuração, o texto de ajuda dela e o nome da seção em que ela está, nas duas guias. Cada palavra que você digita reduz a lista; uma seção cujo próprio nome combina mostra tudo o que há nela. Enquanto você pesquisa, a lista de seções sai de cena e cada resultado aparece um após o outro, com as partes recolhidas que contêm um resultado abertas. Se nada combinar, Configurações diz "Nenhuma configuração corresponde". Pressione {{key:Esc}} para limpar a caixa (pressione de novo para fechar Configurações), ou escolha uma guia para voltar à visão normal.
