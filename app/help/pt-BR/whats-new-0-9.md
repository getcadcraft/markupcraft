---
title: Novidades da versão 0.9 (anterior)
summary: Notas e uma mesa de apoio que nunca são impressas, notas privadas criptografadas e uma cópia limpa para o cliente, links em lote para um conjunto inteiro de desenhos, uma ferramenta Arco com dez métodos, seguir outro revisor no Live, e uma correção para marcações excluídas que continuavam no PDF salvo.
keywords: novidades 0.9, versão anterior, novidades, o que há de novo, notas de versão, registro de alterações, 0.9, notas, mesa de apoio, notas privadas, frase-senha, criptografada, ocultar notas, mostrar notas, cópia limpa, instantâneo, links em lote, chamadas de folha, vincular folhas, bloco de título, número da folha, adendo, renumerar, link de PDF, arco, métodos de arco, arco de três pontos, raio, seguir, seguir-me, live, visão de turma, lista de pessoas, marcação excluída, dicas de tela, títulos de abas, 0.8, 0.8.1, versão, novos recursos, tarefa, tarefas, responsável, dia de entrega, atrasado, verificar agora, o que mudou, revisões, comparar, nota de voz, decisão, redline, arquivo de respostas, desenhista, assistente, mcp, problemas, idiomas, dispositivos de entrada, trackpad, linhas da barra de ferramentas, grade de propriedades, atualização
from: 751d6655
---

Esta é a lista do que mudou no MarkupCraft 0.9, em comparação com a 0.8.1. A ideia principal é que as suas notas de trabalho ficam fora da página que o cliente recebe, e um conjunto inteiro de desenhos pode ser vinculado de uma vez.

## Novidades

### Notas, mesa de apoio e notas privadas

- **A mesa de apoio.** A área em torno de cada folha é uma mesa: tudo o que for desenhado, digitado ou colado ao lado da folha é uma nota e nunca é impresso. Escolha {{ui:Mostrar a mesa de apoio}} para afastar o zoom e ter espaço, ou {{ui:Capturar para a mesa de apoio}}, arraste uma caixa, e depois {{ui:Para a mesa de apoio}} para colocar uma imagem de parte do desenho ao lado da folha. Um instantâneo é uma imagem e não muda quando a folha muda. Veja [Notas, mesa de apoio e notas privadas](topic:notes-and-pasteboard).
- **Mostrar e ocultar notas.** Qualquer marcação pode ser uma nota: defina {{ui:Novas marcações serão}} na guia {{ui:Notas}}, ou {{ui:Esta marcação é}} em {{ui:Propriedades}}. {{key:Shift+H}}, ou a chave {{ui:Notas}} sob a folha, oculta e mostra todas as notas de uma vez. As notas ficam fora da impressão, das cópias achatadas, das listas e das exportações, e outros leitores de PDF não as mostram. O seu PDF salvo as mantém para a próxima vez que você o abrir no MarkupCraft.
- **Notas privadas.** Escolha {{ui:Definir uma frase-senha}}, depois faça uma marcação {{ui:Uma nota privada}}. Ela é criptografada no arquivo com uma frase-senha de pelo menos 10 caracteres, e não há recuperação: ninguém, nem nós, consegue abri-la sem a frase-senha. {{ui:Bloquear}} guarda as notas privadas; {{ui:Manter desbloqueado neste dispositivo}} vem desligado por padrão.
- **Salvar uma cópia limpa.** {{ui:Salvar uma cópia limpa}} remove todas as notas, notas privadas e tudo o que está na mesa de apoio. Use-a para o arquivo que vai ao cliente.

### Vincular um conjunto inteiro

- **Links em lote.** Escolha {{ui:Páginas}} › {{ui:Links em lote…}}, ou {{ui:Vincular chamadas de folha…}} em {{ui:Buscar texto}} no painel {{ui:Folhas}}. O passo 1 lista o número e o nome de cada folha, como lidos do seu bloco de título; corrija os que estiverem errados. O passo 2 lista as chamadas encontradas, como `3/A-501` ou `DETAIL 2 ON A-501`. "Será vinculado" mostra a folha e a vista de cada uma, "Sem vínculo" mostra os números que nenhuma folha aberta tem, e {{ui:Criar os vínculos}} faz todos de uma vez, como um único passo de desfazer. Rode de novo depois de um adendo ou de uma renumeração; links que você fez à mão nunca são alterados. Um link com vista é salvo como link de PDF, então outros leitores abrem o detalhe também. Veja [Vínculos de folhas](topic:sheet-links).

