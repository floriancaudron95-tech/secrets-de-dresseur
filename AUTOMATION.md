# Production automatique — runbook

Ce runbook décrit une production complète : un épisode, de la recherche à la programmation sur YouTube, TikTok et Facebook.

- **Cadence :** 2 épisodes par semaine sur chaque réseau, chacun à ses meilleurs jours (`editorial/slots.json`) : YouTube vendredi et samedi, TikTok samedi et lundi, Facebook mercredi et jeudi.
- **Avance maximale :** une semaine. On ne produit pas un épisode dont le jour de diffusion serait à plus de 7 jours.
- **Règle de diffusion :** sur un réseau, au plus un épisode par jour. Un même épisode peut sortir des jours différents selon le réseau, mais l'ordre des épisodes est le même partout.
- **Déclenchement :** une tâche planifiée, dans le cloud, sans intervention.
- **En fin de run :** une notification résume le résultat, succès ou échec.

## Règles non négociables

1. **Ne rien inventer.**
   - Chaque affirmation du script doit être recoupée par au moins 2 sources fiables. Fiables : interviews officielles, Bulbapedia, Poképédia, presse spécialisée, Guinness, PSA.
   - Un fait invérifiable est retiré du script, sauf s'il est présenté comme une rumeur (voir ci-dessous).
   - Les rumeurs sont bienvenues, à condition de le dire clairement :
     - à l'oral (« selon une rumeur », « on raconte que », « rien ne l'a jamais confirmé ») et à l'écran (gabarit `myth`, verdict RUMEUR, FAUX ou NON CONFIRMÉ) ;
     - ce qui est sourcé (≥ 2 sources), c'est que la rumeur existe ou a circulé, et ce qu'on sait réellement à son sujet ;
     - jamais de rumeur présentée comme un fait, ni dans le titre ni dans les textes des réseaux.
   - Un sujet dont le cœur est une rumeur peut être traité comme tel (épisode « rumeur ») au lieu d'être rejeté. Il n'est « rejeté » (raison dans `editorial/backlog.json`) que si même l'existence de la rumeur est invérifiable.
   - Pour un chiffre qui évolue (prix, records), utiliser la donnée la plus récente et la dater dans le script.
2. **Droits.**
   - Musique et bruitages : uniquement nos synthés (`scripts/audio.py`).
   - Images : sprites officiels via PokéAPI pour les Pokémon, et image réelle de chaque carte dont parle l'épisode (pokemontcg.io, champ `tcg`). Tout le reste est du pixel art original.
   - Aucun logo officiel.
3. **Voix :** ElevenLabs « Florian », modèle eleven_v4.
   - La clé est injectée par le proxy du cloud. Ne jamais l'écrire nulle part.
4. **Aucune publication si un contrôle bloquant échoue.**
   - Dans ce cas, envoyer une notification avec le problème et la piste de correction.
5. **Ne jamais modifier** `.claude/settings.json` ni les autorisations.

## Déroulé

