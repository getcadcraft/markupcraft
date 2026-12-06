---
title: Usar o MarkupCraft com um assistente de IA
summary: Deixe seu próprio assistente de IA ou script listar as marcações de um conjunto, adicionar marcações simples, definir o status, responder e exportar a lista: permissões, conexão pelo CadCraft Studio e o registro de atividade.
keywords: ia, assistente, agente, mcp, model context protocol, script, automação, marcações, revisão, permissões, desconectar, atividade
from: 0c91d83c
---

## O que você vai aprender

Como deixar um assistente de IA (ou um script que você escreveu) trabalhar com o MarkupCraft, e como decidir o que ele pode tocar.

O MarkupCraft **não tem IA própria** e não envia nada a lugar nenhum. Você traz o assistente: qualquer programa que fale o Model Context Protocol (MCP). O MarkupCraft apenas oferece ferramentas a ele, e você escolhe quais.

## Ligar

1. Abra {{ui:Configurações}} (a engrenagem na barra do aplicativo, ou {{key:Mod+,}}) e vá para a guia {{ui:MarkupCraft}}.
2. Em {{ui:Assistentes}}, marque **Permitir que assistentes de IA e scripts usem o MarkupCraft**. Fica desligado até você fazer isso.
3. Escolha o que ele pode fazer: **Ler** já vem marcado; marque **Editar**, **Salvar** ou **Exportar** somente quando precisar.

Ferramentas fora das permissões que você marcou não são oferecidas ao assistente, e se ele pedir uma mesmo assim, o MarkupCraft recusa e registra isso no registro de atividade. Desligar a chave encerra todas as conexões de uma vez; {{ui:Redefinir configurações do MarkupCraft}} também a desliga.

## Conectar seu assistente

Os assistentes se conectam pelo **CadCraft Studio** no seu computador: o Studio executa um pequeno servidor que só este computador consegue alcançar, protegido por um token que ele gera a cada inicialização. No Studio, escolha {{ui:Conectar um assistente}} e copie o endereço e o token para o seu assistente (o Studio mostra exatamente as configurações a colar). Nunca compartilhe o token.

:::note
Uma aba do navegador não pode abrir uma conexão para um assistente: nos aplicativos de navegador, a chave não tem efeito até você usar o CadCraft Studio no seu computador.
:::

## Você continua no comando

- **Cada alteração é um passo de desfazer**, rotulado com o nome que o assistente dá a ela (por exemplo "Assistant: add cloudrect"). {{key:Mod+Z}} desfaz a última alteração do assistente por inteiro.
- **Você sabe quando um está conectado.** Um botão na barra do aplicativo mostra o nome do assistente enquanto ele está conectado; clique nele para ver o que ele pode fazer, ou para **Desconectar**.
- **Atividade.** {{ui:Configurações}} › {{ui:MarkupCraft}} › {{ui:Assistentes}} › {{ui:Atividade}} lista cada chamada: quando, qual ferramenta, e se foi concluída ou recusada. {{ui:Salvar o registro}} guarda uma cópia.

## O que um assistente pode pedir

| Ferramenta | Permissão | O que faz |
|---|---|---|
| `pdf_open` | Ler | Abre um PDF pelo `path` de uma pasta permitida, como faz {{ui:Arquivo}} › {{ui:Abrir}}, e diz quais folhas trouxe |
| `app_info`, `sheets_list` | Ler | Os conjuntos abertos, as folhas deles e quantas marcações cada uma tem |
| `markups_list` | Ler | As marcações com tipo, folha, texto, comentário, medição, status, autor e respostas, filtradas por folha, status, tipo ou autor |
| `markup_add` | Editar | Adiciona um retângulo, nuvem, elipse, caixa de texto, nota, linha ou seta a uma folha |
| `markup_status`, `markup_reply` | Editar | Define o status de uma marcação (registrado na conversa dela, assinado pelo assistente); adiciona um comentário a uma conversa |
| `markups_export` | Exportar | O CSV ou BCF da própria lista de {{ui:Marcações}}, com o que a lista mostra (com os filtros que você definiu); no Studio, pode gravar o arquivo numa pasta que você permitiu |
| `tasks_list` | Ler | As marcações que são tarefas: responsável (pessoa ou assistente), dia de entrega, estado, link e como foram fechadas. `assignee: "assistant"` lista o trabalho que espera por um assistente |
| `task_set`, `task_clear` | Editar | Transformam uma marcação em tarefa ou alteram uma (título, responsável, entrega, estado, link); tiram a tarefa |
| `tasks_check` | Editar | Fecham tarefas cuja área do desenho ou elemento do modelo realmente mudou; passe os estados dos elementos que você leu do outro aplicativo |
| `revisions_changes` | Ler | A lista simples do que mudou entre dois conjuntos de plantas abertos, para você colocar com as suas palavras |
| `pins_list`, `decision_add` | Ler, Editar | Notas de voz (duração, autor, data, legenda; nunca o som, sem transcrição) e decisões; fixa uma decisão e substitui uma anterior |
| `redline_export`, `redline_answer` | Exportar, Editar | Grava o arquivo redline para o desenhista; aplica as respostas do desenhista |

