---
title: Visite de l'écran
summary: La barre d'outils, la liste des feuilles, la zone de feuille, les cinq panneaux de droite et la barre d'état, par leurs noms à l'écran.
keywords: écran, disposition, barre d'outils, panneaux, barre latérale, miniatures, propriétés, barre d'état, interface, plein écran, thème, mode sombre
from: 953b3e99
---

MarkupCraft remplit la fenêtre du navigateur. De haut en bas et de gauche à droite :

## La barre tout en haut

La fine barre au-dessus de tout appartient à la famille CadCraft, et non à MarkupCraft lui-même. Elle comporte :

- le nom de l'application et la version que vous utilisez,
- {{ui:À propos de MarkupCraft}}, qui ouvre la page de l'application sur le site,
- {{ui:Aide}}, qui ouvre cette aide dans un panneau latéral (ou appuyez sur {{key:F1}}),
- {{ui:Enregistrer pour le hors ligne}}, qui garde MarkupCraft, son lecteur et éditeur PDF, et cette aide dans ce navigateur pour qu'elle s'ouvre sans connexion ; elle affiche alors « Prêt hors ligne » (voir [Travailler hors ligne](common:offline)),
- le bouton de mode d'écran ({{ui:Plein écran}}), et
- {{ui:Paramètres}} (ou {{key:Mod+,}}), avec un onglet {{ui:MarkupCraft}} pour les paramètres propres à cette application, et {{ui:Général}} pour ceux que partagent toutes les applications CadCraft (voir [Paramètres de MarkupCraft](topic:settings)), et
- {{ui:Papier}} et {{ui:Objet}}, les thèmes clair et sombre. Dans {{ui:Objet}}, les feuilles sont dessinées clair sur sombre ; vos annotations gardent leurs propres couleurs.

Le bouton de mode d'écran, ou {{key:Ctrl+Shift+F}}, passe entre trois modes : normal, plein écran, et plein écran avec barres masquées. Quand les barres sont masquées, placez le pointeur sur le bord supérieur de l'écran (ou touchez-le) pour qu'elles reviennent. Ce raccourci utilise la touche Ctrl sur tous les ordinateurs, Mac compris.

:::note
En plein écran, {{key:Esc}} fait aussi quitter le plein écran au navigateur. Si vous vouliez seulement annuler un tracé, appuyez de nouveau sur {{key:Ctrl+Shift+F}} pour revenir au plein écran.
:::

## La barre d'outils

Sous la barre supérieure, les outils sont regroupés et nommés. {{ui:Fichier}} et {{ui:Édition}} viennent en premier sur la barre d'outils, puis les groupes d'outils :

| Groupe | Boutons |
|---|---|
| Fichier | {{ui:Ouvrir}}, {{ui:Enregistrer (S)}}, {{ui:Fermer}} |
| {{ui:Sélectionner}} | {{ui:Sélectionner}}, {{ui:Déplacer la vue}} |
| Dessin | {{ui:Crayon}}, {{ui:Surlignage}}, {{ui:Ligne}}, {{ui:Flèche}}, {{ui:Rectangle}}, {{ui:Ellipse}}, {{ui:Polyligne}}, {{ui:Polygone}} |
| Révision | {{ui:Nuage}}, {{ui:Nuage libre}} |
| Annotation | {{ui:Détail}}, {{ui:Texte}}, {{ui:Note}}, {{ui:Tampon}} |
| {{ui:Mesurer}} | {{ui:Étalonner}}, {{ui:Longueur}}, {{ui:Surface}}, {{ui:Compter}} |
| {{ui:Édition}} | {{ui:Annuler}}, {{ui:Rétablir}}, {{ui:Copier}}, {{ui:Coller}}, et {{ui:Plus}} : {{ui:Couper}}, {{ui:Copier}}, {{ui:Coller}}, {{ui:Coller à la même position}}, {{ui:Dupliquer}}, {{ui:Supprimer}}, {{ui:Tout sélectionner}}, {{ui:Désélectionner tout}} |

L'outil que vous utilisez apparaît enfoncé. Placez le pointeur sur un bouton pour voir sa touche (par exemple « Rectangle (R) ») ; le menu {{ui:Plus}} indique la touche de chaque commande à côté d'elle. Les boutons qui ne peuvent pas agir pour l'instant sont grisés : {{ui:Copier}} tant que vous n'avez pas sélectionné d'annotation, {{ui:Coller}} tant que rien n'est copié. Un petit point après {{ui:Enregistrer (S)}} signale que certaines annotations ne sont pas encore enregistrées. La liste complète des touches figure dans [Clavier et souris](topic:keyboard).