| # | Étape | Commande / outil |
|---|---|---|
| 0 | Mise à jour + dépendances | `git pull` puis `bash scripts/bootstrap.sh` |
| 1 | Place dans les files Buffer | `list_posts` (statut programmé) sur les 3 canaux de `editorial/slots.json`. Si un canal a déjà ≥ 7 publications programmées, arrêter sans rien produire (pas de notification). Puis lancer tout de suite l'étape 11 (`next_slots.py`) : si elle renvoie `"too_far": true` (un des créneaux à plus de 7 jours), arrêter aussi sans rien produire ni notifier. |
| 2 | Sujet | `python3 scripts/next_topic.py` (catégorie la plus en retard sur 50/25/10/10/5). S'il reste moins de 6 sujets « idée », ou aucun dans la catégorie demandée : chercher de nouvelles anecdotes vérifiables (WebSearch) et les ajouter à `editorial/backlog.json` (même format, statut « idée ») avant de continuer. |
| 3 | Recherche | WebSearch / WebFetch : établir 5 à 10 faits, chacun avec ≥ 2 sources. Les rumeurs sont gardées si elles sont présentées comme telles (voir les règles), sinon écartées. |
| 4 | Script | `episodes/<slug>/script.txt` (voir plus bas) |
| 5 | Voix | `python3 scripts/voice.py <slug> --takes 2 --target 82`. Scribe doit être ≥ 0,97. Sinon corriger la prononciation `{affiché\|prononcé}` et relancer une fois. |
| 6 | Storyboard | `python3 scripts/words.py <slug>` puis écrire `episodes/<slug>/episode.json` |
| 7 | Métadonnées | `episodes/<slug>/publish.json` |
| 8 | Fabrication | `bash scripts/build.sh <slug>`, qui enchaîne : sprites et cartes réelles → contrôles du storyboard → musique → bruitages → rendu → mastering → planche → QA |
| 9 | Contrôle visuel | Regarder `out/<slug>/review/sheet.png` et `out/<slug>/miniature.png`. Rien ne doit passer sous les sous-titres (y 1230 à 1410) ni dans les marges réseaux. Corriger `episode.json` et relancer l'étape 8 si besoin. |
| 10 | Hébergement | `python3 scripts/media.py push <slug> --keep <vidéos encore programmées>`. Pour `--keep` : les fichiers `epXXX-*.mp4` des publications encore en attente dans Buffer. |
| 11 | Créneaux | Écrire les dates programmées dans un fichier (format en tête de `scripts/next_slots.py`), puis lancer `python3 scripts/next_slots.py <fichier>`. Il renvoie, pour chaque réseau, son prochain créneau libre (`editorial/slots.json`), date et heure. Ne jamais choisir une date à la main. |
| 12 | Programmation | `python3 scripts/buffer_payloads.py <slug> --youtube … --tiktok … --facebook …`, puis `create_post` × 3 avec exactement ces paramètres |
| 13 | Archivage | Voir la liste ci-dessous. |
| 14 | Notification | Titre, catégorie, dates de diffusion par réseau, durée, QA. En cas d'échec : l'étape et l'erreur. |

**Archivage (étape 13)**
- Dans `editorial/backlog.json`, passer le statut du sujet à « produit ».
- Ajouter l'épisode à `editorial/history.json`, avec ses dates par réseau.
- Faire un commit de `episodes/<slug>/` (sans les .wav), puis `git push origin main`.

## Script (`script.txt`)

**Longueur et structure**
- 190 à 230 mots, soit 75 à 90 s de voix. La vidéo finale doit durer entre 60 et 95 s.
- Structure de `CHARTE.md` :
  - accroche choc (0–4 s) ;
  - contexte (4–20 s) ;
  - développement (20–50 s) ;
  - révélation (50–75 s) ;
  - conclusion avec une question au spectateur (75–90 s).

**Balisage**
- `{affiché|prononcé}` : nombres en toutes lettres, noms japonais phonétiques (Mew → `{Mew|Miou}`).
- `[curious]`, `[excited]`, `[whispers]`, `[mischievously]`, `[playfully]` : directions de jeu.
- `<0.3>` : silence ajouté, en secondes.
- Une ligne = un paragraphe.

**Ton**
- Conteur complice, phrases courtes, tutoiement du spectateur.
- Prudence de formulation (« environ », « selon… ») quand les sources l'exigent.

## Storyboard (`episode.json`)

**Exemple complet :** `episodes/_demo/episode.json`, qui utilise les 15 gabarits.

**Gabarits disponibles**
- Leurs champs sont documentés en tête de chaque gabarit, dans `src/series/templates.tsx`.
- Liste : hook, place, pokemon, card, booster, counter, chart, quote, console, battle, myth, compare, grid, tv, outro.

**Champs de l'épisode**

| Champ | Valeur |
|---|---|
| `episode` | `epXXX` |
| `num` | numéro de l'épisode |
| `slug` | identifiant de l'épisode |
| `title` | titre |
| `stamp` | 2 à 4 mots en capitales |
| `accent` | rose \| herbe \| violet \| rouge \| ocean \| lagon \| or \| braise |
| `category` | catégorie éditoriale |
| `fps` | 30 |
| `tail` | 3.2 |
| `lead` | 0.15 |
| `hookEnd` | index du dernier mot de l'accroche |
| `hits` | mots des temps forts musicaux |
| `keywords` | mot en minuscules → `nom` \| `nombre` \| `vedette` \| `alerte` |
| `scenes` | voir plus bas |
| `thumbnail` | `{pokemon, lines[3], banner, bannerHighlight}` |

