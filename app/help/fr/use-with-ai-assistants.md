---
title: Utiliser MarkupCraft avec un assistant IA
summary: Laissez votre propre assistant IA ou votre script lister les annotations d'un jeu, en ajouter de simples, définir leur statut, répondre et exporter la liste : autorisations, connexion via CadCraft Studio et journal d'activité.
keywords: ia, assistant, agent, mcp, Model Context Protocol, script, automatisation, annotations, revue, autorisations, déconnexion, activité
from: 0c91d83c
---

## Ce que vous allez apprendre

Comment laisser un assistant IA (ou un script que vous avez écrit) travailler avec MarkupCraft, et décider de ce qu'il a le droit de toucher.

MarkupCraft n'a **pas d'IA propre** et n'envoie rien nulle part. Vous apportez l'assistant : tout programme qui parle le Model Context Protocol (MCP). MarkupCraft ne lui donne que des outils, et vous choisissez lesquels.

## L'activer

1. Ouvrez {{ui:Paramètres}} (l'engrenage de la barre d'application, ou {{key:Mod+,}}) et allez à l'onglet {{ui:MarkupCraft}}.
2. Sous {{ui:Assistants}}, cochez **Autoriser les assistants IA et les scripts à utiliser MarkupCraft**. Elle reste désactivée tant que vous ne la cochez pas.
3. Choisissez ce qu'il peut faire : **Lecture** est cochée par défaut ; cochez **Modification**, **Enregistrer** ou **Exporter** seulement quand vous en avez besoin.

Les outils hors des autorisations cochées ne sont pas proposés à l'assistant ; s'il en demande un malgré tout, MarkupCraft refuse et l'inscrit dans le journal d'activité. Désactiver l'interrupteur coupe toutes les connexions d'un coup ; {{ui:Réinitialiser les paramètres de MarkupCraft}} le désactive aussi.

## Connecter votre assistant

Les assistants se connectent via **CadCraft Studio** sur votre ordinateur : Studio lance un petit serveur que seul cet ordinateur peut atteindre, protégé par un jeton qu'il génère à chaque démarrage. Dans Studio, choisissez {{ui:Connecter un assistant}} et copiez l'adresse et le jeton dans votre assistant (Studio affiche les paramètres exacts à coller). Ne partagez jamais le jeton.

:::note
Un onglet de navigateur ne peut pas ouvrir de connexion pour un assistant : dans les applications de navigateur, l'interrupteur n'a aucun effet tant que vous n'utilisez pas CadCraft Studio sur votre ordinateur.
:::

## Vous gardez le contrôle

- **Chaque modification est une étape d'annulation**, étiquetée du nom de l'assistant (par exemple « Assistant : ajouter cloudrect »). {{key:Mod+Z}} annule en bloc la dernière modification de l'assistant.
- **Vous savez quand il est connecté.** Un bouton dans la barre d'application affiche le nom de l'assistant tant qu'il est connecté ; cliquez dessus pour voir ce qu'il peut faire, ou pour le **déconnecter**.
- **Activité.** {{ui:Paramètres}} › {{ui:MarkupCraft}} › {{ui:Assistants}} › {{ui:Activité}} liste chaque appel : quand, quel outil, exécuté ou refusé. {{ui:Enregistrer le journal}} en conserve une copie.

## Ce qu'un assistant peut demander

| Outil | Autorisation | Ce qu'il fait |
|---|---|---|
| `pdf_open` | Lecture | Ouvre un PDF par `path` depuis un dossier autorisé, comme le fait {{ui:Fichier}} › {{ui:Ouvrir}}, et indique les feuilles qu'il a amenées |
| `app_info`, `sheets_list` | Lecture | Les jeux ouverts, leurs feuilles et le nombre d'annotations de chacune |
| `markups_list` | Lecture | Les annotations avec leur type, feuille, texte, commentaire, mesure, statut, auteur et réponses, filtrées par feuille, statut, type ou auteur |
| `markup_add` | Modification | Ajoute à une feuille un rectangle, un nuage, une ellipse, une zone de texte, une note, une ligne ou une flèche |
| `markup_status`, `markup_reply` | Modification | Définit le statut d'une annotation (consigné dans son fil, signé par l'assistant) ; ajoute un commentaire à un fil |
| `markups_export` | Exporter | Le CSV ou le BCF de ce qu'affiche la liste {{ui:Annotations}}, avec ses filtres tels que vous les avez réglés ; dans Studio, il peut écrire le fichier dans un dossier autorisé |
| `tasks_list` | Lecture | Les annotations qui sont des tâches : responsable (personne ou assistant), jour d'échéance, état, lien, mode de clôture. `assignee: "assistant"` liste le travail en attente d'un assistant |
| `task_set`, `task_clear` | Modification | Transforme une annotation en tâche ou la modifie (titre, responsable, échéance, état, lien) ; retire la tâche |
| `tasks_check` | Modification | Clôt les tâches dont la zone de dessin liée ou l'élément de maquette a réellement changé ; transmet les états d'élément lus dans l'autre application |
| `revisions_changes` | Lecture | La liste en clair de ce qui a changé entre deux jeux de plans ouverts, pour la reformuler à votre façon |
| `pins_list`, `decision_add` | Lecture, Modification | Notes vocales (durée, auteur, date, légende ; jamais le son ni la transcription) et décisions ; épingler une décision et en remplacer une précédente |
| `redline_export`, `redline_answer` | Exporter, Modification | Écrit le fichier de corrections pour le dessinateur ; applique ses réponses |

