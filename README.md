# FR Audio + Embedded First — Vercel

Proxy Stremio qui garde les deux détections séparées :

1. priorité aux flux dont la piste audio française est détectée de façon explicite ;
2. ensuite priorité aux flux avec sous-titres français intégrés ;
3. à détection égale, meilleure résolution puis ordre d'origine de l'upstream.

La détection VF ne réutilise pas le score des sous-titres. Un `VOSTFR`, `SUBFRENCH`, `FRENCH SUBS` ou `FR FORCED` ne devient donc pas artificiellement une VF.

## Détection VF

Détection forte :

- métadonnée réelle de piste audio `fr`, `fra`, `fre`, `french` ;
- `TRUEFRENCH` ;
- `VFF` ;
- `VFQ` ;
- `VFI` ;
- `VF2` ;
- `VOF` ;
- `VF` utilisé comme tag de release ;
- `FRENCH` / `FRANÇAIS` utilisé comme tag de release, sauf s'il apparaît dans un contexte de sous-titres ;
- formes explicites comme `FRENCH AUDIO`, `AUDIO FR`, `FRENCH DUB`, etc.

`MULTI` seul n'est volontairement pas assimilé à une VF : selon la source, il peut désigner n'importe quelle combinaison de langues. En revanche `MULTI VFF`, `MULTI VFQ`, `MULTI TRUEFRENCH`, etc. est bien reconnu.

Une propriété générique `language: fr` est considérée comme indication moyenne uniquement, car elle ne garantit pas toujours qu'il s'agit de la piste audio.

## Variables Vercel

Ajoute dans Settings > Environment Variables :

- `UPSTREAM_ADDONS` = ton ou tes manifestes upstream séparés par des virgules
- `KEEP_UNKNOWN_STREAMS` = `true`
- `ANNOTATE_STREAMS` = `true` pour afficher les marqueurs de sous-titres FR
- `PRIORITIZE_FRENCH_AUDIO` = `true` pour mettre les VF en premier
- `ANNOTATE_FRENCH_AUDIO` = `true` pour afficher les marqueurs VF
- `UPSTREAM_TIMEOUT_MS` = `8000`

Ne commit jamais ton URL Debridio réelle.

## Marqueurs

- `🇫🇷 VF AUDIO` : VF détectée avec forte confiance
- `🟠 VF POSSIBLE` : indication française ambiguë, non assimilée à une VF certaine
- `🇫🇷 FR SUB EMBEDDED` : sous-titres FR détectés avec forte confiance
- `🟡 FR SUB POSSIBLE` : sous-titres FR possibles

Les marqueurs audio et sous-titres peuvent coexister sur le même flux sans mélanger leurs scores.

## Exemples

- `Movie.2026.1080p.TRUEFRENCH` → VF certaine
- `Movie.2026.2160p.VFF` → VF certaine
- `Movie.2026.1080p.VFQ` → VF certaine
- `Movie.2026.MULTI.VFI` → VF certaine
- `Film.Francais.2026.1080p.FRENCH` → VF certaine
- `Movie.2026.1080p.VOSTFR` → pas VF, sous-titres FR
- `Movie.2026.1080p.FRENCH.SUBS` → pas VF, sous-titres FR
- `Movie.2026.1080p.MULTI` → pas de VF déduite automatiquement

## Déploiement

1. `npm install`
2. pousse le projet sur GitHub
3. importe le repo dans Vercel
4. ajoute les variables d'environnement
5. déploie

Une fois déployé :

- `https://TON-PROJET.vercel.app/manifest.json`
- `https://TON-PROJET.vercel.app/stream/movie/tt0114709.json`

Puis installe dans Stremio :

`stremio://TON-PROJET.vercel.app/manifest.json`
"# FR-Embedd" 
