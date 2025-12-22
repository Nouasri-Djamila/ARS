# api/recommender/friend_recommender_django.py

from typing import List, Tuple


class FriendRecommenderDjango:
    """Système de recommandation d'amis pour Django"""
    
    def __init__(self):
        pass
    
    def jaccard_similarity(self, set1: set, set2: set) -> float:
        """Calcule la similarité de Jaccard entre deux ensembles"""
        if not set1 or not set2:
            return 0.0
        
        intersection = len(set1.intersection(set2))
        union = len(set1.union(set2))
        return intersection / union if union > 0 else 0.0
    
    def get_user_interests(self, user) -> set:
        """Récupère les centres d'intérêt d'un utilisateur"""
        if user.centres_interet:
            return set(user.centres_interet)
        return set()
    
    def get_user_friends(self, user) -> set:
        """Récupère les IDs des amis d'un utilisateur"""
        from api.models import Friendship
        from django.db.models import Q
        
        friends_ids = Friendship.objects.filter(
            Q(demandeur=user, statut='accepted') |
            Q(destinataire=user, statut='accepted')
        ).values_list('demandeur_id', 'destinataire_id')
        
        friend_set = set()
        for demandeur_id, destinataire_id in friends_ids:
            friend_set.add(demandeur_id if demandeur_id != user.id else destinataire_id)
        
        return friend_set
    
    def recommend_jaccard(self, user, limit: int = 10) -> List[Tuple[int, float]]:
        """Recommande des amis basé sur la similarité d'intérêts"""
        from api.models import User
        from django.db.models import Q
        
        user_interests = self.get_user_interests(user)
        user_friends = self.get_user_friends(user)
        
        recommendations = []
        
        # Récupérer tous les autres utilisateurs
        other_users = User.objects.exclude(id=user.id).exclude(id__in=user_friends)
        
        for other_user in other_users:
            other_interests = self.get_user_interests(other_user)
            similarity = self.jaccard_similarity(user_interests, other_interests)
            
            if similarity > 0:
                recommendations.append((other_user.id, similarity))
        
        recommendations.sort(key=lambda x: x[1], reverse=True)
        return recommendations[:limit]
    
    def recommend_common_friends(self, user, limit: int = 10) -> List[Tuple[int, int]]:
        """Recommande des amis basé sur le nombre d'amis en commun"""
        from api.models import User
        
        user_friends = self.get_user_friends(user)
        recommendations = []
        
        other_users = User.objects.exclude(id=user.id).exclude(id__in=user_friends)
        
        for other_user in other_users:
            other_friends = self.get_user_friends(other_user)
            common_friends = len(user_friends.intersection(other_friends))
            
            if common_friends > 0:
                recommendations.append((other_user.id, common_friends))
        
        recommendations.sort(key=lambda x: x[1], reverse=True)
        return recommendations[:limit]
    
    def recommend_hybrid(self, user, limit: int = 10) -> List[Tuple[int, float]]:
        """Recommande des amis avec un algorithme hybride"""
        jaccard_recs = dict(self.recommend_jaccard(user, limit * 2))
        common_recs = dict(self.recommend_common_friends(user, limit * 2))
        
        all_candidates = set(jaccard_recs.keys()).union(common_recs.keys())
        
        hybrid_scores = []
        for candidate in all_candidates:
            jaccard_score = jaccard_recs.get(candidate, 0)
            common_score = common_recs.get(candidate, 0)
            
            # Normaliser common_score (max 10 amis communs)
            normalized_common = min(common_score / 10, 1.0)
            
            # Poids: 60% similarité, 40% amis communs
            hybrid_score = (0.6 * jaccard_score) + (0.4 * normalized_common)
            hybrid_scores.append((candidate, hybrid_score))
        
        hybrid_scores.sort(key=lambda x: x[1], reverse=True)
        return hybrid_scores[:limit]
    
    def recommend(self, user, algorithm: str = 'jaccard', limit: int = 10):
        """
        Interface principale pour obtenir des recommandations
        
        Args:
            user: Instance User Django
            algorithm: 'jaccard', 'common_friends', ou 'hybrid'
            limit: Nombre maximum de recommandations
            
        Returns:
            Liste de tuples (user_id, score)
        """
        if algorithm == 'jaccard':
            return self.recommend_jaccard(user, limit)
        elif algorithm == 'common_friends':
            return self.recommend_common_friends(user, limit)
        elif algorithm == 'hybrid':
            return self.recommend_hybrid(user, limit)
        else:
            raise ValueError(f"Algorithme inconnu: {algorithm}")


# Instance globale
friend_recommender = FriendRecommenderDjango()