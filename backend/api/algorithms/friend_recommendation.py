# api/recommendations/friend_recommendation.py
"""
Système de recommandation d'amis avec plusieurs algorithmes
Utilise l'ORM Django pour extraire les données de PostgreSQL
"""

from django.db.models import Q, Count
from api.models import User, Friendship, Post
from collections import Counter
import math


class FriendRecommendation:
    """
    Classe pour recommander des amis à un utilisateur
    """
    
    def __init__(self, user):
        """
        Initialise le système de recommandation pour un utilisateur
        
        Args:
            user: Instance du modèle User ou ID de l'utilisateur
        """
        if isinstance(user, int):
            self.user = User.objects.get(id=user)
        else:
            self.user = user
        
        # Récupérer les amis existants
        self.amis_ids = self._get_amis_ids()
        
        # Récupérer les demandes en attente
        self.demandes_en_attente_ids = self._get_demandes_en_attente_ids()
    
    def _get_amis_ids(self):
        """Retourne les IDs des amis acceptés"""
        friendships = Friendship.objects.filter(
            Q(demandeur=self.user, statut='accepted') |
            Q(destinataire=self.user, statut='accepted')
        )
        
        amis_ids = set()
        for friendship in friendships:
            if friendship.demandeur == self.user:
                amis_ids.add(friendship.destinataire.id)
            else:
                amis_ids.add(friendship.demandeur.id)
        
        return amis_ids
    
    def _get_demandes_en_attente_ids(self):
        """Retourne les IDs des utilisateurs avec demande en attente"""
        demandes = Friendship.objects.filter(
            Q(demandeur=self.user, statut='pending') |
            Q(destinataire=self.user, statut='pending')
        )
        
        ids = set()
        for demande in demandes:
            if demande.demandeur == self.user:
                ids.add(demande.destinataire.id)
            else:
                ids.add(demande.demandeur.id)
        
        return ids
    
    def _get_candidats(self):
        """
        Retourne les utilisateurs qui peuvent être recommandés
        (ni amis, ni demandes en attente, ni l'utilisateur lui-même)
        """
        exclus_ids = self.amis_ids | self.demandes_en_attente_ids | {self.user.id}
        return User.objects.exclude(id__in=exclus_ids)
    
    # ==================== ALGORITHME 1: AMIS COMMUNS ====================
    def recommander_par_amis_communs(self, top_n=10):
        """
        Recommande des utilisateurs basés sur le nombre d'amis communs
        
        Principe: Les personnes ayant beaucoup d'amis en commun sont recommandées
        
        Returns:
            Liste de tuples (user, score, détails)
        """
        candidats = self._get_candidats()
        recommandations = []
        
        for candidat in candidats:
            # Récupérer les amis du candidat
            candidat_amis_ids = set()
            friendships = Friendship.objects.filter(
                Q(demandeur=candidat, statut='accepted') |
                Q(destinataire=candidat, statut='accepted')
            )
            
            for friendship in friendships:
                if friendship.demandeur == candidat:
                    candidat_amis_ids.add(friendship.destinataire.id)
                else:
                    candidat_amis_ids.add(friendship.demandeur.id)
            
            # Calculer les amis communs
            amis_communs = self.amis_ids & candidat_amis_ids
            nb_amis_communs = len(amis_communs)
            
            if nb_amis_communs > 0:
                recommandations.append({
                    'user': candidat,
                    'score': nb_amis_communs,
                    'raison': f"{nb_amis_communs} ami(s) en commun",
                    'amis_communs': list(amis_communs)[:3]  # Max 3 pour exemple
                })
        
        # Trier par score décroissant
        recommandations.sort(key=lambda x: x['score'], reverse=True)
        return recommandations[:top_n]
    
    # ==================== ALGORITHME 2: SIMILARITÉ DES CENTRES D'INTÉRÊT ====================
    def recommander_par_centres_interet(self, top_n=10):
        """
        Recommande des utilisateurs basés sur la similarité des centres d'intérêt
        
        Principe: Similarité de Jaccard entre les centres d'intérêt
        Jaccard = |A ∩ B| / |A ∪ B|
        
        Returns:
            Liste de tuples (user, score, détails)
        """
        candidats = self._get_candidats()
        recommandations = []
        
        user_interets = set(self.user.centres_interet or [])
        
        if not user_interets:
            return []  # L'utilisateur n'a pas de centres d'intérêt
        
        for candidat in candidats:
            candidat_interets = set(candidat.centres_interet or [])
            
            if not candidat_interets:
                continue
            
            # Calculer la similarité de Jaccard
            intersection = user_interets & candidat_interets
            union = user_interets | candidat_interets
            
            if len(union) > 0:
                similarite = len(intersection) / len(union)
                
                if similarite > 0:
                    recommandations.append({
                        'user': candidat,
                        'score': round(similarite, 3),
                        'raison': f"Similarité: {round(similarite * 100, 1)}%",
                        'interets_communs': list(intersection)
                    })
        
        # Trier par score décroissant
        recommandations.sort(key=lambda x: x['score'], reverse=True)
        return recommandations[:top_n]
    
    # ==================== ALGORITHME 3: ACTIVITÉ SOCIALE ====================
    def recommander_par_activite(self, top_n=10):
        """
        Recommande des utilisateurs actifs (beaucoup de posts, likes, commentaires)
        
        Principe: Les utilisateurs actifs sont plus intéressants
        
        Returns:
            Liste de tuples (user, score, détails)
        """
        candidats = self._get_candidats()
        recommandations = []
        
        for candidat in candidats:
            # Compter les posts
            nb_posts = Post.objects.filter(auteur=candidat).count()
            
            # Compter les likes donnés
            posts_avec_likes = Post.objects.exclude(likes=[])
            nb_likes = sum(1 for post in posts_avec_likes if candidat.id in post.likes)
            
            # Score d'activité
            score_activite = nb_posts * 2 + nb_likes  # Posts valent plus
            
            if score_activite > 0:
                recommandations.append({
                    'user': candidat,
                    'score': score_activite,
                    'raison': f"{nb_posts} posts, {nb_likes} likes",
                    'nb_posts': nb_posts,
                    'nb_likes': nb_likes
                })
        
        # Trier par score décroissant
        recommandations.sort(key=lambda x: x['score'], reverse=True)
        return recommandations[:top_n]
    
    # ==================== ALGORITHME 4: SCORE HYBRIDE ====================
    def recommander_hybride(self, top_n=10, poids=None):
        """
        Combine plusieurs algorithmes avec des poids
        
        Args:
            top_n: Nombre de recommandations
            poids: Dict des poids (par défaut: équilibré)
                   {'amis_communs': 0.4, 'interets': 0.4, 'activite': 0.2}
        
        Returns:
            Liste de recommandations avec scores combinés
        """
        if poids is None:
            poids = {
                'amis_communs': 0.4,
                'interets': 0.4,
                'activite': 0.2
            }
        
        # Récupérer toutes les recommandations
        rec_amis = self.recommander_par_amis_communs(top_n=50)
        rec_interets = self.recommander_par_centres_interet(top_n=50)
        rec_activite = self.recommander_par_activite(top_n=50)
        
        # Normaliser les scores (entre 0 et 1)
        def normaliser(recommandations):
            if not recommandations:
                return {}
            max_score = max(r['score'] for r in recommandations)
            if max_score == 0:
                return {}
            return {r['user'].id: r['score'] / max_score for r in recommandations}
        
        scores_amis = normaliser(rec_amis)
        scores_interets = normaliser(rec_interets)
        scores_activite = normaliser(rec_activite)
        
        # Calculer le score hybride
        candidats = self._get_candidats()
        recommandations = []
        
        for candidat in candidats:
            score_final = (
                scores_amis.get(candidat.id, 0) * poids['amis_communs'] +
                scores_interets.get(candidat.id, 0) * poids['interets'] +
                scores_activite.get(candidat.id, 0) * poids['activite']
            )
            
            if score_final > 0:
                raisons = []
                if candidat.id in scores_amis:
                    raisons.append("amis communs")
                if candidat.id in scores_interets:
                    raisons.append("centres d'intérêt")
                if candidat.id in scores_activite:
                    raisons.append("utilisateur actif")
                
                recommandations.append({
                    'user': candidat,
                    'score': round(score_final, 3),
                    'raison': ", ".join(raisons),
                    'details': {
                        'score_amis': round(scores_amis.get(candidat.id, 0), 2),
                        'score_interets': round(scores_interets.get(candidat.id, 0), 2),
                        'score_activite': round(scores_activite.get(candidat.id, 0), 2)
                    }
                })
        
        # Trier par score décroissant
        recommandations.sort(key=lambda x: x['score'], reverse=True)
        return recommandations[:top_n]
    
    # ==================== MÉTHODE PRINCIPALE ====================
    def recommander(self, algorithme='hybride', top_n=10, **kwargs):
        """
        Méthode principale pour obtenir des recommandations
        
        Args:
            algorithme: 'amis_communs', 'interets', 'activite', ou 'hybride'
            top_n: Nombre de recommandations à retourner
            **kwargs: Arguments supplémentaires pour l'algorithme
        
        Returns:
            Liste de recommandations
        """
        algorithmes = {
            'amis_communs': self.recommander_par_amis_communs,
            'interets': self.recommander_par_centres_interet,
            'activite': self.recommander_par_activite,
            'hybride': self.recommander_hybride
        }
        
        if algorithme not in algorithmes:
            raise ValueError(f"Algorithme inconnu: {algorithme}")
        
        return algorithmes[algorithme](top_n=top_n, **kwargs)


