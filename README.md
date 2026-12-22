# FR Audio + Embedded First hébergé sur Vercel

Proxy Stremio qui garde les deux systèmes de détection séparés :

1. **Priorité 0** aux flux dont la piste audio française est détectée explicitement.
2. **Priorité 1** aux flux avec sous-titres français intégrés.
3. À détection égale, priorité à la meilleure résolution, puis conservation de l'ordre d'origine de l'upstream.

La détection VF ne réutilise pas le score des sous-titres.

Un flux marqué `VOSTFR`, `SUBFRENCH`, `FRENCH SUBS` ou `FR FORCED` ne sera donc jamais artificiellement considéré comme une VF.

## Détection VF

### Détection forte

Sont considérés comme des indicateurs fiables de piste audio française :

- métadonnée réelle de piste audio `fr`, `fra`, `fre` ou `french`
- `TRUEFRENCH`
- `VFF`
- `VFQ`
- `VFI`
- `VF2`
- `VOF`
- `VF` utilisé comme tag de release
- `FRENCH` ou `FRANÇAIS` utilisé comme tag de release, sauf lorsqu'il apparaît dans un contexte lié aux sous-titres
- formes explicites comme `FRENCH AUDIO`, `AUDIO FR`, `FRENCH DUB`, etc.

### Cas `MULTI`

`MULTI` seul n'est **pas** assimilé à une VF.

Selon la source, `MULTI` peut désigner n'importe quelle combinaison de langues et ne garantit donc pas la présence d'une piste française.

En revanche, les combinaisons explicites suivantes sont bien reconnues :

```text
MULTI VFF
MULTI VFQ
MULTI VFI
MULTI VF2
MULTI TRUEFRENCH
```

### Indications ambiguës

Une propriété générique comme :

```text
language: fr
```

est considérée comme une indication de confiance moyenne uniquement.

Selon les données fournies par l'upstream, cette propriété ne garantit pas toujours qu'il s'agit réellement de la piste audio.

## Variables Vercel

Dans :

```text
Settings > Environment Variables
```

ajouter les variables suivantes :

```env
UPSTREAM_ADDONS=https://exemple1.com/manifest.json,https://exemple2.com/manifest.json

KEEP_UNKNOWN_STREAMS=true

ANNOTATE_STREAMS=true

PRIORITIZE_FRENCH_AUDIO=true

ANNOTATE_FRENCH_AUDIO=true

UPSTREAM_TIMEOUT_MS=8000
```

### Description

`UPSTREAM_ADDONS`

Manifestes des addons upstream, séparés par des virgules.

`KEEP_UNKNOWN_STREAMS`

```text
true
```

Conserve les flux pour lesquels aucune détection particulière n'est possible.

`ANNOTATE_STREAMS`

```text
true
```

Affiche les marqueurs liés aux sous-titres français.

`PRIORITIZE_FRENCH_AUDIO`

```text
true
```

Place les flux avec piste audio française détectée en tête des résultats.

`ANNOTATE_FRENCH_AUDIO`

```text
true
```

Affiche les marqueurs liés à la détection VF.

`UPSTREAM_TIMEOUT_MS`

```text
8000
```

Temps maximal d'attente d'un upstream en millisecondes.

## Marqueurs

### Audio

`🇫🇷 VF AUDIO`

VF détectée avec forte confiance.

`🟠 VF POSSIBLE`

Indication française ambiguë, non assimilée à une VF certaine.

### Sous-titres

`🇫🇷 FR SUB EMBEDDED`

Sous-titres français intégrés détectés avec forte confiance.

`🟡 FR SUB POSSIBLE`

Sous-titres français potentiellement présents.

Les marqueurs audio et sous-titres peuvent coexister sur un même flux sans mélanger leurs scores.

Par exemple :

```text
🇫🇷 VF AUDIO • 🇫🇷 FR SUB EMBEDDED • Movie.2026.1080p.VFF
```

## Exemples

```text
Movie.2026.1080p.TRUEFRENCH
```

→ VF certaine

```text
Movie.2026.2160p.VFF
```

→ VF certaine

```text
Movie.2026.1080p.VFQ
```

→ VF certaine

```text
Movie.2026.MULTI.VFI
```

→ VF certaine

```text
Film.Francais.2026.1080p.FRENCH
```

→ VF certaine

```text
Movie.2026.1080p.VOSTFR
```

→ Pas VF, sous-titres FR

```text
Movie.2026.1080p.FRENCH.SUBS
```

→ Pas VF, sous-titres FR

```text
Movie.2026.1080p.MULTI
```

→ Aucune VF déduite automatiquement

## Ordre de priorité

Exemple de résultats :

```text
🇫🇷 VF AUDIO • Movie.1080p.VFF
🇫🇷 VF AUDIO • Movie.720p.FRENCH
🇫🇷 FR SUB EMBEDDED • Movie.2160p.VOSTFR
Movie.2160p.MULTI
```

Une VF 1080p peut donc apparaître avant une release VOSTFR 2160p.

La priorité de langue passe avant la résolution.

## Déploiement sur Vercel

Installer les dépendances :

```bash
npm install
```

Vérifier que le projet compile :

```bash
npm run build
```

Le repository peut ensuite être connecté directement à Vercel.

À chaque push sur la branche de production, Vercel redéploiera automatiquement l'addon.

Les variables nécessaires doivent être configurées dans :

```text
Vercel
└── Project
    └── Settings
        └── Environment Variables
```

Après modification d'une variable d'environnement, effectuer un nouveau déploiement depuis l'onglet :

```text
Deployments > Redeploy
```

## Endpoints

Une fois déployé, le manifest Stremio est disponible à l'adresse :

```text
https://LE-PROJET.vercel.app/manifest.json
```

Exemple d'endpoint de streams :

```text
https://LE-PROJET.vercel.app/stream/movie/tt0114709.json
```

## Installation dans Stremio

Utiliser l'URL suivante :

```text
stremio://LE-PROJET.vercel.app/manifest.json
```

ou directement le manifest HTTPS :

```text
https://LE-PROJET.vercel.app/manifest.json
```

## FR-Embedd

Addon Stremio permettant de faire remonter en priorité les flux avec audio français ou sous-titres français intégrés, tout en conservant les deux systèmes de détection indépendants.