# api/recommendation_engine.py
"""
Système de Recommandation adapté pour Django ORM + PostgreSQL
Compatible avec votre structure de base de données
"""

import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from django.db.models import Q, Count
from api.models import Post, User, Comment


class DjangoRecommendationSystem:
    """
    Système de recommandation adapté pour Django ORM
    Compatible avec votre structure de BDD PostgreSQL
    """
    
    def __init__(self):
        pass
    
    # ==================== MÉTHODES UTILITAIRES ====================
    
    def _get_user_data(self, user):
        """
        Prépare les données utilisateur pour les algorithmes
        Converti la structure Django ORM en format compatible
        """
        # Récupérer les posts aimés
        liked_posts_ids = list(Post.objects.filter(
            likes__contains=[user.id]
        ).values_list('id', flat=True))
        
        # Récupérer les posts commentés
        commented_posts_ids = list(Comment.objects.filter(
            auteur=user
        ).values_list('post_id', flat=True).distinct())
        
        return {
            'id': user.id,
            'name': user.get_full_name(),
            'likedPosts': liked_posts_ids,
            'commentedPosts': commented_posts_ids,
            'interests': user.centres_interet if user.centres_interet else []
        }
    
    def _get_post_data(self, post):
        """
        Prépare les données de post pour les algorithmes
        """
        return {
            'id': post.id,
            'content': post.contenu_texte,
            'category': post.categorie,
            'tags': post.tags if post.tags else [],
            'likes': post.nombre_likes,
            'comments': post.commentaires.count()
        }
    
    def _build_user_profile(self, user_data, all_posts_data):
        """
        Construire le profil utilisateur (Content-Based)
        """
        profile = {}
        
        # Filtrer les posts aimés
        liked_posts = [p for p in all_posts_data if p['id'] in user_data['likedPosts']]
        
        for post in liked_posts:
            # Ajouter les tags
            for tag in post['tags']:
                profile[tag] = profile.get(tag, 0) + 1
            
            # Ajouter la catégorie (poids plus élevé)
            profile[post['category']] = profile.get(post['category'], 0) + 2
        
        return profile
    
    def _calculate_content_similarity(self, post_data, user_profile):
        """
        Calculer la similarité pour Content-Based
        """
        score = 0
        
        # Similarité basée sur les tags
        for tag in post_data['tags']:
            score += user_profile.get(tag, 0)
        
        # Similarité basée sur la catégorie
        score += user_profile.get(post_data['category'], 0) * 1.5
        
        # Boost de popularité
        score += (post_data['likes'] / 300) * 0.5
        
        return score
    
    def _jaccard_similarity(self, set1, set2):
        """Calculer la similarité de Jaccard"""
        intersection = len(set(set1) & set(set2))
        union = len(set(set1) | set(set2))
        return intersection / union if union > 0 else 0
    
    # ==================== ALGORITHMES DE RECOMMANDATION ====================
    
    def content_based_recommendation(self, user, top_n=5, exclude_seen=True):
        """
        ALGORITHME 1: Content-Based Recommendation
        Recommande basé sur le profil de l'utilisateur
        
        Args:
            user: Instance de User (Django model)
            top_n: Nombre de recommandations
            exclude_seen: Exclure les posts déjà vus
        """
        # Préparer les données
        user_data = self._get_user_data(user)
        
        # Récupérer tous les posts (ou filtrés)
        if exclude_seen:
            all_posts = Post.objects.exclude(
                Q(id__in=user_data['likedPosts']) | Q(auteur=user)
            )
        else:
            all_posts = Post.objects.exclude(auteur=user)
        
        all_posts_data = [self._get_post_data(p) for p in all_posts]
        
        # Construire le profil utilisateur
        user_profile = self._build_user_profile(user_data, all_posts_data)
        
        if not user_profile:
            # Si pas de profil, retourner les posts populaires
            return self._get_popular_posts(top_n, exclude_user=user)
        
        # Calculer les scores
        recommendations = []
        for post_data in all_posts_data:
            score = self._calculate_content_similarity(post_data, user_profile)
            recommendations.append({
                'post_id': post_data['id'],
                'score': score,
                'category': post_data['category']
            })
        
        # Trier par score
        recommendations.sort(key=lambda x: x['score'], reverse=True)
        
        # Retourner les IDs des posts recommandés
        recommended_ids = [r['post_id'] for r in recommendations[:top_n]]
        return Post.objects.filter(id__in=recommended_ids)
    
    def user_based_collaborative(self, user, top_n=5, exclude_seen=True):
        """
        ALGORITHME 2: User-Based Collaborative Filtering
        Recommande basé sur les utilisateurs similaires
        """
        # Préparer les données de tous les utilisateurs
        all_users = User.objects.exclude(id=user.id)
        current_user_data = self._get_user_data(user)
        
        # Récupérer tous les posts pour créer les vecteurs
        all_posts = Post.objects.all()
        post_ids = list(all_posts.values_list('id', flat=True))
        
        # Créer le vecteur de l'utilisateur courant
        current_vector = [1 if pid in current_user_data['likedPosts'] else 0 for pid in post_ids]
        
        # Calculer la similarité avec les autres utilisateurs
        similarities = []
        for other_user in all_users:
            other_user_data = self._get_user_data(other_user)
            other_vector = [1 if pid in other_user_data['likedPosts'] else 0 for pid in post_ids]
            
            # Similarité cosinus
            if sum(current_vector) > 0 and sum(other_vector) > 0:
                sim = cosine_similarity([current_vector], [other_vector])[0][0]
                similarities.append({
                    'user': other_user,
                    'user_data': other_user_data,
                    'similarity': sim
                })
        
        # Trier par similarité
        similarities.sort(key=lambda x: x['similarity'], reverse=True)
        
        # Prendre les K voisins les plus similaires
        top_similar_users = similarities[:3]
        
        if not top_similar_users:
            return self._get_popular_posts(top_n, exclude_user=user)
        
        # Agréger les recommandations
        recommended_posts = {}
        for similar_data in top_similar_users:
            similarity = similar_data['similarity']
            for post_id in similar_data['user_data']['likedPosts']:
                if post_id not in current_user_data['likedPosts']:
                    recommended_posts[post_id] = recommended_posts.get(post_id, 0) + similarity
        
        # Trier et retourner
        sorted_recommendations = sorted(
            recommended_posts.items(), 
            key=lambda x: x[1], 
            reverse=True
        )[:top_n]
        
        recommended_ids = [pid for pid, score in sorted_recommendations]
        return Post.objects.filter(id__in=recommended_ids)
    
    def item_based_collaborative(self, user, top_n=5, exclude_seen=True):
        """
        ALGORITHME 3: Item-Based Collaborative Filtering
        Recommande des posts similaires à ceux aimés
        """
        user_data = self._get_user_data(user)
        
        # Posts aimés par l'utilisateur
        liked_posts = Post.objects.filter(id__in=user_data['likedPosts'])
        liked_posts_data = [self._get_post_data(p) for p in liked_posts]
        
        if not liked_posts_data:
            return self._get_popular_posts(top_n, exclude_user=user)
        
        # Posts non vus
        if exclude_seen:
            unseen_posts = Post.objects.exclude(
                Q(id__in=user_data['likedPosts']) | Q(auteur=user)
            )
        else:
            unseen_posts = Post.objects.exclude(auteur=user)
        
        unseen_posts_data = [self._get_post_data(p) for p in unseen_posts]
        
        # Calculer similarité
        recommendations = []
        for unseen_post_data in unseen_posts_data:
            total_similarity = 0
            count = 0
            
            for liked_post_data in liked_posts_data:
                # Similarité des tags (Jaccard)
                tag_sim = self._jaccard_similarity(
                    liked_post_data['tags'], 
                    unseen_post_data['tags']
                )
                
                # Similarité de catégorie
                cat_sim = 1 if liked_post_data['category'] == unseen_post_data['category'] else 0
                
                # Combinaison
                similarity = tag_sim * 0.7 + cat_sim * 0.3
                total_similarity += similarity
                count += 1
            
            avg_similarity = total_similarity / count if count > 0 else 0
            recommendations.append({
                'post_id': unseen_post_data['id'],
                'score': avg_similarity
            })
        
        # Trier
        recommendations.sort(key=lambda x: x['score'], reverse=True)
        recommended_ids = [r['post_id'] for r in recommendations[:top_n]]
        
        return Post.objects.filter(id__in=recommended_ids)
    
    def hybrid_recommendation(self, user, top_n=5, weights=None):
        """
        ALGORITHME 4: Hybrid System
        Combine les 3 approches
        """
        if weights is None:
            weights = {'content': 0.4, 'user': 0.35, 'item': 0.25}
        
        # Obtenir les recommandations des 3 algorithmes
        content_recs = self.content_based_recommendation(user, top_n * 2)
        user_recs = self.user_based_collaborative(user, top_n * 2)
        item_recs = self.item_based_collaborative(user, top_n * 2)
        
        # Combiner les scores
        all_scores = {}
        
        # Content-based
        for i, post in enumerate(content_recs):
            score = (len(content_recs) - i) * weights['content']
            all_scores[post.id] = all_scores.get(post.id, 0) + score
        
        # User-based
        for i, post in enumerate(user_recs):
            score = (len(user_recs) - i) * weights['user']
            all_scores[post.id] = all_scores.get(post.id, 0) + score
        
        # Item-based
        for i, post in enumerate(item_recs):
            score = (len(item_recs) - i) * weights['item']
            all_scores[post.id] = all_scores.get(post.id, 0) + score
        
        # Trier et retourner
        sorted_posts = sorted(all_scores.items(), key=lambda x: x[1], reverse=True)
        recommended_ids = [pid for pid, score in sorted_posts[:top_n]]
        
        return Post.objects.filter(id__in=recommended_ids)
    
    def _get_popular_posts(self, top_n=5, exclude_user=None):
        """
        Méthode de fallback: retourner les posts populaires
        """
        query = Post.objects.all()
        if exclude_user:
            query = query.exclude(auteur=exclude_user)
        
        return query.order_by('-nombre_likes', '-date_creation')[:top_n]
    
    # ==================== RECOMMANDATIONS PAR AMIS ====================
    
    def friend_based_recommendation(self, user, top_n=5):
        """
        Recommandation basée sur les amis (déjà implémentée)
        Retourne les posts des amis non encore vus
        """
        # Obtenir les amis
        amis = user.get_amis()
        
        if not amis.exists():
            return self._get_popular_posts(top_n, exclude_user=user)
        
        # Posts aimés par l'utilisateur
        user_data = self._get_user_data(user)
        
        # Posts des amis non vus
        friend_posts = Post.objects.filter(
            auteur__in=amis
        ).exclude(
            Q(id__in=user_data['likedPosts']) | Q(auteur=user)
        ).order_by('-date_creation', '-nombre_likes')[:top_n]
        
        return friend_posts