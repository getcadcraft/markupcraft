---
title: Étalonner une feuille et mesurer
summary: Réglez l'échelle de chaque feuille à partir d'un préréglage ou d'une cote connue, puis mesurez les longueurs, les surfaces avec leur périmètre, et les comptages.
keywords: étalonner, échelle, régler l'échelle, mesurer, longueur, distance, cote, surface, pieds carrés, périmètre, comptage, métré, quantité, règle, arithmétique, calcul, plus, fraction
from: bb4335da
---

Les longueurs et les surfaces nécessitent de connaître l'échelle de la feuille. MarkupCraft conserve une échelle **par feuille** : étalonnez chaque feuille que vous mesurez. Les comptages ne nécessitent aucune échelle.

La barre d'état affiche l'échelle de la feuille courante, ou « Non étalonnée ».

## Choisir une échelle dans la liste

Utilisez cette méthode lorsque le PDF est à taille réelle (une feuille de 24 × 36 imprimée à 24 × 36) et que le dessin indique son échelle.

1. Cliquez sur le bouton d'échelle de la barre d'état (« Non étalonnée »). La boîte « Échelle de la feuille » s'ouvre.
2. Sous {{ui:Échelle}}, choisissez l'échelle : architecturale (1/32" = 1'-0" à 3" = 1'-0"), ingénieur (1" = 10' à 1" = 100') ou métrique (1:1 à 1:1000).
3. Choisissez {{ui:Régler l'échelle}}.

Résultat : la barre d'état affiche l'échelle, par exemple `1/4" = 1'-0"`. Les échelles architecturales affichent les longueurs en pieds et pouces, les échelles d'ingénieur en pieds décimaux, les échelles métriques jusqu'à 1:50 en millimètres et à partir de 1:100 en mètres.

:::warning
Un préréglage n'est juste que si le PDF n'a pas été réduit. Un jeu à demi-échelle, ou une feuille réglée sur « {{ui:Page entière}} » lors de sa création, se mesure mal avec un préréglage. Étalonnez plutôt à partir d'une cote connue, et vérifiez une cote dans tous les cas.
:::

## Étalonner à partir d'une cote connue

Utilisez cette méthode pour les jeux à demi-échelle, les feuilles numérisées, les détails à des échelles inhabituelles, ou pour vérifier un préréglage.

1. Trouvez une cote longue en laquelle vous avez confiance, ou une barre d'échelle graphique.
2. Choisissez {{ui:Étalonner}} dans le groupe {{ui:Mesurer}} (ou choisissez {{ui:Choisir deux points}} dans la boîte « Échelle de la feuille »).
3. Cliquez sur une extrémité de la cote, puis sur l'autre. (Ou glissez d'une extrémité à l'autre.) Zoomez d'abord pour gagner en précision ; {{key:Shift}} maintient la ligne par pas de 45°.
4. La boîte indique la distance entre les points sur le papier et demande « Quelle est leur distance réelle ? ». Saisissez la {{ui:Distance réelle}}, par exemple `24'-0"`, `12' 6 1/2"`, `7.2 m` ou `900 mm`.
5. Choisissez l'affichage des longueurs sous {{ui:Afficher les longueurs en}} : {{ui:Pieds et pouces}}, {{ui:Pieds décimaux}}, {{ui:Pouces}}, {{ui:Mètres}} ou {{ui:Millimètres}}.
6. Choisissez {{ui:Régler l'échelle}}.

Résultat : la barre d'état affiche « Étalonnée : 24'-0" sur 1.00 in » (la longueur réelle et la longueur sur le papier), et l'outil avec lequel vous alliez mesurer revient. Toutes les façons de saisir une longueur figurent dans [Unités et longueurs](topic:units-and-scales).

La distance réelle peut aussi être un petit calcul : `12'6"+3/4"`, `(24'-0")/3` ou `2*450mm`. Utilisez `+ - * /` et les parenthèses ; un nombre sans unité compte dans l'unité choisie sous {{ui:Afficher les longueurs en}} (pieds pour {{ui:Pieds et pouces}}). {{ui:Régler l'échelle}} utilise le résultat.

Si MarkupCraft ne peut pas lire ce que vous avez saisi, la boîte l'indique : « Ce n'est pas une longueur que MarkupCraft comprend. Essayez 24'-0", 12' 6 1/2", 7.2 m ou 900 mm. » Un calcul qu'il ne peut pas résoudre indique pourquoi et où, par exemple « Une parenthèse n'est pas fermée (caractère 5). »

## Mesurer une longueur

1. Choisissez {{ui:Longueur}} ({{key:M}}).
2. Cliquez sur le début, puis sur la fin. Ou glissez du début à la fin. {{key:Shift}} la maintient par pas de 45°.

Résultat : une ligne de cote avec des traits et la longueur inscrite dessus. La barre d'état la répète (« Longueur : 12'-6 1/2" (1/4" = 1'-0") »), et {{ui:Propriétés}} l'affiche sous {{ui:Longueur}}. Les pieds et pouces sont arrondis au 1/16" le plus proche.

Si la feuille n'a pas encore d'échelle, choisir {{ui:Longueur}} bascule sur {{ui:Étalonner}}, et la barre d'état l'explique : « Étalonnez d'abord cette feuille : choisissez deux points distants d'une longueur connue, ou réglez son échelle. Mesurez ensuite. » Une fois l'échelle réglée, {{ui:Longueur}} revient.

## Afficher la valeur sans fond

La valeur d'une mesure se place normalement sur une petite pastille de la couleur du papier, pour que la ligne de cote ne traverse pas les chiffres. Sur un plan chargé, cette pastille peut masquer les traits ou le texte placés dessous.

1. Sélectionnez la mesure (ou choisissez d'abord l'outil, pour le régler pour toutes les nouvelles).
2. Dans {{ui:Propriétés}}, sous « Style », décochez {{ui:Arrière-plan de l'étiquette}}.

Résultat : la pastille disparaît et le dessin apparaît autour des chiffres. La valeur d'une longueur se place juste au-dessus de sa ligne, pour que la ligne ne la traverse pas. Cela vaut pour {{ui:Longueur}}, {{ui:Angle}}, {{ui:Surface}} et {{ui:Compter}}, est enregistré dans le PDF, et MarkupCraft mémorise le réglage de l'outil dans ce navigateur. Recochez {{ui:Arrière-plan de l'étiquette}} pour faire revenir la pastille.

## Dessiner à l'échelle

Sur une feuille étalonnée, vous pouvez saisir des longueurs réelles pendant le tracé d'une {{ui:Ligne}}, d'une {{ui:Flèche}}, d'une {{ui:Longueur}}, d'une {{ui:Polyligne}}, d'un {{ui:Polygone}}, d'un {{ui:Nuage libre}}, d'une {{ui:Surface}} ou d'un espace :

1. Cliquez sur le premier point.
2. Orientez le segment suivant et saisissez sa longueur, par exemple `16` (dans l'unité de la feuille), `12'6"` ou `3.5 m`. Une boîte s'ouvre près du pointeur pendant la saisie.
3. Appuyez sur {{key:Enter}}. Le point se place à cette distance, dans la direction du pointeur.

Pour fixer la direction exactement, ajoutez `<` et un angle en degrés : `8 < 90` va 8 pieds tout droit vers le haut, `4<0` vers la droite, `10 < 225` vers le bas et à gauche, tel que la feuille est vue (pages tournées comprises). Continuez à saisir des longueurs pour les angles suivants, puis terminez la forme comme d'habitude. {{key:Esc}} ferme la boîte sans placer de point.

## Mesurer un angle

1. Choisissez {{ui:Angle}} ({{key:X}}).
2. Cliquez sur l'extrémité d'une branche, puis sur le sommet, puis sur l'extrémité de l'autre branche.

Résultat : les deux branches, un petit arc au sommet et l'angle en degrés, au dixième près (de 0° à 180°). Un angle ne nécessite aucune échelle. {{ui:Propriétés}} l'affiche sous {{ui:Angle}}, et la liste, le CSV et le BCF le reprennent.

Un {{ui:Arc}} ({{key:O}}) sur une feuille étalonnée affiche aussi sa longueur le long de la courbe dans {{ui:Propriétés}}.

## Mesurer une surface et son périmètre

1. Choisissez {{ui:Surface}} ({{key:Q}}).
2. Cliquez sur chaque angle de la pièce ou de la zone.
3. Terminez par un double-clic, {{key:Enter}} ou un clic droit (double-tapotement sur écran tactile). {{key:Backspace}} supprime le dernier angle.

Résultat : un contour ombré avec la surface, et « P » suivi du périmètre au centre, par exemple « 128.00 sq ft » et « P 48'-0" ». Les échelles en pieds donnent des pieds carrés, en pouces des pouces carrés, en mètres des mètres carrés, en millimètres des millimètres carrés. Une surface nécessite au moins trois angles.

### Découpes

Pour exclure un poteau, une gaine ou une cour, sélectionnez la surface et choisissez {{ui:Ajouter une découpe}} dans {{ui:Propriétés}}. Cliquez sur les angles de la découpe à l'intérieur de la surface, puis terminez comme pour une surface. La découpe reste ouverte (non ombrée), sa surface est retranchée, et ses bords s'ajoutent au périmètre : une pièce de 16' × 8' avec une découpe de 4' × 4' affiche « 112.00 sq ft » et « P 64'-0" ». Ajoutez-en autant que nécessaire ; elles ne peuvent ni se chevaucher ni couper le contour de la surface. {{ui:Supprimer les découpes}} les retire toutes, et {{key:Mod+Z}} annule la dernière.

## Compter des éléments

1. Choisissez {{ui:Compter}} ({{key:U}}).
2. Dans {{ui:Propriétés}}, saisissez un {{ui:Nom du groupe}}, par exemple « Siphons de sol ». (Il est conservé pour la prochaine fois.)
3. Cliquez sur chaque élément de la feuille.

Résultat : chaque clic ajoute un point numéroté, le premier point porte une étiquette du type « Siphons de sol : 7 », et la barre d'état conserve le total en cours.

- **Commencer un autre groupe :** appuyez une fois sur {{key:Esc}} (cela efface la sélection), modifiez le {{ui:Nom du groupe}}, puis cliquez à nouveau.
- **Ajouter à un groupe existant :** sélectionnez d'abord le groupe, puis choisissez {{ui:Compter}} et cliquez.
- **Retirer un repère :** le groupe étant sélectionné, maintenez {{key:Shift}} et cliquez sur le point. Retirer le dernier point supprime le groupe. Sur un écran tactile sans clavier, utilisez {{key:Mod+Z}} ou {{ui:Annuler}} à la place.
- **Renommer un groupe :** sélectionnez-le et modifiez le {{ui:Nom du groupe}} dans {{ui:Propriétés}}.

Un groupe de comptage appartient à une seule feuille. Les comptages sur plusieurs feuilles apparaissent comme des groupes distincts dans la liste des {{ui:Annotations}}.

## Modifier ou retirer une échelle

Cliquez sur le bouton d'échelle de la barre d'état. La boîte affiche l'échelle actuelle ; choisissez-en une autre, choisissez {{ui:Choisir deux points}}, ou choisissez {{ui:Retirer l'échelle}}.

Les longueurs et surfaces déjà tracées sont **recalculées** tout de suite avec la nouvelle échelle. {{ui:Annuler}} rétablit l'ancienne échelle.

## Où vont les chiffres

- {{ui:Propriétés}} affiche les valeurs de la mesure sélectionnée.
- L'onglet {{ui:Annotations}} liste chaque valeur, et son CSV comporte une colonne « Mesure ». Voir [La liste des annotations](topic:markups-list-and-export).
- Le PDF enregistré conserve l'échelle sur la page et écrit les longueurs et surfaces sous forme de commentaires de mesure, pour que les autres logiciels PDF qui savent lire les mesures puissent les afficher. Voir [Ce qui est enregistré dans le PDF](topic:what-the-pdf-keeps).

Pour un métré complet avec postes, ouvrages et prix, utilisez TakeoffCraft : MarkupCraft mesure pour la révision, pas pour l'estimation.
