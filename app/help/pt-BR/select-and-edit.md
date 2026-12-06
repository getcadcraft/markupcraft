---
title: Selecionar, mover e alterar marcações
summary: Escolha marcações clicando ou com uma janela, mova, redimensione, faça ajuste fino com as setas, recorte, copie, cole, cole no mesmo local, duplique, exclua e desfaça.
keywords: selecionar, seleção, selecionar tudo, limpar seleção, janela, cruzamento, mover, redimensionar, grips, alças, ajuste fino, recortar, copiar, colar, colar no mesmo local, duplicar, área de transferência, outra guia, excluir, desfazer, refazer, editar
from: 30447468
---

Escolha {{ui:Selecionar}} ({{key:V}}) primeiro. Pressionar {{key:Esc}} também leva até ela: o primeiro toque limpa a seleção, e o seguinte volta para {{ui:Selecionar}}.

## Escolher marcações

:::mouse
- **Uma marcação:** clique nela. Aparecem uma caixa tracejada e alças, e {{ui:Propriedades}} mostra a marcação.
- **Adicionar ou remover uma:** mantenha {{key:Shift}} pressionada e clique.
- **Totalmente dentro de uma janela:** arraste da esquerda para a direita numa parte vazia da folha. Só as marcações inteiramente dentro da caixa são escolhidas (contorno contínuo).
- **Tocando uma janela:** arraste da direita para a esquerda. Tudo o que a caixa toca é escolhido (contorno verde tracejado).
- **Elipse ou laço no lugar da caixa:** a seta ao lado de {{ui:Selecionar}} escolhe o que um arraste desenha: {{ui:Retângulo}} (a caixa, como acima), {{ui:Elipse}} (uma elipse dentro da caixa que você arrasta) ou {{ui:Laço}} (um laço à mão livre). A mesma regra da esquerda para a direita e da direita para a esquerda vale; com a elipse ou o laço, {{key:Space}} enquanto arrasta alterna entre dentro, tocando e cerca (só o que a linha cruza). {{ui:Configurações}} › {{ui:Arrastar para selecionar}} mantém a mesma escolha.
- **Tudo nesta folha:** {{key:Mod+A}}, ou {{ui:Mais}} e depois {{ui:Selecionar tudo}} no grupo {{ui:Editar}} da barra de ferramentas.
- **Nada:** clique num ponto vazio, pressione {{key:Esc}}, ou escolha {{ui:Mais}} e depois {{ui:Limpar seleção}}.
:::

:::touch
- **Uma marcação:** toque nela.
- **Várias:** arraste um dedo por uma parte vazia da folha para desenhar uma janela. Da esquerda para a direita escolhe o que está totalmente dentro; da direita para a esquerda escolhe o que ela toca.
- Tocar com {{key:Shift}} pressionada só funciona com um teclado conectado. Sem teclado, use uma janela.
- Um dedo nunca faz pan em {{ui:Selecionar}}; use dois dedos, ou a ferramenta {{ui:Pan}}.
:::

Comentários somente leitura que vieram com o arquivo mostram uma caixa tracejada cinza e nenhuma alça. Eles podem ser selecionados e respondidos, mas não alterados.

## Mover e redimensionar

- **Mover:** arraste uma marcação selecionada. Mantenha {{key:Shift}} pressionada para mover só em múltiplos de 45°. Várias marcações selecionadas se movem juntas.
- **Redimensionar:** com uma marcação selecionada, arraste uma alça. Alças quadradas redimensionam a caixa (mantenha {{key:Shift}} para manter as proporções); alças redondas movem um ponto de canto de uma linha, polilinha, polígono, nuvem ou medição (mantenha {{key:Shift}} para 45°); alças em losango movem a ponta e a dobra de uma chamada. Traços de caneta escalam a partir da sua caixa.
- **Ajuste fino:** pressione as setas para mover a seleção um pixel da tela; mantenha {{key:Shift}} pressionada para dez pixels. Cada pressionamento é um passo de desfazer.

## Alterar o texto ou a aparência

- **Texto, chamadas e notas:** clique duas vezes na marcação, ou pressione {{key:Enter}}, ou escolha {{ui:Editar na folha}} em {{ui:Propriedades}}. Digite e depois clique fora ou pressione {{key:Mod+Enter}}. {{key:Esc}} cancela a edição.
- **Carimbos:** escolha outro carimbo em {{ui:Propriedades}} (clicar duas vezes abre {{ui:Propriedades}} para você).
- **Estilo:** {{ui:Cor}}, {{ui:Espessura da linha}}, {{ui:Preenchimento}}, {{ui:Opacidade}} e {{ui:Tamanho do texto}} em "Estilo", em {{ui:Propriedades}}. Com várias marcações selecionadas, {{ui:Propriedades}} mostra os tipos que você escolheu e altera todos de uma vez.

## Copiar, colar e duplicar

O grupo {{ui:Editar}} da barra de ferramentas tem {{ui:Copiar}} e {{ui:Colar}}; o menu {{ui:Mais}} tem todos estes, cada um com a sua tecla.

