# Home in Motion

Une intégration Home Assistant qui dessine ton logement en 3D et le fait vivre avec tes appareils. *[English below](#english)*

![Vue de jour](docs/day.png)

Au départ, c'était un tableau de bord pour mon appart. J'en ai fait une intégration pour que d'autres puissent s'en servir.

Quand une machine tourne, tu vois le tambour tourner. Le robot se déplace dans les pièces, une fenêtre ouverte en oscillo est dessinée en oscillo, et une lampe allumée éclaire vraiment autour d'elle. Le soleil suit sa position réelle et entre par les fenêtres du bon côté. S'il pleut dehors, il pleut aussi sur le plan.

Le plan se dessine à la souris ou au doigt, sans YAML. Il est enregistré dans ton Home Assistant, sans compte à créer ni serveur extérieur. Si tu as un duplex ou une maison, les étages s'affichent l'un au-dessus de l'autre.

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

**Plancher chauffant** : touche la pièce, coche la case et choisis son thermostat ou sa vanne. Les tuyaux s'illuminent sous le sol quand ça chauffe.

Deux pièces collées partagent leurs coins et leurs murs. Pour en bouger une seule, touche-la et coche **Détachée des pièces voisines**.

Pour modifier un objet, **appuie longtemps dessus** dans la vue 3D (clic droit sur ordinateur), ou touche le crayon : tu changes son type, sa taille, son appareil, et tu le glisses pour le déplacer, en 3D comme à plat. Une suspension se règle en long ou en rond, avec le nombre de suspentes, de luminaires et l’abat-jour (cône, globe, dôme, tube).

### Plusieurs étages

![Duplex](docs/floors.png)

1. **Réglages → Étages → Ajouter un étage au-dessus** (ou en dessous, pour un sous-sol).
2. L'étage voisin apparaît en pointillés : trace par-dessus, ou touche **Reprendre les pièces de l'étage voisin**. Si l'étage était déjà dessiné ailleurs, **Déplacer cet étage** le recale.
3. Pose un **Escalier** à l'étage du bas : droit, quart tournant, demi-tour ou colimaçon. Il ouvre tout seul une trémie dans l'étage du dessus.

**Salon cathédrale** : coche « Plafond cathédrale » sur la pièce du bas. À l'étage, dessine une pièce au même endroit et coche « Vide sur l'étage du dessous ». Un passage ouvert entre ce vide et la mezzanine devient un garde-corps. Le toit peut avoir un pignon vitré.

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
- Si la prévision se trompe sur les nuages, coche **Corriger les nuages par satellite** dans Réglages. Ton Home Assistant demande alors à [Open-Meteo](https://open-meteo.com) la lumière mesurée au-dessus de chez toi, en lui envoyant ta position arrondie à 1 km environ. C'est éteint au départ, et c'est gratuit pour un usage non commercial.
- Un appareil sur prise connectée peut s'animer à partir de sa puissance.
- Supprimer l'intégration efface le plan.

## À venir

- Bouton « Nettoyer cette pièce »

---

<a id="english"></a>
## English

A Home Assistant integration that draws your home in 3D and keeps it in sync with your devices.

It started as a dashboard for my own flat. When the washing machine runs, you see the drum turn. The vacuum moves from room to room, a tilted window is drawn tilted, and a lamp that's on lights up the space around it. The sun follows its real position, and if it's raining outside, it rains on the plan too.

You draw the plan with a mouse or a finger, no YAML needed. It's stored in your Home Assistant, with no account and no outside server. If your home has several floors, they are shown one above the other.

**Install** (Home Assistant 2025.1+): in HACS add `https://github.com/jubbakka/HA-home-in-motion` as a custom repository of type *Integration*, download it, restart, then add the **Home in Motion** integration. Without HACS, unzip `home_in_motion.zip` from the [releases](https://github.com/jubbakka/HA-home-in-motion/releases) into `custom_components/home_in_motion`.

**Draw your plan** from the sidebar: trace over a picture, draw by hand, or import the rooms of your vacuum's map. Set the compass bearing of the top of the plan in Settings so the sun is right. Rooms stuck together share their corners and walls: to move one alone, tap it and tick *Detached from its neighbours*. For underfloor heating, tick the box on the room and pick its thermostat or valve: the pipes light up while it heats. In 3D, drag to turn, hold the wheel button (or Shift) and drag to move around, scroll to zoom where the pointer is; on a touch screen, use two fingers. To edit an object, long-press it in the 3D view (right-click on a computer) or tap the pencil: change its type, size and device, and drag it around, in 3D or on the flat plan. Pendants come in a line or in a circle, with several shades.

**Several floors:** add them in Settings, above or below. The next floor shows as dashes to trace over, and a staircase opens its own stairwell in the floor above. Tick *Open stairs* to see through the steps. For a cathedral living room, tick *Cathedral ceiling* on the room (untick *Exposed beams* to hide the timber frame), then draw a room above it and tick *Open to the floor below*. In 3D, *All* stacks every floor; tap a room to get closer, or a floor's name to see it alone.

**Dashboard card:** `type: custom:home-in-motion-card`, with optional `level` (one floor, by name or number, 0 being the lowest; every floor by default) and `height`.

If the forecast gets the clouds wrong, tick *Correct the clouds by satellite* in Settings. Your Home Assistant then asks [Open-Meteo](https://open-meteo.com) (free for non-commercial use) for the light measured above your home, sending your position rounded to about 1 km. It's off by default.

Only administrators can edit. Exported plans contain your entity names, so think twice before publishing one.

## License

[MIT](LICENSE)
