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
