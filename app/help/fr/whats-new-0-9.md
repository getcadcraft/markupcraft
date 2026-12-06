---
title: Nouveautés de MarkupCraft 0.9 (version antérieure)
summary: Notes et plan de travail qui ne s'impriment jamais, notes privées chiffrées et copie propre pour le client, liens par lot pour un jeu de plans complet, un outil Arc à dix méthodes, suivre un autre réviseur en Live, et une correction pour les annotations supprimées qui restaient dans le PDF enregistré.
keywords: nouveautés 0.9, version antérieure, notes de version, journal des modifications, notes, plan de travail, notes privées, phrase de passe, chiffré, masquer les notes, afficher les notes, copie propre, capture, liens par lot, renvois de feuilles, cartouche, numéro de feuille, addenda, renumérotation, lien PDF, arc, méthodes d'arc, arc à trois points, rayon, suivre, suivez-moi, live, vue de classe, liste des personnes, annotation supprimée, info-bulles, titres d'onglets, modifications, 0.8, 0.8.1, version, nouvelles fonctions, tâche, tâches, responsable, échéance, en retard, vérifier maintenant, ce qui a changé, révisions, comparer, note vocale, décision, corrections, fichier de réponses, dessinateur, assistant, mcp, problèmes, langues, périphériques de saisie, pavé tactile, lignes de la barre d'outils, grille des propriétés, mise à jour
from: 751d6655
---

Voici ce qui a changé dans MarkupCraft 0.9, par rapport à la 0.8.1. L'idée principale : vos notes de travail restent hors de la page que reçoit le client, et un jeu de plans complet peut être lié en une seule fois.

## Nouveautés

### Notes, plan de travail et notes privées

- **Le plan de travail.** La zone autour de chaque feuille est un bureau : tout ce qui est tracé, saisi ou collé à côté de la feuille est une note et ne s'imprime jamais. Choisissez {{ui:Afficher le plan de travail}} pour zoomer en arrière et gagner de la place, ou {{ui:Capture sur le plan de travail}}, faites glisser un cadre, puis choisissez {{ui:Sur le plan de travail}} pour placer une image d'une partie du dessin à côté de la feuille. Une capture est une image et ne change pas quand la feuille change. Voir [Notes, plan de travail et notes privées](topic:notes-and-pasteboard).
- **Afficher et masquer les notes.** Toute annotation peut être une note : réglez {{ui:Les nouvelles annotations sont}} dans l'onglet {{ui:Notes}}, ou {{ui:Cette annotation est}} dans {{ui:Propriétés}}. {{key:Shift+H}} ou le bouton {{ui:Notes}} sous la feuille masque ou affiche toutes les notes d'un coup. Les notes sont exclues de l'impression, des copies aplaties, des listes et des exports, et les autres lecteurs PDF ne les affichent pas. Votre PDF enregistré les conserve pour la prochaine fois que vous l'ouvrez dans MarkupCraft.
- **Notes privées.** Choisissez {{ui:Définir une phrase de passe}}, puis faites d'une annotation {{ui:Une note privée}}. Elle est chiffrée dans le fichier avec une phrase de passe d'au moins 10 caractères, et il n'existe aucune récupération : personne, nous compris, ne peut l'ouvrir sans la phrase de passe. {{ui:Verrouiller}} range les notes privées ; {{ui:Rester déverrouillé sur cet appareil}} est désactivé par défaut.
- **Enregistrer une copie propre.** {{ui:Enregistrer une copie épurée}} supprime toutes les notes, les notes privées et tout ce qui se trouve sur le plan de travail. Utilisez-la pour le fichier qui part chez le client.

### Lier tout un jeu

- **Liens par lot.** Choisissez {{ui:Pages}} › {{ui:Liens par lot…}}, ou {{ui:Lier les renvois de feuilles…}} sous {{ui:Rechercher du texte}} dans le panneau {{ui:Feuilles}}. L'étape 1 liste le numéro et le nom de chaque feuille tels qu'ils sont lus dans son cartouche ; corrigez ceux qui sont faux. L'étape 2 liste les renvois trouvés, comme `3/A-501` ou `DETAIL 2 ON A-501`. {{ui:Sera lié}} affiche la feuille et la vue pour chacun, {{ui:Non lié}} affiche les numéros qu'aucune feuille ouverte ne porte, et {{ui:Créer les liens}} les crée tous en une seule étape d'annulation. Relancez-le après un addendum ou une renumérotation ; les liens que vous avez faits à la main ne sont jamais modifiés. Un lien avec une vue est enregistré comme lien PDF, pour que les autres lecteurs ouvrent aussi le détail. Voir [Liens entre feuilles](topic:sheet-links).