### Desenho

- **Arco, dez métodos.** A ferramenta {{ui:Arco}} ({{key:O}}) agora tem uma caixa {{ui:Método do arco}} sobre a página, com dez maneiras de desenhar um arco, e o ângulo, o comprimento, o raio e a direção podem ser clicados ou digitados. Veja [Desenhar um arco de dez maneiras](topic:draw-an-arc).

### Trabalhar em conjunto

- **Seguir um revisor.** Numa sessão Live, escolha {{ui:Seguir}} ao lado do nome de uma pessoa, e a sua visão acompanha a dela; mover ou aproximar a sua própria visão interrompe o acompanhamento. O anfitrião pode escolher {{ui:Pedir a todos que me sigam}}. A lista de pessoas mostra a cor de cada uma, o nome, a folha em que está e quando foi a última edição dela. Veja [Seguir outro revisor numa sessão Live](topic:follow-in-live).

## Em todos os aplicativos

- As dicas de tela são tooltips do Bootstrap, a dica inicial pode ser fechada, as faixas de abas rolam quando transbordam, e os títulos de abas do navegador leem `<document> — MarkupCraft | CadCraft`.
- Um painel com várias seções abre uma e fecha as outras (um cadeado ao lado da seta mantém uma aberta); uma chave em Configurações desliga isso.
- Cada aplicativo começa com uma coleção padrão de objetos da Biblioteca.
- Unidades de peso e de temperatura estão disponíveis nas configurações de Unidades.

## Corrigido

- **Marcações removidas não ficam mais legíveis dentro do PDF salvo.** Antes, salvar tirava uma anotação excluída ou reescrita da página, mas deixava o objeto, com o seu texto, no arquivo. Agora o salvamento exclui esses objetos. Arquivos salvos por versões anteriores ainda os contêm até você salvá-los de novo.

## Limites declarados

- Os links em lote foram testados em nossos próprios conjuntos de teste. Conjuntos reais desenham balões de muitas maneiras, então, num conjunto de cliente, algumas vistas podem não ser encontradas. Folhas digitalizadas precisam de {{ui:Ler texto (OCR)…}} antes.
- Notas, notas privadas e a mesa de apoio foram testados num navegador sem interface e em nossos próprios arquivos, não com um conjunto vetorial grande e real, e não numa sessão Live real de duas pessoas. Alterar a frase-senha ainda não está implementado. Versões anteriores à 0.9 não mostram notas.
- A visão de turma é a lista de pessoas; ela não foi testada com um professor e alunos reais.
- Idiomas diferentes do inglês são rascunhos de máquina até que um falante nativo os leia.
- Os instaladores do Windows não têm assinatura de código (Mais informações, depois Executar mesmo assim); a imagem de disco do macOS não é notarizada (clique com o botão direito, depois Abrir).

## Antes: 0.8 e 0.8.1

Esta é a lista do que mudou no MarkupCraft 0.8 e 0.8.1, em comparação com a 0.7. A grande novidade é que uma marcação pode ser uma tarefa que alguém, ou o seu próprio assistente, executa, e que se fecha sozinha quando o desenho realmente muda.

### Novidades

**Marcações que agem**

