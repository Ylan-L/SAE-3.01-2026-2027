Décision n°1 : seuil de gel strict (<)

Un jour de gel est un jour où t_min < seuil_gel_c. Une journée dont la température minimale est exactement égale au seuil n’est pas comptée.
Pourquoi : c’est la définition inscrite dans le schéma de dim_culture, appliquée à l’identique dans le SQL (t_min < k.seuil_gel_c) et dans indicateurs.py. Une seule règle partout évite que le SQL et le Python donnent deux résultats différents.
Impact mesuré : à Reims, 3 jours ont une température minimale d’exactement 0,0 °C en avril-mai (2001, 2041, 2043). Avec <, Reims compte 5 jours de gel sur 2001-2003 (1,7 par an) et 0 sur 2041-2043. Avec ≤, elle en compterait 6 (2 par an) puis 2 (0,7 par an). Le choix ne change pas le sens de l’évolution, mais il change le niveau annoncé pour 2041-2043.
Test associé : test_gel_seuil_strict_et_moyenne_sur_horizon.
Limite : le seuil de chaque culture est lui-même une approximation (il dépend du stade et de la variété), d’un ordre comparable à l’écart entre < et <=

Décision n°2 : les jours incohérents (t_min > t_max) sont écartés

Un jour est incohérent quand sa température minimale est supérieure à sa température maximale. Ces jours sont écartés du calcul : precalcul_grille.py remplace t_min, t_max et t_moy par une valeur vide, et indicateurs.py ignore les jours sans valeurs.
Pourquoi : un jour où t_min dépasse t_max est une erreur des données du modèle. Le garder fausserait le GDD, le stress thermique et le bilan hydrique. indicateurs.py refuse d'ailleurs de calculer sur ces jours (erreur t_min > t_max), donc il faut les traiter avant.
Impact mesuré : le nombre de jours écartés dépend du modèle et de la commune. Avec MRI_AGCM3_2_S : 139 jours pour Brest et 806 pour Montpellier. Avec CMCC_CM2_VHR4 : 478 pour Brest et 95 pour Montpellier ; huit communes n'en ont aucun. Pour MRI, en échangeant t_min et t_max au lieu d'écarter ces jours, le GDD du maïs change de 0,4 à 0,8 % à Brest et de 2,0 à 3,8 % à Montpellier ; l'évolution entre 1991-2020 et 2021-2050 change d'au plus 6,9 °C·j. Ce test n'a pas été refait pour CMCC. Pour MRI, le choix ne change pas le sens de l'évolution.
Test associé : test_jour_incoherent_ecarte_avant_calcul.
Limite : on supprime des jours réels sans connaître la cause de l'erreur (arrondi ou défaut du modèle). Le problème touche surtout Montpellier avec MRI et Brest avec CMCC, soit environ 2 à 4 % des jours de la série.

Décision n°3 : seuils et règle du verdict global

Le verdict global (« viable », « à risque », « non viable ») est calculé dans api.js à partir de quatre indicateurs. Chacun est comparé à deux seuils (favorable / à surveiller / à risque) :
- gel : favorable jusqu'à 1 jour/an, à surveiller jusqu'à 4, à risque au-delà ;
- chaleur (stress thermique) : favorable jusqu'à 5 jours/an, à surveiller jusqu'à 15, à risque au-delà ;
- eau (bilan hydrique) : favorable à partir de -100 mm, à surveiller jusqu'à -250 mm, à risque en dessous ;
- maturité : favorable à partir de 100 % du cycle, à surveiller jusqu'à 85 %, à risque en dessous.
Règle : le gel et la maturité sont des indicateurs « durs », la chaleur et l'eau des indicateurs « doux ». Un indicateur dur « à risque » donne « non viable ». Sinon, un indicateur dur « à surveiller », un indicateur doux « à risque » ou deux indicateurs doux « à surveiller » donnent « à risque ». Dans tous les autres cas, le verdict est « viable ».
Pourquoi : un gel qui détruit les bourgeons ou un cycle qui ne peut pas s'achever fait perdre la récolte, alors que la chaleur et le manque d'eau la dégradent et peuvent être compensés (irrigation, choix de variété). Les seuils de gel et de stress thermique utilisés pour compter les jours viennent du référentiel dim_culture, avec leurs sources, et sont propres à chaque culture.
Ce qui n'est pas sourcé : les seuils du verdict ci-dessus sont des conventions d'équipe, identiques pour toutes les cultures. Ils n'ont pas été validés par une source agronomique.
Impact : le verdict change avec ces seuils. Exemple : à Toulouse pour le maïs grain sur 2021-2050, il est « à risque » à cause du bilan hydrique (-380 mm) et du stress thermique (14,6 jours/an).
Limite : le bilan hydrique est la pluie moins l'ET0 (Hargreaves), sans coefficient cultural, et ne tient pas compte du besoin en eau de chaque culture (300 à 650 mm). Le verdict est indicatif, pas un conseil agronomique.
Test associé : aucun à ce jour.

