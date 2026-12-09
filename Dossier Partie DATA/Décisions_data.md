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
