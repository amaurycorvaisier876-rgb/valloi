# Valloi — feuille de route après 0.27.0

Cette liste conserve les demandes des versions précédentes. « Présent en partie » indique qu’un module, un écran ou un prototype existe ; cela ne signifie pas que le système complet demandé est livré. La mise à jour 0.27.0 est consacrée à l’audit et à la stabilité.

## Priorité 1 — Compléter les journées du calendrier

- Terminer les interactions et la validation en navigateur des activités des Jours 1 à 18 ; la suite de tests actuelle couvre surtout les modules des Jours 19 à 25.
- Renforcer les tests de bout en bout pour les trois difficultés, les retours après fermeture, les récompenses cumulatives et les migrations de sauvegarde sur l’ensemble des 25 journées.
- Pour le Jour 24, compléter l’atelier d’emballage, le rangement du traîneau, la décoration du sapin avec les seules étoiles réellement obtenues et l’intégration des commerces festifs.
- Garder la finale du Jour 25 facultative, la date de révélation contrôlée par le serveur et tout média personnel dans le stockage privé. Ne jamais activer automatiquement le personnage d’Amaury.

## Priorité 2 — Royaume et forêt permanents

- Étendre le royaume enchanté en une destination permanente avec des cartes distinctes, des créatures animées, des quêtes persistantes, une cabane aménageable et des recettes utilisant les ressources fantastiques.
- Étendre la forêt au-delà des labyrinthes du calendrier : cartes propres à chacun des huit milieux, comportements et horaires des animaux, carnet naturaliste plus complet, ressources reliées à l’artisanat et quêtes secondaires.
- Éviter les doublons entre ressources fantastiques, forestières, mini-jeux et inventaire existant.

## Priorité 3 — Fête foraine explorable

- Construire une zone permanente avec entrée, place, grande roue, carrousel, scène, jardin des lanternes, stands et boutique de souvenirs réellement reliés à l’inventaire et à l’économie en Cœurs.
- Compléter l’observation panoramique, les animations, les horaires des spectacles et la circulation limitée des habitants.
- Les dix attractions du Jour 22 disposent d’un module et de simulations de parcours ; leur intégration dans une fête explorable et ses commerces reste à achever.

## Priorité 4 — Sports et déplacements

- Construire le complexe sportif explorable : football, basketball, tennis, piscine, course, gymnastique, yoga, vestiaires, tribune et accueil.
- Développer les activités permanentes (football arcade, basketball, tennis, course, natation, cyclisme, gymnastique, yoga, badminton, bowling et tennis de table), chacune avec contrôles simples, score et records.
- Ajouter tournois facultatifs, manches, classements, cérémonies, médailles et trophées.
- Créer le magasin de sport, les vélos classiques, de ville et de montagne, leurs collisions, rangement, personnalisation et accélération facultative Quest 2.
- Relier ces systèmes à la progression Sport sans normes physiques ni pénalité de déconnexion.

## Priorité 5 — Musique et danse

- Développer l’école de musique, l’habitant spécialiste, les salles, les concerts programmés et une salle de spectacle explorable.
- Terminer un éditeur de compositions sauvegardées avec tempo, pistes, instruments, édition, lecture et usage facultatif dans l’habitation.
- Ajouter progressivement des instruments véritablement jouables, des danses distinctes, des favoris et listes de lecture dans l’application Musique.
- Garder les médias ajoutés par l’administrateur privés, soumis aux permissions Supabase et à la date serveur ; ne jamais publier de fichier personnel dans GitHub.

## Priorité 6 — Construction, artisanat et économie

- Développer la construction libre et l’aménagement cohérent des pièces, jardins, cabanes et nouveaux meubles interactifs.
- Ajouter les commerces physiques autonomes demandés : instruments, studio musical, équipements sportifs, location de vélos, accessoires et centre de loisirs.
- Relier stock, horaires, ventes automatiques facultatives, recettes, prix et transactions exclusivement aux Cœurs virtuels.
- Étendre les meubles et vêtements sportifs, musicaux, forestiers, fantastiques et festifs à partir des systèmes existants, sans inventaire parallèle.

## Priorité 7 — Coopération narrative facultative

- Développer les promenades, sports, musique, visites, photos, activités festives et énigmes coopératives avec Amaury uniquement lorsque le compte administrateur l’a explicitement autorisé.
- Préserver les limites d’accès et ne pas fabriquer de souvenirs personnels réels dans les dialogues ou les sauvegardes.

## Priorité 8 — Qualité, confidentialité et appareils

- Élargir la couverture automatisée des anciens mini-jeux et des parcours de bout en bout avec sauvegardes synthétiques.
- Vérifier le comportement réel dans Chromium, mobile tactile et Meta Quest 2 physique ; les contrôles clavier/pointeur automatisés ne remplacent pas un essai sur casque.
- Continuer la mesure de la mémoire, des animations hors écran, des caches, de l’audio et des performances sur appareils modestes.
- Ajouter un panneau de diagnostic FPS/mémoire au laboratoire : le laboratoire actuel ne fournit pas de mesure de performance exploitable.
- Revoir les recommandations Supabase après chaque évolution du schéma, sans affaiblir les politiques RLS ni lire de sauvegarde privée pendant les tests.

## État de vérification 0.27.0

- Confirmé par code et tests automatisés : catalogue vestimentaire 0.19 de 100 entrées, chemins de dessin face/profil gauche/dos/profil droit, mécanismes synthétiques de connexion admin/joueuse, dates du calendrier à minuit Europe/Paris, simulations des niveaux des Jours 19 à 24, récompenses uniques et migration synthétique du Jour 25.
- Vérifié dans GitHub Actions : smoke tests Chromium à ordinateur et téléphone, calendrier et reprise d’une sauvegarde synthétique réussis.
- Non vérifié dans ce travail : appareils physiques, interactions réelles sur Quest 2, création de comptes de test Supabase, accès croisé authentifié à des données appartenant à un autre compte, rendu visuel photographique de chaque vêtement et l’ensemble des actions des Jours 1 à 18.
- Les alertes Supabase sur les politiques permissives multiples sont des avertissements de performance dans le schéma actuel : les règles distinctes séparent des rôles et modes différents. Elles n’ont pas été modifiées. L’option de protection contre les mots de passe compromis est désactivée et reste un réglage à examiner dans le tableau de bord Supabase.