Un outil reste actif après avoir dessiné avec lui, pour tracer plusieurs nuages à la suite. Appuyez sur {{key:Esc}} (deux fois si la nouvelle annotation est encore sélectionnée) ou sur {{key:V}} pour revenir à {{ui:Sélectionner}}.

## La liste des feuilles (à gauche)

{{ui:Feuilles}} liste chaque page de chaque PDF ouvert. Chaque ligne montre une petite image de la feuille, son nom, son numéro de feuille ou son fichier et sa page, et le nombre d'annotations qu'elle porte. Le nombre après le titre est le nombre de feuilles.

- Cliquez sur une ligne pour afficher cette feuille.
- Saisissez dans {{ui:Chercher des feuilles}} pour filtrer par nom de feuille, numéro de feuille ou nom de fichier. Appuyez sur {{key:Enter}} pour ouvrir la première correspondance.

Les noms de feuilles viennent du PDF lorsqu'il en contient. Voir [Ouvrir un jeu de plans et passer d'une feuille à l'autre](topic:open-a-plan-set).

## La zone de feuille (au centre)

La feuille sur laquelle vous travaillez. Avant toute ouverture, elle affiche « Ouvrir un jeu de plans » avec un bouton {{ui:Ouvrir des PDF}}. Déposez des PDF n'importe où ici pour les ouvrir.

Sous la feuille, une barre étroite comporte :

- les flèches de feuille précédente et suivante, et « 3 sur 12 : A-101 — Plan d'étage » (placez le pointeur dessus pour voir le fichier et la page),
- le zoom arrière, la case de zoom (saisissez un pourcentage et appuyez sur {{key:Enter}} ; 100 % correspond à la taille réelle sur un écran courant), le zoom avant,
- {{ui:Page entière}} et {{ui:Largeur}}.

Chaque feuille garde son propre zoom tant que le jeu est ouvert.

Lorsque vous comparez deux feuilles, une légende apparaît ici : « Seulement sur l'ancienne feuille », « Seulement sur la nouvelle feuille » et « Sur les deux ». Voir [Comparer deux révisions](topic:compare-revisions).

## Les panneaux (à droite)

Cinq onglets :

| Onglet | Ce qu'il affiche |
|---|---|
| {{ui:Propriétés}} | L'annotation sélectionnée : auteur, dates, valeurs mesurées, statut, objet, texte, commentaire, style, ses réponses et son élément de liste de réserves. Avec un outil de dessin actif et rien de sélectionné, les réglages que prendront les nouvelles annotations. Avec rien de sélectionné et {{ui:Sélectionner}} actif, la feuille : numéro, titre, origine du nom, format du papier, échelle, et {{ui:Renommer la feuille}}. |
| {{ui:Annotations}} | Chaque annotation du jeu ouvert, avec des filtres, et les exports {{ui:CSV}} et {{ui:BCF}}. Voir [La liste des annotations](topic:markups-list-and-export). |
| {{ui:Liste de réserves}} | Les éléments numérotés de la liste de réserves, avec responsable, date d'échéance et statut. Voir [Établir une liste de réserves](topic:punch-list). |
| {{ui:Outils}} | La boîte à outils : les outils enregistrés et stylés. Voir [La boîte à outils](topic:tool-chest). |
| {{ui:Comparer}} | Superposer deux feuilles. Voir [Comparer deux révisions](topic:compare-revisions). |

## La barre d'état (en bas)

- À gauche, là où se trouve le pointeur sur la feuille, en pouces (ou en millimètres, dans les [Paramètres](topic:settings)) sur le papier.
- Au centre, les messages : ce qu'un outil attend ensuite, ce qui vient d'être enregistré, la raison d'un refus. **Lisez-la lorsque quelque chose ne se produit pas.**
- Le bouton d'échelle de la feuille (« Non étalonnée », ou l'échelle). Cliquez dessus pour régler l'échelle. Voir [Étalonner une feuille et mesurer](topic:calibrate-and-measure).
- Votre nom (« Définir votre nom » tant que vous n'en avez pas donné). Cliquez dessus pour le modifier.

## Sur un petit écran

Sous environ 1180 pixels de large, les panneaux se rétrécissent et les images des feuilles diminuent. Sur un écran de téléphone, les parties s'empilent : barre d'outils (faites-la défiler latéralement), feuille, barre d'état, panneaux, puis liste des feuilles en bas. Une tablette en paysage garde la disposition complète.