# ==================== FONCTIONS UTILITAIRES ====================

def comparer_algorithmes(user_id, top_n=5):
    """
    Compare les résultats de tous les algorithmes pour un utilisateur
    
    Args:
        user_id: ID de l'utilisateur
        top_n: Nombre de recommandations par algorithme
    
    Returns:
        Dict avec les résultats de chaque algorithme
    """
    recommender = FriendRecommendation(user_id)
    
    resultats = {
        'user': recommender.user.get_full_name(),
        'nb_amis_actuels': len(recommender.amis_ids),
        'algorithmes': {}
    }
    
    # Tester chaque algorithme
    for algo_name in ['amis_communs', 'interets', 'activite', 'hybride']:
        try:
            recs = recommender.recommander(algorithme=algo_name, top_n=top_n)
            resultats['algorithmes'][algo_name] = [
                {
                    'nom': rec['user'].get_full_name(),
                    'email': rec['user'].email,
                    'score': rec['score'],
                    'raison': rec['raison']
                }
                for rec in recs
            ]
        except Exception as e:
            resultats['algorithmes'][algo_name] = f"Erreur: {str(e)}"
    
    return resultats


def afficher_recommandations(user_id, algorithme='hybride', top_n=10):
    """
    Affiche les recommandations de manière formatée
    
    Args:
        user_id: ID de l'utilisateur
        algorithme: Type d'algorithme à utiliser
        top_n: Nombre de recommandations
    """
    recommender = FriendRecommendation(user_id)
    recs = recommender.recommander(algorithme=algorithme, top_n=top_n)
    
    print(f"\n{'='*70}")
    print(f"RECOMMANDATIONS D'AMIS POUR: {recommender.user.get_full_name()}")
    print(f"Algorithme: {algorithme.upper()}")
    print(f"Nombre d'amis actuels: {len(recommender.amis_ids)}")
    print(f"{'='*70}\n")
    
    if not recs:
        print("❌ Aucune recommandation disponible")
        return
    
    for i, rec in enumerate(recs, 1):
        print(f"{i}. {rec['user'].get_full_name()}")
        print(f"   📧 {rec['user'].email}")
        print(f"   ⭐ Score: {rec['score']}")
        print(f"   💡 Raison: {rec['raison']}")
        
        # Afficher les détails supplémentaires selon l'algorithme
        if 'amis_communs' in rec and rec['amis_communs']:
            amis_noms = [User.objects.get(id=aid).get_full_name() 
                         for aid in rec['amis_communs'][:2]]
            print(f"   👥 Exemples d'amis communs: {', '.join(amis_noms)}")
        
        if 'interets_communs' in rec:
            print(f"   🎯 Intérêts communs: {', '.join(rec['interets_communs'][:3])}")
        
        print()
    
    print(f"{'='*70}\n")