### Dessin

- **Arc, dix méthodes.** L'outil {{ui:Arc}} ({{key:O}}) a désormais une boîte {{ui:Méthode de l'arc}} au-dessus de la page, avec dix façons de tracer un arc ; l'angle, la longueur, le rayon et le sens peuvent être cliqués ou saisis. Voir [Tracer un arc de dix façons](topic:draw-an-arc).

### Travailler ensemble

- **Suivre un réviseur.** Dans une session Live, choisissez {{ui:Suivre}} à côté du nom d'une personne : votre vue suit la sienne ; un déplacement ou un zoom de votre part l'arrête. L'hôte peut choisir {{ui:Demander à tous de me suivre}}. La liste des personnes affiche la couleur, le nom de chacun, la feuille où il se trouve et l'heure de sa dernière modification. Voir [Suivre un autre réviseur dans une session Live](topic:follow-in-live).

## Dans toutes les applications

- Les info-bulles sont des info-bulles Bootstrap, l'astuce de démarrage peut être fermée, les barres d'onglets défilent quand elles débordent, et les titres d'onglets du navigateur affichent `<document> — MarkupCraft | CadCraft`.
- Un panneau avec plusieurs sections en ouvre une et ferme les autres (un verrou à côté de la flèche en garde une ouverte) ; un interrupteur des Paramètres désactive ce comportement.
- Chaque application démarre avec une collection par défaut d'objets de la bibliothèque.
- Les unités de poids et de température sont disponibles dans les paramètres des unités.

## Corrigé

- **Les annotations supprimées ne restent plus lisibles dans le PDF enregistré.** L'enregistrement retirait auparavant une annotation supprimée ou réécrite de sa page, mais laissait l'objet, avec son texte, dans le fichier. L'enregistrement supprime désormais ces objets. Les fichiers enregistrés par les versions antérieures les contiennent encore, tant que vous ne les enregistrez pas de nouveau.

## Limites connues

- Les liens par lot ont été essayés sur nos propres jeux de test. Les vrais jeux dessinent les bulles de bien des façons : sur un jeu client, certaines vues peuvent donc être manquées. Les feuilles numérisées nécessitent d'abord {{ui:Lire le texte (OCR)…}}.
- Les notes, les notes privées et le plan de travail ont été testés dans un navigateur sans interface et sur nos propres fichiers, pas sur un grand jeu vectoriel réel, ni dans une vraie session Live à deux personnes. Le changement de phrase de passe n'est pas encore disponible. Les versions antérieures à la 0.9 n'affichent pas les notes.
- La vue de classe est la liste des personnes ; elle n'a pas encore été essayée avec un vrai enseignant et de vrais élèves.
- Les langues autres que l'anglais sont des brouillons automatiques, en attendant la relecture d'un locuteur natif.
- Les installateurs Windows ne sont pas signés numériquement (Plus d'infos, puis Exécuter quand même) ; l'image disque macOS n'est pas notariée (clic droit, puis Ouvrir).

## Version antérieure : 0.8 et 0.8.1

Voici ce qui a changé dans MarkupCraft 0.8 et 0.8.1, par rapport à la 0.7. La grande nouveauté : une annotation peut être une tâche que quelqu'un, ou votre propre assistant, réalise, et qui se clôt d'elle-même quand le dessin change réellement.

### Nouveautés

**Des annotations qui agissent**

- **Faire d'une annotation une tâche.** Sélectionnez une ou plusieurs annotations, ouvrez l'onglet {{ui:Tâches}} et choisissez {{ui:Faire de la sélection une tâche}}. Une tâche a un titre, une personne ou votre assistant connecté pour la réaliser, un jour d'échéance facultatif et un état ; elle garde sa place sur la feuille et son fil. Voir [Faire d'une annotation une tâche](topic:markups-that-act).
- **Des tâches qui se clôturent d'elles-mêmes.** Une tâche peut surveiller le dessin à l'intérieur de son annotation. Ouvrez une révision plus récente de la feuille et choisissez {{ui:Vérifier maintenant}} : si les traits de cette zone ont changé de plus d'un cheveu, la tâche passe à Terminée, son annotation devient Achevée, et une note dans le fil indique ce qui a changé. Un nouveau tampon de date, ou des traits qui ont bougé de moins de 1,5 point, ne comptent pas. Une tâche peut aussi surveiller un élément de maquette : votre assistant signale l'élément avec `tasks_check`, et un signalement ultérieur différent, ou un élément supprimé, clôt la tâche. Un seul retour en arrière la rouvre.
- **Retrouver le travail.** Filtrez la liste {{ui:Tâches}} par état et par destinataire, y compris {{ui:En retard}} ; choisissez {{ui:Confiée à}}, puis {{ui:Assistant}} pour voir ce qui attend votre assistant. Une tâche dépassée son jour d'échéance s'affiche comme avertissement dans le panneau des problèmes. {{ui:CSV}} exporte la liste. Les tâches sont enregistrées dans le PDF avec l'annotation et voyagent dans Live comme les autres propriétés d'annotation.

