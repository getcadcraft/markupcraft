---
title: Sélectionner, déplacer et modifier les annotations
summary: Choisissez des annotations en cliquant ou avec une fenêtre, déplacez, redimensionnez, décalez finement, coupez, copiez, collez, collez à la même position, dupliquez, supprimez et annulez.
keywords: sélectionner, sélection, tout sélectionner, désélectionner tout, fenêtre, capture, déplacer, redimensionner, poignées, décaler finement, couper, copier, coller, coller à la même position, dupliquer, presse-papiers, autre onglet, supprimer, annuler, rétablir, modifier
from: 30447468
---

Choisissez d'abord {{ui:Sélectionner}} ({{key:V}}). {{key:Esc}} y mène aussi : le premier appui efface la sélection, le suivant rebascule sur {{ui:Sélectionner}}.

## Choisir des annotations

:::mouse
- **Une annotation :** cliquez dessus. Un cadre en pointillés et des poignées apparaissent, et {{ui:Propriétés}} l'affiche.
- **Ajouter ou retirer une annotation :** maintenez {{key:Shift}} et cliquez.
- **Entièrement dans une fenêtre :** glissez de gauche à droite sur une partie vide de la feuille. Seules les annotations entièrement comprises dans le cadre sont choisies (contour plein).
- **En contact avec une fenêtre :** glissez de droite à gauche. Tout ce que le cadre touche est choisi (contour vert en pointillés).
- **Ellipse ou lasso au lieu d'un cadre :** la flèche à côté de {{ui:Sélectionner}} choisit la forme tracée par un glissement : {{ui:Rectangle}} (le cadre, comme ci-dessus), {{ui:Ellipse}} (une ellipse inscrite dans le cadre que vous tracez) ou {{ui:Lasso}} (une boucle à main levée). La même règle de gauche à droite et de droite à gauche s'applique ; avec l'ellipse ou le lasso, {{key:Space}} pendant le glissement alterne entre intérieur, contact et une clôture (seulement ce que la ligne traverse). {{ui:Paramètres}} › {{ui:Glisser pour sélectionner}} conserve le même choix.
- **Tout ce qui est sur cette feuille :** {{key:Mod+A}}, ou {{ui:Plus}} puis {{ui:Tout sélectionner}} dans le groupe {{ui:Édition}} de la barre d'outils.
- **Rien :** cliquez sur un endroit vide, appuyez sur {{key:Esc}}, ou choisissez {{ui:Plus}} puis {{ui:Désélectionner tout}}.
:::

:::touch
- **Une annotation :** touchez-la.
- **Plusieurs :** glissez un doigt sur une partie vide de la feuille pour tracer une fenêtre. De gauche à droite, on prend ce qui est entièrement dedans ; de droite à gauche, ce qui est touché.
- Toucher avec {{key:Shift}} maintenu ne fonctionne qu'avec un clavier branché. Sans clavier, utilisez une fenêtre.
- Un seul doigt ne déplace jamais la vue dans {{ui:Sélectionner}} : utilisez deux doigts, ou l'outil {{ui:Déplacer la vue}}.
:::

Les commentaires en lecture seule fournis avec le fichier affichent un cadre gris en pointillés, sans poignées. On peut les sélectionner et y répondre, mais pas les modifier.

## Déplacer et redimensionner

- **Déplacer :** glissez une annotation sélectionnée. Maintenez {{key:Shift}} pour ne déplacer que par multiples de 45°. Plusieurs annotations sélectionnées se déplacent ensemble.
- **Redimensionner :** avec une seule annotation sélectionnée, glissez une poignée. Les poignées carrées redimensionnent le cadre (maintenez {{key:Shift}} pour garder ses proportions) ; les poignées rondes déplacent un point d'angle d'une ligne, polyligne, polygone, nuage ou mesure (maintenez {{key:Shift}} pour 45°) ; les poignées en losange déplacent la pointe et le coude d'un détail. Les tracés au crayon se redimensionnent à partir de leur cadre.
- **Décaler finement :** appuyez sur les flèches pour déplacer la sélection d'un pixel écran ; maintenez {{key:Shift}} pour dix pixels. Chaque appui compte pour une étape d'annulation.

## Modifier le texte ou l'apparence

- **Texte, détails et notes :** double-cliquez sur l'annotation, ou appuyez sur {{key:Enter}}, ou choisissez {{ui:Modifier sur la feuille}} dans {{ui:Propriétés}}. Saisissez, puis cliquez en dehors ou appuyez sur {{key:Mod+Enter}}. {{key:Esc}} annule la modification.
- **Tampons :** choisissez un autre tampon dans {{ui:Propriétés}} (un double-clic ouvre {{ui:Propriétés}} pour vous).
- **Style :** {{ui:Couleur}}, {{ui:Épaisseur du trait}}, {{ui:Remplissage}}, {{ui:Opacité}} et {{ui:Taille du texte}} sous « Style » dans {{ui:Propriétés}}. Avec plusieurs éléments sélectionnés, {{ui:Propriétés}} affiche les types que vous avez choisis et les modifie tous d'un coup.

## Copier, coller et dupliquer

Le groupe {{ui:Édition}} de la barre d'outils contient {{ui:Copier}} et {{ui:Coller}} ; son menu {{ui:Plus}} propose toutes ces commandes, chacune avec sa touche.

