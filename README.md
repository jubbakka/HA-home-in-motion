# Home in Motion

Ton logement en 3D dans Home Assistant, qui bouge comme en vrai.
*A living 3D model of your home for Home Assistant. [English below](#english).*

![Vue de jour](docs/day.png)

- **Tout s'anime selon l'état réel** : le linge tourne, l'imprimante imprime, le robot se déplace, les fenêtres basculent, les lampes éclairent la pièce.
- **Vrai soleil, vraie météo** : la lumière entre par les bonnes fenêtres à la bonne heure, il pleut quand il pleut.
- **Duplex et maisons** : tous les étages d'un coup, reliés par l'escalier.
- **Un éditeur, pas de YAML** : tu dessines, tu poses les objets, tu choisis l'appareil dans une liste.
- **Tout reste chez toi** : aucun serveur extérieur, aucun compte.

| Nuit | Températures | Éditeur |
|---|---|---|
| ![Nuit](docs/night.png) | ![Températures](docs/heat.png) | ![Éditeur](docs/editor.png) |

## Installer

Il faut Home Assistant 2025.1 ou plus récent.

1. Dans HACS (« Marketplace »), menu ⋮ → **Dépôts personnalisés**.
2. Ajoute `https://github.com/jubbakka/HA-home-in-motion`, type **Intégration**, puis télécharge **Home in Motion**.
3. Redémarre Home Assistant.
4. **Paramètres → Appareils et services → Ajouter une intégration → Home in Motion**.

Sans HACS : télécharge `home_in_motion.zip` depuis les [releases](https://github.com/jubbakka/HA-home-in-motion/releases), décompresse-le dans `custom_components/home_in_motion` de ta configuration, puis reprends à l'étape 3.

## Dessiner son plan

Ouvre **Home in Motion** dans le menu et choisis un départ :

- **Depuis une image** : importe un plan ou une photo, touche les deux bouts d'un mur dont tu connais la longueur, puis trace par-dessus.
- **Dessiner à la main** : glisse d'un coin à l'autre pour chaque pièce. Les murs se collent tout seuls.
- **Depuis le robot** : les pièces viennent de la carte de l'aspirateur, si l'intégration les fournit (attribut `rooms` avec `x0, y0, x1, y1` ou `outline`, comme Dreame ou Xiaomi Cloud Map Extractor).

Ensuite, touche un mur pour poser une porte ou une fenêtre, et ajoute des objets. Si une pièce est reliée à une **zone** de Home Assistant, un bouton pose ses appareils pour toi.

Pour modifier un objet, **appuie longtemps dessus** dans la vue 3D (clic droit sur ordinateur), ou touche le crayon : tu changes son type, sa taille, son appareil, et tu le glisses pour le déplacer, en 3D comme à plat. Une suspension se règle en long ou en rond, avec le nombre de suspentes, de luminaires et l’abat-jour (cône, globe, dôme, tube).

### Plusieurs étages

![Duplex](docs/floors.png)

1. **Réglages → Étages → Ajouter un étage au-dessus** (ou en dessous, pour un sous-sol).
2. L'étage voisin apparaît en pointillés : trace par-dessus, ou touche **Reprendre les pièces de l'étage voisin**. Si l'étage était déjà dessiné ailleurs, **Déplacer cet étage** le recale.
3. Pose un **Escalier** à l'étage du bas : droit, quart tournant, demi-tour ou colimaçon. Il ouvre tout seul une trémie dans l'étage du dessus.

En 3D, **Tout** montre les étages empilés. Touche une pièce pour t'en approcher, ou le nom d'un étage pour le voir seul.

Pense à régler la **direction vers le haut du plan** dans Réglages : c'est elle qui place le soleil.

## L'ajouter à un tableau de bord

```yaml
type: custom:home-in-motion-card
# level: Étage 1     un seul étage : nom ou numéro (0 = le plus bas). Sans cette ligne, tous les étages
# height: 500        en pixels
```

## Bon à savoir

- Seuls les administrateurs modifient le plan, tout le monde peut le voir.
- « Exporter le plan » crée un fichier de sauvegarde. Il contient les noms de tes appareils : évite de le publier.
- Un appareil sur prise connectée peut s'animer à partir de sa puissance.
- Supprimer l'intégration efface le plan.

## À venir

- Bouton « Nettoyer cette pièce »

---

<a id="english"></a>
## English

Home in Motion draws your home in 3D and animates it from the real state of your devices: laundry tumbling, prints growing, the vacuum driving around, windows tilting, true sunlight and weather. Everything runs locally.

**Install** (Home Assistant 2025.1+): in HACS add `https://github.com/jubbakka/HA-home-in-motion` as a custom repository of type *Integration*, download it, restart, then add the **Home in Motion** integration. Without HACS, unzip `home_in_motion.zip` from the [releases](https://github.com/jubbakka/HA-home-in-motion/releases) into `custom_components/home_in_motion`.

**Draw your plan** from the sidebar: trace over a picture, draw by hand, or import the rooms of your vacuum's map. Set the compass bearing of the top of the plan in Settings so the sun is right. To edit an object, long-press it in the 3D view (right-click on a computer) or tap the pencil: change its type, size and device, and drag it around, in 3D or on the flat plan. Pendants come in a line or in a circle, with several shades.

**Several floors:** add them in Settings, above or below. The next floor shows as dashes to trace over, and a staircase opens its own stairwell in the floor above. In 3D, *All* stacks every floor; tap a room to get closer, or a floor's name to see it alone.

**Dashboard card:** `type: custom:home-in-motion-card`, with optional `level` (one floor, by name or number, 0 being the lowest; every floor by default) and `height`.

Only administrators can edit. Exported plans contain your entity names, so think twice before publishing one.

## License

[MIT](LICENSE)