**Ce qui a changé, en liste simple**

- **Lister les modifications.** Ouvrez l'onglet {{ui:Comparer}}, puis {{ui:Comparer un jeu complet}}, choisissez le fichier ancien et le fichier récent, et choisissez {{ui:Lister les modifications}}. La liste commence par un total, puis couvre chaque feuille modifiée, la plus grande modification d'abord : où elle se trouve sur la feuille, son étendue (en unités réelles, comme en pouces sur le papier pour une feuille étalonnée), si des traits ont été ajoutés ou retirés, combien d'annotations s'y trouvent, et quels mots sont apparus ou ont disparu. {{ui:Copier la liste}} la place dans le presse-papiers, et {{ui:CSV}} écrit une ligne par modification. Voir [Lister ce qui a changé entre les révisions](topic:what-changed-in-words).

**Notes vocales et décisions**

- **Notes vocales.** Dans l'onglet {{ui:Notes}}, choisissez {{ui:Enregistrer une note vocale}}, puis {{ui:Arrêter l'enregistrement}} ; les enregistrements s'arrêtent d'eux-mêmes au bout de deux minutes. La note est épinglée au centre de la feuille : vous la faites glisser à son emplacement et saisissez une légende dans {{ui:Propriétés}}, et {{ui:Lire}} dans la liste la fait jouer. L'enregistrement est conservé dans le PDF.
- **Décisions.** {{ui:Épingler une décision}} écrit une ou deux phrases sur la feuille. Si elle remplace une décision antérieure, choisissez celle-ci dans {{ui:Elle remplace}} : l'ancienne reste, marquée Remplacée, et renvoie vers la nouvelle. Une étape d'annulation la retire. Voir [Épingler des notes vocales et des décisions sur une feuille](topic:voice-notes-and-decisions).

**Corrections vers la révision**

- **Envoyer et répondre.** Dans l'onglet {{ui:Tâches}}, ouvrez {{ui:Corrections vers la révision}}, saisissez la révision à laquelle se rapportent les annotations et choisissez {{ui:Exporter le fichier de corrections}}. Vous obtenez un fichier `.redline.json` avec un élément par annotation ouverte : feuille, position (en fractions de la feuille, pour qu'une nouvelle impression à une autre taille reste alignée), mots, auteur, fil et sa tâche. Celui qui réalise les modifications répond Accepté, Refusé ou Fait dans un fichier `.redline-answers.json` ; {{ui:Charger le fichier de réponses…}} donne à chaque annotation ce statut et la note du dessinateur, en une seule étape d'annulation. Voir [Envoyer les annotations au dessinateur sous forme de corrections](topic:redline-to-revision).

**Assistants IA**

- **Davantage d'outils.** Un assistant connecté via CadCraft Studio peut lister les tâches (`tasks_list`), en créer ou en modifier une (`task_set`), retirer la tâche (`task_clear`), la vérifier face à une révision plus récente ou à un élément (`tasks_check`), et lire la liste en clair des modifications entre deux jeux de plans ouverts (`revisions_changes`). Il n'obtient que les outils que vous avez cochés sous l'interrupteur Assistants, et chaque modification est une étape d'annulation. Voir [Utiliser MarkupCraft avec un assistant IA](topic:use-with-ai-assistants).

### Dans toutes les applications