| Comando | Tecla | O que faz |
|---|---|---|
| {{ui:Recortar}} | {{key:Mod+X}} | Copia as marcações selecionadas e as exclui |
| {{ui:Copiar}} | {{key:Mod+C}} | Copia as marcações selecionadas |
| {{ui:Colar}} | {{key:Mod+V}} | Coloca uma cópia na folha em que você está (onde, abaixo) |
| {{ui:Colar no mesmo local}} | {{key:Mod+Shift+V}} | Coloca a cópia exatamente no ponto de onde foi copiada: na mesma folha, em cima do original; em outra folha, no mesmo lugar do papel |
| {{ui:Duplicar}} | {{key:Mod+D}} | Cria uma cópia da seleção um pouco abaixo e à direita, sem alterar o que você copiou antes |

**Onde o Colar põe a cópia:**

- {{key:Mod+V}} com o ponteiro na folha coloca a cópia centralizada onde está o ponteiro. Mova o ponteiro, pressione {{key:Mod+V}} de novo, e você coloca outra.
- O botão {{ui:Colar}} (com o ponteiro na barra de ferramentas), ou {{key:Mod+V}} com o ponteiro fora da folha, coloca a cópia um pouco abaixo e à direita do original. Cada colagem da mesma cópia avança um pouco mais, então as cópias nunca se escondem umas atrás das outras. Em outra folha, a primeira colagem cai onde o original estava na folha dele. Se esse ponto estiver fora da vista, a cópia cai no meio da vista.
- Para que {{key:Mod+V}} sempre cole ao lado do original, escolha {{ui:Ao lado da cópia}} em {{ui:Colar}} nas [configurações do MarkupCraft](topic:settings).

As marcações coladas ficam selecionadas, então você pode arrastá-las logo em seguida. Cada recorte, colagem ou duplicação é um passo de desfazer: {{key:Mod+Z}} remove a colagem inteira.

As cópias coladas são marcações novas: recebem o seu nome, a data de hoje, o status Aberto, nenhum número de pendência e uma conversa vazia. O tipo, a forma, o estilo, o texto e o comentário vêm junto. Comentários somente leitura que vieram com o arquivo não podem ser copiados nem recortados.

**Entre abas:** o que você copia também fica guardado neste navegador, então outra aba do MarkupCraft no mesmo navegador pode colá-lo. Copiar marcações não usa a área de transferência do computador: você não pode colá-las em outro programa, e um texto copiado de outro lugar não cola como marcação.

**Menu do botão direito:** clique com o botão direito numa marcação (ou no papel vazio) para {{ui:Recortar}}, {{ui:Copiar}}, {{ui:Colar aqui}}, {{ui:Colar no mesmo local}}, {{ui:Duplicar}}, {{ui:Excluir}}, {{ui:Salvar seleção como carimbo…}}, {{ui:Achatar na página ao salvar}}, {{ui:Inserir uma imagem aqui…}} e {{ui:Selecionar tudo}}. Clicar com o botão direito numa marcação que não está selecionada a seleciona antes. Arrastar com o botão direito ainda faz pan. Numa tela sensível ao toque, um toque longo numa marcação abre o mesmo menu (sobre um texto, ele começa a editar o texto). A tecla de menu ou {{key:Shift+F10}} abre o menu na seleção.

Conteúdo da página selecionado com a ferramenta {{ui:Conteúdo}} também copia e cola: veja [Alterar as próprias linhas, imagens e textos da página](topic:page-content).

Para copiar parte da própria página como imagem (um retângulo, uma elipse ou uma forma livre), ou como uma sobreposição transparente para outra folha ou aplicativo, veja [Copiar uma área da página, ou uma sobreposição](topic:copy-an-area).

## Excluir

Pressione {{key:Delete}} ou {{key:Backspace}}, escolha {{ui:Mais}} e depois {{ui:Excluir}} na barra de ferramentas, ou {{ui:Excluir}} em {{ui:Propriedades}}. A barra de status diz quantas foram excluídas. Comentários somente leitura do arquivo nunca são excluídos ("mantido como no arquivo").

## Desfazer e refazer

- {{key:Mod+Z}} desfaz, e {{key:Mod+Y}} ou {{key:Mod+Shift+Z}} refaz. A barra de ferramentas tem {{ui:Desfazer}} e {{ui:Refazer}}.
- A barra de status diz o que foi desfeito ("Desfeito: mover marcação.").
- Desfazer cobre cada alteração em marcações, status, respostas, itens de pendência, escalas de folha e nomes de folha, em até 500 passos.
- O histórico é limpo quando você fecha o conjunto.

## Copiar marcações para outras folhas

Para colocar o mesmo carimbo, nota ou nuvem em várias folhas, selecione-o (ou várias marcações) e escolha {{ui:Copiar para outras folhas…}} em {{ui:Propriedades}}. Marque as folhas, ou {{ui:Todas as folhas}}, e escolha {{ui:Copiar}}. Cada folha recebe uma cópia no mesmo lugar da página, assinada com o seu nome. Um único {{key:Mod+Z}} remove todas.