Uma marcação que um assistente adiciona leva como autor o nome que o programa do assistente se dá, seguido de "(assistant)", ou de "(assistant for <seu nome>)" depois que você definir o seu nome de revisor. As alterações de status e as respostas dele são assinadas do mesmo jeito. Cada uma é um passo de desfazer. Salvar o PDF marcado continua com você: use {{ui:Salvar}} como de costume.

Sem abrir o MarkupCraft, o servidor MCP do CadCraft lista as marcações de um PDF numa pasta que você indicar (`markups_list`), e `cadcraft info Set.pdf` as imprime na linha de comando.

## Em um servidor sem tela

O Studio pode rodar num computador Linux sem tela: `cadcraft-studio --headless --root ~/sheets --allow read,edit,save,export`. Não é preciso abrir Configurações nem escolher uma pasta: os aplicativos ligam sozinhos. O seu assistente abre o MarkupCraft com `studio_apps_open`, abre um PDF da pasta `--root` (`pdf_open`), lista as folhas e as marcações, adiciona e responde marcações, e as grava como CSV ou BCF na pasta `--root` (`markups_export`). Ele só alcança essa pasta, e só o que `--allow` nomeia. Os passos completos, a linha de comando e como um assistente se conecta estão na ajuda do Studio: **Executar o Studio em um servidor sem tela** (na tela inicial do Studio, pressione {{key:F1}}).

## Se algo não funcionar

- **O assistente não vê ferramentas do MarkupCraft:** confira se a chave está ligada nesta janela e se a janela está aberta no Studio.
- **"precisa da permissão de edição":** marque **Editar** em {{ui:Assistentes}} e peça de novo.
- **Erros "401" ou "token":** o token mudou (o Studio foi reiniciado, ou {{ui:Novo token}}). Copie o novo para as configurações do assistente.

## Começar pelo que ele pode fazer, e tarefas longas

Antes de começar, um assistente conectado pelo Studio pode pedir uma visão geral: quais aplicativos estão abertos e aceitam assistentes, o que você permitiu em cada um, o que as ferramentas de cada aplicativo podem ler, alterar, salvar ou exportar (uma linha para cada), quais delas apenas verificam, as unidades com que o aplicativo trabalha, os fluxos prontos que o acompanham, e quais ferramentas funcionam juntas (por exemplo: experimente uma alteração com uma prévia primeiro, depois rode uma verificação). Ela é montada a partir do que os aplicativos e os seus complementos permitidos oferecem agora, então nunca fica desatualizada.

O assistente também fica sabendo quando essa lista muda. Quando você abre um aplicativo, liga ou desliga assistentes, muda o que é permitido, ou permite ou retira as ferramentas de um complemento, um assistente conectado com o comando de conexão do Studio é avisado em poucos segundos e pede a nova lista por conta própria. Um que se conecta por endereço e token vê a mudança na próxima vez que pedir.

Tarefas longas informam quanto falta e podem ser interrompidas. Quando um assistente desiste de esperar uma chamada longa, o Studio também para de esperar e manda o aplicativo parar. Uma alteração que já está sendo feita é concluída, nunca fica pela metade, então continua sendo um passo que você pode desfazer. As notas de progresso chegam aos assistentes que rodam o servidor de linha de comando; pelo Studio, ainda não chegam.

## Veja também

- [Receitas para assistentes de IA](common:assistants-recipes): exemplos práticos, cada um com as ferramentas que chama.