Décision n°4 : règle de confiance (« Modérée » en cas de désaccord entre modèles)

La confiance affichée dans l'application (api.js, fonction confiance) dépend du nombre de modèles disponibles, du nombre d'années calculées par période et de l'accord entre modèles :

- points de base : 1 modèle = 1 pt, 2 modèles = 2 pts, 3 modèles ou plus = 3 pts ; plus 1 pt pour 10 à 19 années ou 2 pts pour 20 années et plus (maximum 5 barres) ;
- désaccord : si, pour au moins un des quatre indicateurs (gel, chaleur, eau, maturité), les modèles donnent des statuts différents (« favorable », « à surveiller », « à risque »), le score est plafonné à 3 barres ;
- niveau affiché : 4 ou 5 barres = « Bonne », 3 barres = « Modérée », 1 ou 2 barres = « Faible ».

Pourquoi : afficher « Bonne » dès que deux modèles existent masquerait le fait que les modèles ne conduisent pas au même diagnostic sur un indicateur.

Impact mesuré : à Toulouse pour le maïs grain sur 2021-2050, MRI_AGCM3_2_S donne environ 12 jours/an de stress thermique (« à surveiller ») contre 17 jours/an avec CMCC_CM2_VHR4 (« à risque »). Sans cette règle, la confiance serait « Bonne » (2 + 2 = 4 barres) ; avec cette règle, elle est ramenée à « Modérée » (3 barres).

Test associé : aucun test automatique côté JS à ce jour (vérifié dans l'interface sur Toulouse / maïs grain).

Limite : cette règle est une convention d'équipe qui détecte un désaccord de classe (passage d'un seuil), pas l'amplitude continue de l'écart ; de plus, avec 2 modèles seulement, le maximum atteignable reste de 4/5.

Décision n°5 : calcul du décalage des zones de culture et accord entre les modèles climatiques

Pour étudier le décalage des zones de culture à l'horizon 2050, nous avons choisi de comparer les verdicts de viabilité entre la période de référence (1991-2020) et la période projetée (2021-2050), pour chaque combinaison commune-culture.

Le script decalage_zones.py exploite les 640 faits précalculés de notre base (16 communes × 10 cultures × 2 horizons × 2 modèles climatiques).

Pour chaque période, nous calculons la moyenne des indicateurs disponibles des deux modèles MRI_AGCM3_2_S et CMCC_CM2_VHR4 (gel, stress thermique, bilan hydrique et maturité), puis nous appliquons les règles du verdict global définies dans la décision n°3.

Nous avons attribué une valeur numérique à chaque verdict :

- Non viable = 0 ;
- À risque = 1 ;
- Viable = 2.

La comparaison des deux périodes permet de déterminer trois évolutions possibles :

- Amélioration : le verdict futur est supérieur au verdict de référence ;
- Dégradation : le verdict futur est inférieur au verdict de référence ;
- Stable : les deux verdicts sont identiques.

Pourquoi : cette méthode permet d'identifier les communes dans lesquelles les conditions agro-climatiques pourraient devenir plus ou moins favorables à une culture d'ici 2050. Nous avons choisi de calculer la moyenne des indicateurs avant d'appliquer les règles du verdict afin de conserver la même méthode de calcul que celle utilisée dans notre application web (api.js).

Accord entre les modèles : pour tenir compte de l'incertitude climatique, nous calculons également l'évolution indépendamment pour chaque modèle. L'accord est considéré comme positif uniquement lorsque les deux modèles donnent la même évolution que celle obtenue à partir de la moyenne des indicateurs.

Cette vérification complète la décision n°4, qui concerne la confiance accordée aux résultats d'une période donnée.

Impact mesuré : sur les 160 combinaisons commune-culture étudiées, nous obtenons :

- 13 améliorations (8,1 %) ;
- 12 dégradations (7,5 %) ;
- 135 situations stables (84,4 %).

Ainsi, 25 combinaisons sur 160 changent de verdict entre les deux périodes, soit environ 15,6 %.

Par exemple, pour le maïs grain, Strasbourg passe de « À risque » à « Viable », tandis que Lyon passe de « Viable » à « À risque ». Dans ces deux cas, les deux modèles climatiques confirment le sens de l'évolution.

Les résultats sont exportés dans le fichier preuves/decalage_zones.csv afin de permettre leur analyse et leur exploitation par le pôle DEV.

Tests associés : test_decalage_zones.py contient 32 tests unitaires vérifiant les seuils de verdict, les neuf transitions possibles entre les verdicts, la gestion des données manquantes, les doublons, les grilles incomplètes et les désaccords entre modèles. Les 32 tests réussissent.