| Commande | Touche | Ce qu'elle fait |
|---|---|---|
| {{ui:Couper}} | {{key:Mod+X}} | Copie les annotations sélectionnées puis les supprime |
| {{ui:Copier}} | {{key:Mod+C}} | Copie les annotations sélectionnées |
| {{ui:Coller}} | {{key:Mod+V}} | Place une copie sur la feuille où vous êtes (où, voir ci-dessous) |
| {{ui:Coller à la même position}} | {{key:Mod+Shift+V}} | Place la copie exactement à l'endroit d'où elle a été copiée : sur la même feuille, par-dessus l'original ; sur une autre feuille, au même endroit sur le papier |
| {{ui:Dupliquer}} | {{key:Mod+D}} | Crée une copie de la sélection un peu plus bas et à droite, sans toucher à ce que vous avez copié auparavant |

**Où Coller place la copie :**

- {{key:Mod+V}} avec le pointeur sur la feuille centre la copie sur le pointeur. Déplacez le pointeur, appuyez à nouveau sur {{key:Mod+V}}, et vous en placez une autre.
- Le bouton {{ui:Coller}} (le pointeur est alors sur la barre d'outils), ou {{key:Mod+V}} avec le pointeur hors de la feuille, la place un peu plus bas et à droite de l'original. Chaque collage de la même copie avance un peu plus, pour que les copies ne se masquent jamais. Sur une autre feuille, le premier collage tombe à l'endroit où se trouvait l'original sur sa feuille. Si cet endroit est hors de vue, la copie tombe au milieu de la vue.
- Pour que {{key:Mod+V}} colle toujours à côté de l'original, choisissez {{ui:À côté de la copie}} sous {{ui:Coller}} dans les [Paramètres de MarkupCraft](topic:settings).

Les annotations collées sont sélectionnées, vous pouvez donc les faire glisser tout de suite. Chaque couper, coller ou dupliquer constitue une étape d'annulation : {{key:Mod+Z}} retire l'ensemble du collage.

Les copies collées sont de nouvelles annotations : elles reçoivent votre nom, la date du jour, le statut Ouvert, aucun numéro de liste de réserves et un fil de discussion vide. Leur type, leur forme, leur style, leur texte et leur commentaire sont conservés. Les commentaires en lecture seule fournis avec le fichier ne peuvent ni être copiés ni être coupés.

**Entre onglets :** ce que vous copiez est aussi conservé dans ce navigateur, pour qu'un autre onglet MarkupCraft du même navigateur puisse le coller. Copier des annotations n'utilise pas le presse-papiers de l'ordinateur : vous ne pouvez pas les coller dans un autre logiciel, et le texte copié ailleurs ne se colle pas comme annotation.

**Menu contextuel :** faites un clic droit sur une annotation (ou sur le papier vide) pour obtenir {{ui:Couper}}, {{ui:Copier}}, {{ui:Coller ici}}, {{ui:Coller à la même position}}, {{ui:Dupliquer}}, {{ui:Supprimer}}, {{ui:Enregistrer la sélection comme tampon…}}, {{ui:Aplatir dans la page à l'enregistrement}}, {{ui:Insérer une image ici…}} et {{ui:Tout sélectionner}}. Un clic droit sur une annotation non sélectionnée la sélectionne d'abord. Glisser avec le bouton droit déplace toujours la vue. Sur écran tactile, un appui long sur une annotation ouvre le même menu (sur du texte, il lance la modification du texte). La touche de menu ou {{key:Shift+F10}} l'ouvre au niveau de la sélection.

Le contenu de la page sélectionné avec l'outil {{ui:Contenu}} se copie et se colle aussi : voir [Modifier les traits, images et textes propres à la page](topic:page-content).

Pour copier une partie de la page elle-même sous forme d'image (un rectangle, une ellipse ou une forme libre), ou comme calque transparent pour une autre feuille ou application, voir [Copier une zone de la page, ou un calque](topic:copy-an-area).

## Supprimer

Appuyez sur {{key:Delete}} ou {{key:Backspace}}, choisissez {{ui:Plus}} puis {{ui:Supprimer}} dans la barre d'outils, ou {{ui:Supprimer}} dans {{ui:Propriétés}}. La barre d'état indique combien ont été supprimées. Les commentaires en lecture seule du fichier ne sont jamais supprimés (« conservé tel quel dans le fichier »).

## Annuler et rétablir

- {{key:Mod+Z}} annule, {{key:Mod+Y}} ou {{key:Mod+Shift+Z}} rétablit. La barre d'outils propose {{ui:Annuler}} et {{ui:Rétablir}}.
- La barre d'état indique ce qui a été annulé (« Annulé : déplacement d'une annotation. »).
- L'annulation couvre chaque modification des annotations, des statuts, des réponses, des éléments de liste de réserves, des échelles de feuille et des noms de feuille, jusqu'à 500 étapes.
- L'historique est effacé quand vous fermez le jeu.

## Copier des annotations sur d'autres feuilles

Pour placer le même tampon, la même note ou le même nuage sur plusieurs feuilles, sélectionnez-le (ou plusieurs annotations) et choisissez {{ui:Copier vers d'autres feuilles…}} dans {{ui:Propriétés}}. Cochez les feuilles, ou {{ui:Toutes les feuilles}}, puis choisissez {{ui:Copier}}. Chaque feuille reçoit une copie au même endroit sur la page, signée de votre nom. Un seul {{key:Mod+Z}} les retire toutes.
