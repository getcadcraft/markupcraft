---
title: Menus, touches et souris
summary: Choisissez la barre d'outils propre à MarkupCraft, une barre de menus de revue PDF ou un ruban, donnez à un outil votre propre touche, déplacez les outils d'un menu à l'autre, et réglez ce que font la molette et les boutons de la souris.
keywords: style de menu, menus, barre de menus, barre d'outils, ruban, onglets, revue PDF, raccourcis clavier, touches de raccourci, touches, personnaliser, réaffecter, souris, molette, inverser, sens du zoom, bouton du milieu, bouton droit, panoramique, exporter, importer, changer, habitudes
from: d1e1c133
---

Les outils de MarkupCraft sont les mêmes quelle que soit la façon dont vous les atteignez. Un **style de menu** décide seulement où ils se placent à l'écran, comment ils s'appellent et quelles touches les choisissent. Choisissez-en un dans {{ui:Paramètres}} ({{key:Mod+,}}) › {{ui:MarkupCraft}} › {{ui:Menus, touches et souris}} ; le changement est immédiat, et ce navigateur s'en souvient.

## Les trois styles

| Style | Ce que vous obtenez |
|---|---|
| {{ui:MarkupCraft}} | La barre d'outils propre à MarkupCraft ({{ui:Fichier}}, {{ui:Édition}}, {{ui:Sélectionner}}, Dessiner, Réviser, {{ui:Annoter}}, {{ui:Mesurer}}) et ses touches d'une lettre : {{key:V}} sélection, {{key:H}} panoramique, {{key:P}} crayon, {{key:I}} surlignage, {{key:L}} ligne, {{key:A}} flèche, {{key:R}} rectangle, {{key:E}} ellipse, {{key:C}} nuage, {{key:K}} détail, {{key:T}} texte, {{key:N}} note, {{key:S}} tampon, {{key:M}} longueur, {{key:Q}} surface, {{key:U}} comptage. C'est le style de départ. |
| {{ui:Revue PDF}} | Une barre de menus ({{ui:Fichier}}, {{ui:Édition}}, {{ui:Vue}}, {{ui:Document}}, {{ui:Annotations}}, {{ui:Mesurer}}, {{ui:Revue}}, {{ui:Fenêtre}}) au-dessus d'une rangée d'outils de revue, avec des touches disposées comme le font les logiciels de revue PDF : {{key:V}} sélection, {{key:Shift+V}} panoramique, {{key:H}} surlignage, {{key:Q}} détail, {{key:N}} polygone, {{key:Shift+N}} polyligne, {{key:Shift+T}} note, {{key:Shift+A}} arc, et les mesures sur {{key:Alt+Shift}} : {{key:Alt+Shift+K}} étalonner, {{key:Alt+Shift+L}} longueur, {{key:Alt+Shift+G}} angle, {{key:Alt+Shift+A}} surface, {{key:Alt+Shift+C}} comptage. {{key:Alt+L}} ouvre la liste des annotations. Le bouton du milieu déplace la vue ; un clic droit non. |
| {{ui:Ruban}} | Des onglets nommés d'après le travail : {{ui:Annoter}} (sélection, tracé, nuages, détails, texte, notes, tampons), {{ui:Mesurer}}, {{ui:Édition}}, {{ui:Revue}} (la liste des annotations et ses exports, les problèmes BCF, la liste de réserves, les fiches de chantier, la boîte à outils, comparer), {{ui:Pages}} et {{ui:Vue}}, avec {{ui:Fichier}} et des boutons rapides pour ouvrir, enregistrer, annuler et rétablir. Les outils gardent les touches d'une lettre propres à MarkupCraft. Un bouton pour un panneau fermé ouvre d'abord ce panneau. |

Chaque style garde les touches {{key:Mod}} : {{key:Mod+Z}}, {{key:Mod+Y}}, {{key:Mod+S}}, {{key:Mod+O}}, {{key:Mod+P}}, {{key:Mod+C}}, {{key:Mod+X}}, {{key:Mod+V}}, {{key:Mod+D}}, {{key:Mod+A}}, {{key:Mod+F}}, {{key:Mod+0}} pour page entière et {{key:Mod+9}} pour largeur ; {{key:PageUp}} et {{key:PageDown}} changent de feuille.