Limites : les seuils de viabilité restent des conventions d'équipe (décision n°3). Une situation stable ne signifie pas que les conditions climatiques sont identiques, car les indicateurs peuvent évoluer sans franchir les seuils de classification.

De plus, la moyenne des indicateurs peut entraîner un changement de verdict alors que les deux modèles conservent individuellement leur verdict initial. Ce comportement est couvert par le test test_deux_modeles_stables_mais_moyenne_degradee.

Enfin, notre étude repose sur 16 communes de référence et deux modèles climatiques. Elle permet d'identifier des tendances locales d'évolution de la viabilité agricole, mais ne permet pas de délimiter précisément les futures zones de culture sur l'ensemble du territoire français.

Décision n°6 : estimation de l'évapotranspiration par Hargreaves et choix de la température moyenne

Pour calculer le bilan hydrique climatique, nous utilisons la méthode de Hargreaves afin d'estimer l'évapotranspiration de référence (ET0), conformément aux consignes du J4.1.

La formule utilisée dans indicateurs.py est la suivante :

ET0 = 0,0023 × Ra × (t_moy + 17,8) × √(t_max − t_min)

Le rayonnement extraterrestre (Ra) est calculé à partir de la latitude de la commune et du numéro du jour dans l'année. Il est ensuite multiplié par le coefficient 0,408 afin de convertir les MJ/m²/jour en équivalent d'évaporation en mm/jour.

Le bilan hydrique correspond à la somme des précipitations moins l'évapotranspiration de référence sur la saison de la culture. Nous calculons ensuite la moyenne des bilans saisonniers sur les années exploitables de chaque horizon.

Choix retenu : nous utilisons en priorité la température moyenne journalière fournie par Open-Meteo (temperature_2m_mean). Lorsqu'elle est absente, nous utilisons la moyenne des températures minimale et maximale : (t_min + t_max) / 2.

Les journées dont les températures minimale ou maximale sont absentes sont ignorées. Les journées incohérentes sont écartées conformément à la décision n°2. Une précipitation manquante est traitée comme une valeur nulle (0 mm), conformément au contrat d'interface.

Pourquoi : la méthode de Hargreaves permet d'estimer l'évapotranspiration à partir des données disponibles dans nos séries climatiques, sans nécessiter directement l'humidité de l'air ni la vitesse du vent. L'utilisation prioritaire de la température moyenne fournie par Open-Meteo permet de conserver la cohérence avec notre contrat d'interface DEV-DATA.

La FAO utilise une définition standardisée de la température moyenne reposant sur (t_min + t_max) / 2. Notre choix constitue donc une adaptation de cette convention.

Impact mesuré : une comparaison effectuée sur le maïs grain à Toulouse, pour les deux horizons et les deux modèles climatiques, donne les résultats suivants :

- MRI, 1991-2020 : −297,6 mm avec notre méthode contre −299,3 mm avec la moyenne min/max ;
- MRI, 2021-2050 : −363,0 mm contre −364,6 mm ;
- CMCC, 1991-2020 : −291,8 mm contre −293,0 mm ;
- CMCC, 2021-2050 : −396,0 mm contre −397,0 mm.

L'écart maximal observé est de 1,7 mm par saison. Sur cet exemple, le choix de la température moyenne ne modifie ni le sens de l'évolution du bilan hydrique ni le verdict global de viabilité.

Tests associés : test_bilan_hydrique.py contient 7 tests unitaires permettant de vérifier le calcul du rayonnement extraterrestre, la méthode de Hargreaves, les bilans hydriques positifs et négatifs ainsi que le cumul saisonnier et la moyenne sur plusieurs années.

Deux tests utilisent directement les résultats de référence des exemples n°8 et n°20 du document FAO-56. Les 7 tests réussissent.

Limites : la méthode de Hargreaves reste une estimation de l'évapotranspiration de référence. Elle n'a pas été calibrée localement avec la méthode de Penman-Monteith.

Notre bilan hydrique ne prend pas en compte les réserves en eau du sol, l'irrigation, le ruissellement ni les coefficients culturaux propres à chaque plante. Le traitement des précipitations manquantes comme nulles peut également accentuer artificiellement le déficit hydrique.

La comparaison des deux méthodes de calcul de la température moyenne reste limitée au maïs grain à Toulouse. Les résultats ne peuvent donc pas être généralisés à l'ensemble des communes et des cultures sans vérification supplémentaire.

Source : Allen et al. (1998), FAO-56, Crop Evapotranspiration, chapitre 3, équations 9, 20 à 25 et 52, et chapitre 4, exemple n°20.

https://www.fao.org/4/x0490e/x0490e07.htm
https://www.fao.org/4/x0490e/x0490e08.htm