- **Transforme uma marcação em tarefa.** Selecione uma ou mais marcações, abra a guia {{ui:Tarefas}} e escolha {{ui:Transformar selecionada em tarefa}}. Uma tarefa tem um título, uma pessoa ou o seu assistente conectado para executá-la, um dia de entrega opcional e um estado, e mantém o seu lugar na folha e a sua conversa. Veja [Transformar uma marcação em tarefa](topic:markups-that-act).
- **Tarefas que se fecham sozinhas.** Uma tarefa pode observar o desenho dentro da sua marcação. Abra uma revisão mais nova da folha e escolha {{ui:Verificar agora}}: se as linhas daquela área mudaram mais do que um fio de cabelo, a tarefa é marcada como Concluída, a marcação dela vira Concluída, e uma nota na conversa diz o que mudou. Um novo carimbo de data, ou linhas que se moveram menos de 1.5 point, não contam. Em vez disso, uma tarefa pode observar um elemento de modelo: o seu assistente informa o elemento com `tasks_check`, e um relatório posterior que difere, ou um elemento excluído, fecha a tarefa. Um passo de desfazer a reabre.
- **Encontre o trabalho.** Filtre a lista de {{ui:Tarefas}} por estado e por quem ela é para, incluindo {{ui:Atrasados}}; escolha {{ui:Atribuída a}} e depois {{ui:Assistente}} para ver o que espera pelo seu assistente. Uma tarefa depois do dia de entrega aparece como aviso no painel de Problemas. {{ui:CSV}} exporta a lista. As tarefas são salvas no PDF com a marcação e viajam pela sessão Live como outras propriedades de marcação.

**O que mudou, como uma lista simples**

- **Liste as alterações.** Abra a guia {{ui:Comparar}}, depois {{ui:Comparar um conjunto inteiro}}, escolha o arquivo anterior e o posterior, e escolha {{ui:Listar as alterações}}. A lista começa com uma contagem e depois cobre cada folha alterada, a maior alteração primeiro: onde está na folha, qual o tamanho (em unidades reais e também em polegadas de papel numa folha calibrada), se linhas foram acrescentadas ou removidas, quantas marcações estão ali, e quais palavras apareceram ou desapareceram. {{ui:Copiar a lista}} coloca tudo na área de transferência, e {{ui:CSV}} grava uma linha por alteração. Veja [Listar o que mudou entre revisões](topic:what-changed-in-words).

**Notas de voz e decisões**

- **Notas de voz.** Na guia {{ui:Notas}}, escolha {{ui:Gravar uma nota de voz}}, depois {{ui:Parar gravação}}; as gravações param sozinhas aos dois minutos. A nota fica fixada no centro da folha; você a arrasta para onde ela pertence e digita uma legenda em {{ui:Propriedades}}, e {{ui:Reproduzir}} na lista toca a nota. A gravação é salva dentro do PDF.
- **Decisões.** {{ui:Fixar uma decisão}} escreve uma ou duas frases na folha. Se ela substituir uma decisão anterior, escolha essa em {{ui:Ela substitui}}: a antiga continua, marcada como Substituída, e aponta para a nova. Um passo de desfazer a retira. Veja [Fixar notas de voz e decisões em uma folha](topic:voice-notes-and-decisions).

**Redline para revisão**

- **Enviar e responder.** Na guia {{ui:Tarefas}}, abra {{ui:Redline para revisão}}, digite a revisão com que as marcações são comparadas e escolha {{ui:Exportar arquivo redline}}. Você recebe um arquivo `.redline.json` com um item por marcação aberta: folha, posição (como frações da folha, para que uma nova plotagem em outro tamanho ainda se alinhe), palavras, autor, conversa e a sua tarefa. Quem fizer as alterações responde Aceita, Rejeitada ou Concluída num arquivo `.redline-answers.json`; {{ui:Carregar arquivo de respostas…}} dá a cada marcação esse status e a nota do desenhista, como um passo de desfazer. Veja [Enviar marcações ao desenhista como redline](topic:redline-to-revision).

**IA com assistentes**

- **Mais ferramentas.** Um assistente que você conectou pelo CadCraft Studio pode listar tarefas (`tasks_list`), criar ou alterar uma (`task_set`), tirar a tarefa (`task_clear`), verificar uma contra uma revisão mais nova ou um elemento (`tasks_check`) e ler a lista simples das alterações entre dois conjuntos de plantas abertos (`revisions_changes`). Ele só recebe as ferramentas que você marcou na chave Assistentes, e cada alteração é um passo de desfazer. Veja [Usar o MarkupCraft com um assistente de IA](topic:use-with-ai-assistants).