- **Langues.** CadCraft Studio propose désormais 54 langues. Dix sont nouvelles : lituanien, letton, bosniaque, marathi, télougou, albanais, afrikaans, filipino, swahili et ouzbek. Toutes les langues autres que l'anglais sont des brouillons automatiques, en attendant la relecture d'un locuteur natif.
- **Périphériques de saisie.** {{ui:Paramètres}} › {{ui:Global}} › {{ui:Périphériques de saisie}} règle ce que font un pavé tactile, les boutons latéraux de votre souris, un stylet, les touchers du doigt, une souris 3D, une manette de jeu ou un contrôleur MIDI, pour toutes les applications ou seulement pour celle-ci. Tant que vous ne changez rien, chaque périphérique fonctionne comme avant. Voir [Utiliser un pavé tactile, une souris 3D ou une manette](common:input-devices).
- **Lignes de la barre d'outils.** {{ui:Paramètres}} › {{ui:Général}} › {{ui:Lignes de la barre d'outils}} propose {{ui:Retour à la ligne}} (par défaut), {{ui:2 lignes}} et {{ui:1 ligne}}, pour laisser plus de place au dessin. Voir [Disposer les panneaux](common:arrange-panels).
- **Grille des propriétés.** Les champs Style d'une annotation utilisent la grille partagée, avec des catégories repliables et des colonnes d'étiquettes et de valeurs.
- **Panneau des problèmes.** Les avertissements de l'application, comme une tâche en retard, se rassemblent dans un seul panneau des problèmes.
- **Live et modules complémentaires.** Les sessions Live sont décrites dans [Travailler ensemble en direct](common:work-together-live) ; la liste des modules complémentaires qui suit votre compte figure dans [Modules complémentaires et liste de votre compte](common:addons-basics).
- **Connecter votre IA.** CadCraft Studio est le centre de votre propre assistant : connectez-le une fois pour les huit applications. Les applications ne contiennent pas d'IA propre.

### Corrigé dans 0.8.1

- **Studio peut changer de langue pendant son exécution.** Auparavant, l'application de bureau et les éditions empaquetées restaient en anglais. Ce n'est pas encore testé sur toutes les plateformes : signalez-nous si la langue ne change pas.
- Les installations de Studio 0.8 se voient proposer la 0.8.1 via {{ui:Paramètres}} › {{ui:Mises à jour}}.

### Pas encore dans cette version

- **Non signé numériquement.** Les installateurs Windows et l'image disque .dmg macOS n'ont pas encore de signature. Sous Windows, si SmartScreen bloque l'installation, choisissez {{ui:Plus d'infos}}, puis {{ui:Exécuter quand même}}. Sur un Mac, faites un clic droit sur CadCraft Studio et choisissez {{ui:Ouvrir}}. Les versions pour boutiques sont en attente.
- **La connexion de votre IA est inachevée par endroits.** La connexion en un clic dans Studio, le connecteur hébergé pour les assistants dans le navigateur et votre propre clé d'API dans Studio ne sont pas promis pour cette version. La boucle des tâches a été testée, mais pas encore avec un vrai assistant.
- **Les vérifications de tâches exigent la même taille de page.** Une feuille réimprimée à une autre taille ne correspondra pas, donc ses tâches ne se clôturent pas. Les feuilles sont appariées par numéro de feuille, sinon par position sur le PDF.
- **Les notes vocales sont des enregistrements seulement.** Il n'y a pas de transcription, et un assistant voit la durée, l'auteur et la légende d'une note, pas le son. L'enregistrement a été essayé avec un faux micro dans un navigateur sans interface ; un vrai micro sur un téléphone, une tablette ou un ordinateur portable reste à vérifier.
- **Les feuilles de calcul et les motifs d'un PDF** sont conservés dans une entrée privée du fichier. Une version de MarkupCraft antérieure l'ignore et la supprime à son prochain enregistrement du fichier ; ouvrez et enregistrez donc un tel fichier avec la 0.8 ou une version ultérieure.
- **La face dessinateur des corrections.** La lecture par CadCraft du fichier de corrections et la réponse à celui-ci ne sont pas encore disponibles.
- **Autres langues.** La barre d'application en tamoul déborde de 528 px.

Tout le reste figure dans [Ce qui n'est pas encore disponible](topic:not-built-yet). Pour la version précédente, voir [Nouveautés de la 0.7](topic:whats-new-0-7).