**Règles des scènes**
- Une scène dure entre 2 et 6 s, soit un changement visuel toutes les 2 à 4 s.
- La première scène commence au mot 0 et la dernière est un `outro`.
- Les repères (`reveal`, `at`, `flip`…) sont des index de mots situés **dans** la scène.
- Le style musical est l'un de : hook, context, secret, build, playful, slow, glitch, hype, triumph, dream, outro.
- Champs réservés par le moteur, à ne jamais mettre dans une scène : `from`, `dur`. Pour un compteur, la valeur de départ s'appelle `start`.
- Carte réelle : dès qu'une scène `card` (ou un `hook` avec `card`) montre une carte précise, ajouter `"tcg": "<id>"`, l'identifiant pokemontcg.io de la bonne version (ex. `base1-4` = Dracaufeu du Set de Base). Le chercher avec `curl -s 'https://api.pokemontcg.io/v2/cards?q=name:charizard'` et vérifier le set et le numéro. `scripts/fetch_cards.py` (lancé par `build.sh`) télécharge l'image. Éviter `focus` sur une carte réelle (elle passerait sous les sous-titres). Carte absente de pokemontcg.io (cartes japonaises, promos de concours) : déposer l'image dans `public/cards/<nom>.png` et mettre `"tcg": "<nom>"` ; `fetch_cards.py` ne retélécharge pas une image déjà présente (ex. `illustrator`).
- Carte : `focus` permet un gros plan sur un détail (nom, coin, illustration) et `stamps` affiche des tampons. Ces deux champs sont documentés dans `templates.tsx`.
- Un champ `source` (+ `sourceAt`) affiche la source à l'écran pour les chiffres clés.
- Vérification : `npx tsx scripts/cues.ts <slug>` contrôle tout cela et refuse un storyboard incohérent.

## Métadonnées (`publish.json`)

```json
{
 "youtube": {"title": "≤ 100 caractères, finit par #shorts", "text": "description + 📚 Sources + mention Nintendo + hashtags"},
 "tiktok": {"text": "accroche + question + hashtags"},
 "facebook": {"text": "accroche + question + 📚 Sources + mention Nintendo + hashtags"},
 "coverMs": 5300,
 "sources": [{"name": "Bulbapedia — …", "url": "https://…"}],
 "facts": [{"claim": "…", "sources": ["Bulbapedia", "Guinness"]}]
}
```

- Aucun numéro d'épisode dans les textes (ni « dossier #00X », ni renvoi à un autre épisode) : chaque épisode doit rester republiable seul.
- Mention obligatoire (YouTube et Facebook) : « Pokémon © Nintendo / Creatures / GAME FREAK. Vidéo de fan indépendante, non affiliée. »
- La mention « contenu généré par IA » est activée sur YouTube et TikTok (`isAiGenerated: true`), à partir de l'épisode #005 : test de l'auteur pour mesurer l'effet sur les statistiques (#002 à #004 sont sortis sans). Noter `"ai_label": true` dans l'entrée de `editorial/history.json`.

## En cas de panne

**Le conteneur a été recréé.** L'étape 0 réinstalle tout. Les fichiers .wav se régénèrent :
- la voix avec `voice.py <slug> --reuse` (aucun crédit consommé) ;
- la musique et les bruitages avec `audio.py`.

**Problème côté ElevenLabs.**
- Erreur 401 ou 403 : la clé n'est plus valide. Notifier l'utilisateur.
- Plus de crédits : notifier aussi.
- Ne jamais demander la clé dans la conversation.

**Problème côté Buffer.**
- File pleine : attendre le prochain run.
- Autre erreur : notifier.

**Le rendu échoue.** Lire l'erreur, corriger `episode.json` (champ manquant, index hors scène), puis relancer l'étape 8.