Une annotation ajoutée par un assistant le désigne comme auteur : le nom que le programme de l'assistant se donne, suivi de « (assistant) », ou de « (assistant pour <votre nom>) » une fois que vous avez défini votre nom de réviseur. Ses changements de statut et ses réponses sont signés de la même façon. Chacun constitue une étape d'annulation. L'enregistrement du PDF annoté vous revient : utilisez {{ui:Enregistrer (S)}} comme d'habitude.

Sans ouvrir MarkupCraft, le serveur MCP CadCraft liste les annotations d'un PDF situé dans un dossier que vous indiquez (`markups_list`), et `cadcraft info Set.pdf` les affiche en ligne de commande.

## Sur un serveur sans écran

Studio peut tourner sur un ordinateur Linux sans écran : `cadcraft-studio --headless --root ~/sheets --allow read,edit,save,export`. Il n'est pas nécessaire d'ouvrir les paramètres ni de choisir un dossier : les applications démarrent d'elles-mêmes. Votre assistant ouvre MarkupCraft avec `studio_apps_open`, ouvre un PDF depuis le dossier `--root` (`pdf_open`), liste les feuilles et les annotations, ajoute et traite les annotations, et les écrit en CSV ou BCF dans le dossier `--root` (`markups_export`). Il n'atteint que ce dossier, et seulement ce que `--allow` nomme. Les étapes complètes, la ligne de commande et la façon dont un assistant se connecte figurent dans l'aide de Studio : **Exécuter Studio sur un serveur sans écran** (depuis la fenêtre d'accueil de Studio, appuyez sur {{key:F1}}).

## En cas de problème

- **L'assistant ne voit aucun outil MarkupCraft :** vérifiez que l'interrupteur est activé dans cette fenêtre, et que la fenêtre est ouverte dans Studio.
- **« a besoin de l'autorisation de modification » :** cochez **Modification** sous {{ui:Assistants}}, puis redemandez.
- **Erreurs « 401 » ou « jeton » :** le jeton a changé (Studio a redémarré, ou {{ui:Nouveau jeton}}). Copiez le nouveau dans les paramètres de l'assistant.

## Commencer par ce qu'il peut faire, et les longs travaux

Avant de commencer, un assistant connecté via Studio peut demander un aperçu : les applications ouvertes qui acceptent les assistants, ce que vous avez autorisé dans chacune, ce que chaque outil peut lire, modifier, enregistrer ou exporter (une ligne par outil), lesquels se contentent de vérifier, les unités dans lesquelles travaille l'application, les parcours prêts à l'emploi qui vont avec, et les outils qui vont ensemble (par exemple : essayer une modification avec un aperçu d'abord, puis lancer une vérification). Cet aperçu est établi à partir de ce que les applications et vos modules complémentaires autorisés offrent à l'instant : il n'est donc jamais périmé.

L'assistant est aussi informé quand cette liste change. Lorsque vous ouvrez une application, activez ou désactivez des assistants, modifiez ce qui est autorisé, ou autorisez ou retirez les outils d'un module complémentaire, un assistant connecté avec la commande de connexion de Studio en est averti en quelques secondes et demande lui-même la nouvelle liste. Celui qui se connecte par adresse et jeton voit le changement la fois suivante où il la demande.

Les longs travaux indiquent leur avancement et peuvent être arrêtés. Quand un assistant abandonne l'attente d'un long appel, Studio cesse aussi d'attendre et demande à l'application de s'arrêter. Une modification déjà en cours est menée à terme, jamais laissée à moitié faite ; elle reste donc une seule étape que vous pouvez annuler. Les notes d'avancement parviennent aux assistants qui utilisent le serveur en ligne de commande ; via Studio, elles ne leur parviennent pas encore.

## Voir aussi

- [Exemples pour assistants IA](common:assistants-recipes) : exemples détaillés, chacun avec les outils qu'il appelle.