### Em todos os aplicativos

- **Idiomas.** O CadCraft Studio agora tem 54 idiomas. Dez são novos: lituano, letão, bósnio, marata, telugu, albanês, africâner, filipino, suaíli e uzbeque. Todos os idiomas que não são o inglês são rascunhos de máquina até que um falante nativo os leia.
- **Dispositivos de entrada.** {{ui:Configurações}} › {{ui:Global}} › {{ui:Dispositivos de entrada}} define o que um trackpad, os botões laterais do mouse, uma caneta, toques com o dedo, um mouse 3D, um controle de videogame ou um controlador MIDI fazem, para todos os aplicativos ou só para este. Até você alterar algo, todo dispositivo funciona como antes. Veja [Usar um trackpad, mouse 3D ou controle](common:input-devices).
- **Linhas da barra de ferramentas.** {{ui:Configurações}} › {{ui:Geral}} › {{ui:Linhas da barra de ferramentas}} tem {{ui:Quebrar}} (o padrão), {{ui:2 linhas}} e {{ui:1 linha}}, para o desenho ganhar mais espaço. Veja [Organizar os painéis](common:arrange-panels).
- **Grade de propriedades.** Os campos de Estilo de uma marcação usam a grade compartilhada, com categorias recolhíveis e colunas de rótulo e valor.
- **Painel de problemas.** Avisos do aplicativo, como uma tarefa atrasada, se reúnem num único painel de Problemas.
- **Live e complementos.** As sessões Live são descritas em [Trabalhar em conjunto ao vivo](common:work-together-live); a lista de complementos que segue a sua conta está em [Complementos e a lista da sua conta](common:addons-basics).
- **Conecte sua IA.** O CadCraft Studio é o centro do seu próprio assistente: conecte uma vez para os oito aplicativos. Os aplicativos não têm IA própria.

### Corrigido na 0.8.1

- **O Studio pode trocar de idioma enquanto roda.** Antes, o aplicativo de desktop e as edições empacotadas ficavam em inglês. Isso ainda não foi testado em todas as plataformas: avise-nos se o idioma não mudar.
- Instalações do Studio 0.8 recebem a 0.8.1 por {{ui:Configurações}} › {{ui:Atualizações}}.

### Ainda não nesta versão

- **Sem assinatura de código.** Os instaladores do Windows e a imagem .dmg do macOS ainda não têm assinatura. No Windows, se o SmartScreen bloquear o instalador, escolha {{ui:Mais informações}} e depois {{ui:Executar mesmo assim}}. No Mac, clique com o botão direito no CadCraft Studio e escolha {{ui:Abrir}}. As versões para lojas estão em espera.
- **Conectar sua IA ainda está incompleto em alguns pontos.** A conexão com um clique dentro do Studio, o conector hospedado para assistentes de navegador e a sua própria chave de API dentro do Studio não estão prometidos nesta versão. O ciclo de tarefas foi testado, mas ainda não com um assistente real.
- **Verificações de tarefa exigem o mesmo tamanho de página.** Uma folha replotada em outro tamanho não vai coincidir, então as suas tarefas não se fecham. As folhas são pareadas pelo número da folha, ou, se não houver, pela posição na página.
- **Notas de voz são apenas gravações.** Não há transcrição, e um assistente vê a duração, o autor e a legenda de uma nota, não o som. A gravação foi testada com um microfone falso num navegador sem interface; um microfone real num celular, tablet ou notebook ainda precisa ser verificado.
- **Planilhas de cálculo e motivos num PDF** ficam guardados numa entrada privada do arquivo. Um MarkupCraft mais antigo ignora essa entrada e a descarta na próxima vez que salvar o arquivo, então abra e salve esse arquivo com a 0.8 ou posterior.
- **O lado do desenhista nos redlines.** A leitura do arquivo redline pelo CadCraft e a resposta a ele ainda não estão implementadas.
- **Outros idiomas.** A barra do aplicativo em tâmil transborda em 528 px.

Todo o resto está em [O que ainda não foi implementado](topic:not-built-yet). Para a versão anterior, veja [Novidades da versão 0.7](topic:whats-new-0-7).
