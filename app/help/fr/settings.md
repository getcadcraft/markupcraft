---
title: Paramètres de MarkupCraft
summary: Modifiez votre nom, la couleur et l'épaisseur des nouvelles annotations, l'endroit où le collage place les copies, et les unités des longueurs et de la position sur la feuille.
keywords: paramètres, préférences, options, nom, auteur, couleur, couleur par défaut, épaisseur de trait, épais, fin, coller, coller au pointeur, décalage, unités, métrique, millimètres, pouces, pieds, réinitialiser, rechercher dans les paramètres, trouver un paramètre
from: 08cbdc8e
---

Ouvrez {{ui:Paramètres}} avec l'engrenage de la barre supérieure, ou appuyez sur {{key:Mod+,}}. Le premier onglet, {{ui:MarkupCraft}}, contient les paramètres propres à cette application ; {{ui:Général}} contient ceux que partagent toutes les applications CadCraft (thème, barre d'outils, panneaux). Les paramètres de MarkupCraft n'existent que dans l'application : vous les modifiez ici, et ce navigateur les mémorise (voir [Ce qui reste dans ce navigateur](topic:browser-storage)). Un changement prend effet immédiatement ; il n'y a rien à enregistrer.

## Votre nom

{{ui:Nom sur les annotations}} est le nom que porte chaque nouvelle annotation et chaque réponse, et que les PDF enregistrés affichent comme auteur du commentaire. C'est le même nom que le bouton à l'extrémité droite de la barre d'état ; modifiez-le à l'un ou l'autre endroit. Les annotations déjà tracées conservent le nom avec lequel elles ont été faites. Voir [Définir votre nom d'auteur](topic:set-your-name).

## Nouvelles annotations

- **{{ui:Couleur des annotations}}** est la couleur avec laquelle commencent les nouveaux crayons, traits, flèches, rectangles, ellipses, polylignes, polygones, nuages, détails et textes (rouge au départ). Les surligneurs, notes, tampons, longueurs, surfaces et comptages conservent leurs propres couleurs, car leurs couleurs indiquent ce qu'ils sont.
- **{{ui:Traits fins}}, {{ui:Normal}}, {{ui:Traits épais}}** rendent les traits de ces mêmes annotations deux fois moins épais, tels quels, ou une moitié plus épais.

Une couleur ou une épaisseur que vous choisissez pour un outil dans {{ui:Propriétés}} (avec cet outil actif et rien de sélectionné) prime sur ces réglages. Les outils de la [boîte à outils](topic:tool-chest) conservent leur propre style. Les annotations déjà tracées ne changent pas : sélectionnez-les et modifiez-les dans {{ui:Propriétés}}.

## Coller

Où {{key:Mod+V}} place ce que vous avez copié :

- **{{ui:Au pointeur}}** (le réglage de départ) : pointeur sur la feuille, la copie tombe centrée là où il pointe. Pointeur ailleurs, elle tombe à côté de l'original.
- **{{ui:À côté de la copie}}** : toujours un peu plus bas et à droite de l'original, un cran plus loin à chaque collage.

Le bouton {{ui:Coller}} et {{key:Mod+Shift+V}} ({{ui:Coller à la même position}}) fonctionnent de la même façon avec l'un ou l'autre choix. Voir [Copier, coller et dupliquer](topic:select-and-edit#copy-paste-and-duplicate).

## Mesures

- **{{ui:Afficher les longueurs en}}** est l'unité que la boîte d'échelle de la feuille propose en premier lors d'un étalonnage à partir de deux points : pieds et pouces, pieds décimaux, pouces, mètres ou millimètres. Les feuilles déjà étalonnées conservent leur unité. Voir [Étalonner une feuille et mesurer](topic:calibrate-and-measure).
- **{{ui:Position sur la feuille}}** choisit les pouces ou les millimètres pour la position du pointeur en bas à gauche de l'écran. Il s'agit d'une position sur le papier, non d'une distance réelle.

## Réinitialiser

{{ui:Réinitialiser les paramètres de MarkupCraft}}, en bas de la boîte, remet ces paramètres, ainsi que ceux du panneau et de la barre d'outils de {{ui:Général}}, à leur état de départ. Il conserve votre nom, car celui-ci indique qui vous êtes plutôt que votre manière de travailler, et il conserve les couleurs que vous avez choisies dans le panneau de chaque outil.

## Rechercher dans les paramètres

Saisissez dans la zone **Rechercher dans les paramètres**, en haut de {{ui:Paramètres}} (ou appuyez sur {{key:Ctrl+F}} pendant que Paramètres est ouvert), pour trouver un paramètre sans savoir dans quel onglet ou quelle section il se trouve. La recherche porte sur le nom du paramètre, son texte d'aide et le nom de la section où il se trouve, dans les deux onglets. Chaque mot saisi réduit la liste ; une section dont le nom correspond affiche tout ce qu'elle contient. Pendant la recherche, la liste des sections s'efface et chaque résultat s'affiche l'un après l'autre, les parties repliées qui contiennent un résultat étant dépliées. Si rien ne correspond, Paramètres affiche « Aucun paramètre ne correspond ». Appuyez sur {{key:Esc}} pour vider la zone (appuyez à nouveau pour fermer Paramètres), ou choisissez un onglet pour revenir à l'affichage normal.
