# Vidéos « vers par vers »

Les vidéos produites par [MouridLab/xassida-videos](https://github.com/MouridLab/xassida-videos) affichent le vers chanté, qui s'éclaire mot par mot au rythme du kourel. Xassida Search les présente sur la fiche de l'œuvre, sous le lecteur, dans la section « Écouter en lisant ».

## Parcours

```mermaid
flowchart LR
    C[xassida-calage] -->|paquet .zip| V[xassida-videos]
    V -->|out/slug : video.mp4, short.mp4, miniature.png| I[npm run import:video]
    I -->|fichiers| S[(Bucket privé)]
    I -->|ligne non publiée| D[(lyric_videos)]
    D -->|accord du kourel + validation| F[Fiche de l'œuvre]
    Y[YouTube] -.->|youtube_url facultatif| F
```

1. Rendre le kit dans xassida-videos (`npm run kit -- <slug>`).
2. Vérifier sans rien envoyer :
   ```bash
   npm run import:video -- ../xassida-videos <slug> [--khassida=<slug du catalogue>]
   ```
   `--khassida` sert quand le slug du kit diffère de celui de l'œuvre (`muqadimatul-amdah` dans les vidéos, autre graphie dans le catalogue).
3. Envoyer : même commande avec `--apply`. Les fichiers vont dans `videos/{khassida_id}/{slug}/`, la ligne `lyric_videos` est créée **non publiée**.
4. Publier, dans Supabase, par un membre de l'équipe :
   - `kourel_consent = true` seulement avec l'accord écrit du kourel ;
   - puis `is_verified = true`. La base refuse la publication sans l'accord (`lyric_videos_consent_before_publication`).
5. Si la vidéo est publiée sur YouTube, renseigner `youtube_url` (et `short_youtube_url`) ou relancer l'import avec `--youtube=…` : la fiche affiche alors le lecteur YouTube et notre stockage ne sert plus aucun octet.

Un nouvel import du même slug remplace les fichiers et remet `is_verified` à `false` : la vidéo est relue avant de réapparaître. L'accord du kourel est conservé.

## Données

| Colonne | Rôle |
| --- | --- |
| `khassida_id` | œuvre de la fiche |
| `slug` | slug du kit xassida-videos, unique |
| `title`, `kourel` | repris du `project.json` du kit |
| `video_object_key`, `short_object_key`, `poster_object_key` | fichiers du bucket |
| `duration_seconds` | lue dans l'en-tête MP4 |
| `youtube_url`, `short_youtube_url` | lecture via YouTube quand ils existent |
| `audio_source_url` | source de l'enregistrement |
| `kourel_consent`, `is_verified` | publication |

La RLS ne montre au public que les vidéos validées d'œuvres publiées. La route `/api/lyric-videos/{id}/{video|short|poster}` redirige vers une URL signée (3 h pour une vidéo, 15 min pour la miniature).

## Stockage distant

Les vidéos sont lourdes : environ 1 Go pour 42 min avec le réglage de rendu d'origine, environ 270 Mo depuis que xassida-videos encode en CRF 26. Elles ne doivent rester ni dans Git, ni sur le poste de travail une fois importées.

Recommandation :

| Rôle | Service | Pourquoi |
| --- | --- | --- |
| Diffusion publique | YouTube (`youtube_url`) | gratuit, sans limite, lecteur adaptatif ; c'est déjà le canal de MouridLab Kourel |
| Archive et lecture sur le site avant YouTube | Cloudflare R2 | compatible S3 (aucun changement de code), 10 Go gratuits puis environ 0,015 $/Go/mois, **aucun frais de sortie** pour le streaming |
| Développement | MinIO local | inchangé |

Le client de `lib/minio.ts` est un client S3 générique : passer sur R2 ne demande que les variables d'environnement.

```env
MINIO_ENDPOINT=https://<id-de-compte>.r2.cloudflarestorage.com
MINIO_REGION=auto
MINIO_ACCESS_KEY=<clé d'API R2>
MINIO_SECRET_KEY=<secret d'API R2>
MINIO_BUCKET=xassida-media
MINIO_FORCE_PATH_STYLE=true
```

Le bucket reste privé : les fichiers sortent uniquement par les URL signées des routes `/api/*`.
