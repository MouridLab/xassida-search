# Lecteur calé : lire, écouter, veillée

Une xassida « calée » a été synchronisée avec un enregistrement dans l'outil de calage MouridLab
(xassida-calage) : on sait où est chaque vers et chaque mot sur la page, et quand le kourel le chante.

- **Données** : `data/calages/<slug>.json`, la géométrie des pages et les moments chantés.
  Ni son, ni image, ni nom de fichier source.
- **Page** : `/lecture/<slug>`, avec trois modes : Lire, Lire et écouter (`#ecouter`), Veillée (`#veillee`).
  `#t=45` ouvre l'écoute à 45 s.
- **Médias** : pages et son dans le bucket des médias, sous `calages/<slug>/`.
  Ils sont servis par `/api/calages/<slug>/<fichier>`, qui renvoie vers une adresse signée.
  Tant qu'ils ne sont pas en ligne :
  - la page s'affiche en silhouette (un trait par mot) ;
  - le texte avance seul, sans son.
- **Lien avec le catalogue** : le champ `oeuvre` donne le slug de la fiche.
  La fiche affiche alors « Lire et écouter ».

## Ajouter une xassida calée

```bash
bun scripts/importer-calage.ts ../xassida-videos/public/projects/<slug>/project.json [--oeuvre <slug-fiche>]
bun --env-file=.env.local scripts/publier-calage.ts <slug>                 # à blanc
bun --env-file=.env.local scripts/publier-calage.ts <slug> --appliquer     # copie depuis le coffre
```

⚠️ Droits : l'enregistrement appartient au kourel, les pages à leur éditeur. Il faut leur accord avant publication.
`--sans-son` met en ligne les pages seules.

⚠️ Bande passante : une écoute complète télécharge tout le fichier son (60 Mo pour Muqadimatul Amdah).
Le quota gratuit de Backblaze ne suffit pas pour un usage public. Il faut un CDN (Cloudflare) devant le bucket.