:::tip
Une touche propre à la disposition de MarkupCraft, mais qui n'appartient pas au style choisi, ne fait rien, et la barre d'état indique où son outil a été placé (« En revue PDF, Détail est Q »). {{key:Delete}}, {{key:Esc}}, {{key:Enter}}, {{key:Tab}}, {{key:Space}} et les flèches gardent toujours leur sens. Pendant la saisie dans une zone de texte, un détail ou une note, chaque touche appartient au texte ; les chiffres saisis pendant le tracé ouvrent toujours la boîte de longueur.
:::

## Personnaliser

1. Choisissez le style le plus proche de ce que vous voulez, puis cliquez sur {{ui:Personnaliser…}}.
2. Dans {{ui:Touches et menus}}, trouvez un outil (la zone de recherche aide). Choisissez {{ui:Ajouter une touche}} puis appuyez sur la touche, ou sur deux touches à la suite pour une touche à deux lettres. Cliquez sur une touche pour la retirer.
3. Avec la barre de menus, {{ui:Emplacement}} déplace l'outil vers un autre menu, ou vers {{ui:Touches seulement}}.
4. Dans {{ui:Souris}}, réglez la molette et les boutons qui déplacent la vue sur la feuille.
5. Donnez-lui un nom et cliquez sur {{ui:Enregistrer (S)}}.

Enregistrer un style intégré crée votre propre copie (« Ma revue PDF ») ; le style intégré, lui, ne change jamais. Une touche affectée à deux outils s'affiche en rouge et doit être corrigée avant l'enregistrement.

## Souris

- **Molette :** {{ui:Faire défiler vers le haut zoome en avant}} (le réglage de départ) ou {{ui:Faire défiler vers le haut zoome en arrière}}, et sa vitesse. Un pincement sur le pavé tactile zoome toujours dans le sens de vos doigts.
- **Déplacer la feuille avec :** le bouton du milieu, le bouton droit, ou les deux. {{key:Space}} et glisser, ainsi que l'outil {{ui:Déplacer la vue}}, déplacent toujours la vue ; sinon le bouton gauche dessine et sélectionne, donc le cocher ne change rien ici.
- MarkupCraft n'a pas de vue 3D : les boutons 3D ne font rien ici.

## Emporter avec vous

{{ui:Exporter}} enregistre le style utilisé dans un petit fichier `.ccinput.json` ; {{ui:Importer…}} en ajoute un, depuis un autre ordinateur ou d'un collègue. Un fichier importé ne peut pointer que vers les outils propres à MarkupCraft : tout le reste est écarté et compté dans la barre d'état. {{ui:Supprimer ce style}} retire l'un des vôtres.

:::note
Ces réglages restent dans ce navigateur. {{ui:Utiliser ce style dans toutes les applications}}, sous les cartes de style, fait ouvrir chaque application dans le style correspondant : {{ui:Revue PDF}} va avec les styles à barre de menus des autres applications, {{ui:Ruban}} avec leurs rubans, et la barre d'outils propre à MarkupCraft avec leurs barres d'outils. Une application sans style correspondant garde le sien.
:::

:::tip
Les styles d'interface de {{ui:Paramètres}} › {{ui:Général}} › {{ui:Style d'interface}} ({{ui:Ruban et explorateur de projet}}, {{ui:Boîte à outils et boîte d'informations}}) construisent leur ruban à partir des onglets du style {{ui:Ruban}}, et leur boîte à outils à partir de la barre d'outils de MarkupCraft, pour que chaque outil fonctionne de la même façon.
:::

Voir aussi : [Clavier et souris](topic:keyboard) · [Paramètres de MarkupCraft](topic:settings) · [Venir d'un autre logiciel d'annotation](topic:coming-from)
