# api/views.py

from rest_framework import status, generics
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import authenticate
from django.db.models import Q
from rest_framework.exceptions import ValidationError
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from django.shortcuts import get_object_or_404
from api.algorithms.friend_recommendation import friend_recommender
from api.models import User, Post, Comment, Friendship,Conversation, Message
from api.serializers import (
    UserSerializer, RegisterSerializer, 
    PostSerializer, CommentSerializer, FriendshipSerializer,MyTOPS,ConversationSerializer, MessageSerializer
)

from api.algorithms.content_recommendation import DjangoRecommendationSystem

# Initialiser le moteur de recommandation
recommender = DjangoRecommendationSystem()
# ==================== AUTHENTICATION VIEWS ====================


class MyTokenObtainPairView(TokenObtainPairView):
    """
    Vue personnalisée pour obtenir les tokens JWT avec infos utilisateur
    Endpoint: POST /api/token/
    """
    serializer_class = MyTOPS
    permission_classes = [AllowAny]


class RegisterView(generics.CreateAPIView):
    """
    Vue pour l'inscription d'un nouvel utilisateur
    Endpoint: POST /api/register/
    Body: {email, nom, prenom, password, password2}
    """
    queryset = User.objects.all()
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Générer les tokens JWT
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'user': UserSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'message': 'Inscription réussie'
        }, status=status.HTTP_201_CREATED)


class LogoutView(APIView):
    """
    Vue pour la déconnexion (blacklist du refresh token)
    Endpoint: POST /api/logout/
    Body: {refresh}
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            if not refresh_token:
                return Response(
                    {'error': 'Refresh token requis'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            token = RefreshToken(refresh_token)
            token.blacklist()
            
            return Response(
                {'message': 'Déconnexion réussie'}, 
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response(
                {'error': f'Erreur lors de la déconnexion: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )


# ==================== USER VIEWS ====================
class UserProfileView(generics.RetrieveUpdateAPIView):
    """
    Vue pour récupérer et modifier le profil de l'utilisateur connecté
    """
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    
    def get_object(self):
        return self.request.user


class UserDetailView(generics.RetrieveAPIView):
    """
    Vue pour récupérer les détails d'un utilisateur spécifique
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]


class UserListView(generics.ListAPIView):
    """
    Vue pour lister tous les utilisateurs
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]


# ==================== POST VIEWS ====================
class PostListCreateView(generics.ListCreateAPIView):
    """
    Vue pour lister et créer des posts
    """
    queryset = Post.objects.all().order_by('-date_creation')
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated]
    
    def perform_create(self, serializer):
        serializer.save(auteur=self.request.user)


class PostDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    Vue pour récupérer, modifier ou supprimer un post
    """
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated]
    
    def perform_update(self, serializer):
        # S'assurer que seul l'auteur peut modifier
        if serializer.instance.auteur != self.request.user:
            raise PermissionError("Vous ne pouvez pas modifier ce post")
        serializer.save()
    
    def perform_destroy(self, instance):
        # S'assurer que seul l'auteur peut supprimer
        if instance.auteur != self.request.user:
            raise PermissionError("Vous ne pouvez pas supprimer ce post")
        instance.delete()


class PostLikeView(APIView):
    """
    Vue pour liker/unliker un post
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        try:
            post = Post.objects.get(pk=pk)
        except Post.DoesNotExist:
            return Response({'error': 'Post non trouvé'}, status=status.HTTP_404_NOT_FOUND)
        
        user_id = request.user.id
        
        # Toggle like dans le JSONField
        if user_id in post.likes:
            post.likes.remove(user_id)
            message = 'Like retiré'
            liked = False
        else:
            post.likes.append(user_id)
            message = 'Post liké'
            liked = True
        
        # Mettre à jour le compteur
        post.nombre_likes = len(post.likes)
        post.save()
        
        return Response({
            'message': message,
            'liked': liked,
            'likes_count': post.nombre_likes
        })


class PostCommentView(generics.ListCreateAPIView):
    """
    Vue pour lister et créer des commentaires sur un post
    """
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        post_id = self.kwargs['pk']
        return Comment.objects.filter(post_id=post_id).order_by('date_creation')
    
    def perform_create(self, serializer):
        post_id = self.kwargs['pk']
        try:
            post = Post.objects.get(pk=post_id)
        except Post.DoesNotExist:
            raise ValueError("Post non trouvé")
        
        serializer.save(auteur=self.request.user, post=post)

class PostShareView(APIView):
    """
    Vue pour partager un post (créer un nouveau post qui référence l'original)
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        try:
            original_post = Post.objects.get(pk=pk)
        except Post.DoesNotExist:
            return Response({'error': 'Post non trouvé'}, status=status.HTTP_404_NOT_FOUND)
        
        comment = request.data.get('comment', '')
        
        # Créer un nouveau post qui partage l'original
        shared_post = Post.objects.create(
            auteur=request.user,
            contenu_texte=comment or f"Partagé depuis {original_post.auteur.get_full_name()}",
            tags=original_post.tags.copy(),  # Copier les tags
        )
        
        # Note: Vous devrez ajouter un champ 'post_partage' au modèle Post si vous voulez
        # garder une référence vers le post original
        # post_partage = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True)
        
        serializer = PostSerializer(shared_post)
        return Response({
            'message': 'Post partagé avec succès',
            'post': serializer.data
        }, status=status.HTTP_201_CREATED)


class UserPostsView(generics.ListAPIView):
    """
    Vue pour récupérer tous les posts d'un utilisateur spécifique
    """
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user_id = self.kwargs.get('user_id')
        return Post.objects.filter(auteur_id=user_id).order_by('-date_creation')
# ==================== FRIEND VIEWS ====================
class SendFriendRequestView(APIView):
    """
    Vue pour envoyer une demande d'ami
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        to_user_id = request.data.get('to_user')
        
        if not to_user_id:
            return Response({'error': 'ID utilisateur requis'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            to_user = User.objects.get(id=to_user_id)
        except User.DoesNotExist:
            return Response({'error': 'Utilisateur non trouvé'}, status=status.HTTP_404_NOT_FOUND)
        
        if to_user == request.user:
            return Response({'error': 'Vous ne pouvez pas vous ajouter vous-même'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Vérifier si une demande existe déjà
        existing = Friendship.objects.filter(
            demandeur=request.user,
            destinataire=to_user
        ).first()
        
        if existing:
            return Response({'error': 'Demande déjà envoyée'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Créer la demande
        friendship = Friendship.objects.create(
            demandeur=request.user,
            destinataire=to_user,
            statut='pending'
        )
        
        return Response({
            'message': 'Demande d\'ami envoyée',
            'friendship': FriendshipSerializer(friendship).data
        }, status=status.HTTP_201_CREATED)


class AcceptFriendRequestView(APIView):
    """
    Vue pour accepter une demande d'ami
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        try:
            friendship = Friendship.objects.get(pk=pk, destinataire=request.user, statut='pending')
        except Friendship.DoesNotExist:
            return Response({'error': 'Demande non trouvée'}, status=status.HTTP_404_NOT_FOUND)
        
        friendship.statut = 'accepted'
        friendship.save()
        
        return Response({
            'message': 'Demande acceptée',
            'friendship': FriendshipSerializer(friendship).data
        })


class RejectFriendRequestView(APIView):
    """
    Vue pour rejeter une demande d'ami
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        try:
            friendship = Friendship.objects.get(pk=pk, destinataire=request.user, statut='pending')
        except Friendship.DoesNotExist:
            return Response({'error': 'Demande non trouvée'}, status=status.HTTP_404_NOT_FOUND)
        
        friendship.statut = 'rejected'
        friendship.save()
        
        return Response({
            'message': 'Demande rejetée',
            'friendship': FriendshipSerializer(friendship).data
        })

class PendingFriendRequestsView(generics.ListAPIView):
    """
    Vue pour lister les demandes d'amis en attente reçues par l'utilisateur
    """
    serializer_class = FriendshipSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return Friendship.objects.filter(
            destinataire=self.request.user,
            statut='pending'
        ).select_related('demandeur').order_by('-date_creation')


class FriendsListView(APIView):
    """
    Vue pour lister tous les amis acceptés de l'utilisateur connecté
    Version alternative avec requête directe
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        from django.db.models import Q
        user = request.user
        
        # Récupérer toutes les amitiés acceptées où l'utilisateur est impliqué
        friendships = Friendship.objects.filter(
            Q(demandeur=user) | Q(destinataire=user),
            statut='accepted'
        ).select_related('demandeur', 'destinataire')
        
        # Extraire les amis (l'autre personne dans chaque relation)
        amis = []
        for friendship in friendships:
            if friendship.demandeur == user:
                amis.append(friendship.destinataire)
            else:
                amis.append(friendship.demandeur)
        
        # Sérializer les données
        serializer = UserSerializer(amis, many=True)
        
        # Retourner directement le tableau
        return Response(serializer.data, status=status.HTTP_200_OK)

class ConversationListView(generics.ListAPIView):
    """
    Lister toutes les conversations de l'utilisateur
    """
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        return Conversation.objects.filter(
            Q(participant1=user) | Q(participant2=user)
        ).select_related('participant1', 'participant2').order_by('-date_derniere_activite')


class RemoveFriendView(APIView):
    """
    Vue pour supprimer un ami
    """
    permission_classes = [IsAuthenticated]
    
    def delete(self, request, user_id):
        try:
            # Trouver la relation d'amitié dans les deux sens
            friendship = Friendship.objects.filter(
                (Q(demandeur=request.user, destinataire_id=user_id) |
                 Q(destinataire=request.user, demandeur_id=user_id)),
                statut='accepted'
            ).first()
            
            if not friendship:
                return Response({'error': 'Amitié non trouvée'}, status=status.HTTP_404_NOT_FOUND)
            
            friendship.delete()
            
            return Response({'message': 'Ami supprimé avec succès'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)



    


    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_friend_recommendations(request):
    """
    Retourne les recommandations d'amis pour l'utilisateur connecté
    
    Query params:
    - algorithm: 'jaccard', 'common_friends', ou 'hybrid' (défaut: 'hybrid')
    - limit: nombre de recommandations (défaut: 10)
    """
    user = request.user
    algorithm = request.GET.get('algorithm', 'hybrid')
    limit = int(request.GET.get('limit', 10))
    
    try:
        # Obtenir les recommandations
        recommendations = friend_recommender.recommend(
            user=user,
            algorithm=algorithm,
            limit=limit
        )
        
        # Préparer les données pour le frontend
        recommendations_data = []
        
        for user_id, score in recommendations:
            try:
                recommended_user = User.objects.get(id=user_id)
                
                # Calculer le nombre d'amis en commun
                user_friends = friend_recommender.get_user_friends(user)
                recommended_friends = friend_recommender.get_user_friends(recommended_user)
                mutual_friends_count = len(user_friends.intersection(recommended_friends))
                
                # Construire l'objet de recommandation
                recommendations_data.append({
                    'id': recommended_user.id,
                    'username': recommended_user.email,
                    'first_name': recommended_user.prenom or '',
                    'last_name': recommended_user.nom or '',
                    'avatar': recommended_user.photo_profil.url if recommended_user.photo_profil else None,
                    'mutual_friends': mutual_friends_count,
                    'score': round(score, 2),
                    'interests': list(friend_recommender.get_user_interests(recommended_user))[:3],  # Top 3 intérêts
                    'added': False  # Sera géré côté frontend
                })
            except User.DoesNotExist:
                continue
        
        return Response({
            'success': True,
            'algorithm': algorithm,
            'count': len(recommendations_data),
            'recommendations': recommendations_data
        }, status=status.HTTP_200_OK)
        
    except ValueError as e:
        return Response({
            'success': False,
            'error': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        import traceback
        print(traceback.format_exc())  # ✅ Pour voir l'erreur complète dans la console Django
        return Response({
            'success': False,
            'error': 'Une erreur est survenue lors de la génération des recommandations'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_friend_request(request, user_id):
    """
    Envoie une demande d'ami à un utilisateur recommandé
    """
    from api.models import Friendship
    from django.db.models import Q
    
    user = request.user
    
    try:
        target_user = get_object_or_404(User, id=user_id)
        
        # Vérifier que ce n'est pas soi-même
        if target_user == user:
            return Response({
                'success': False,
                'error': 'Vous ne pouvez pas vous ajouter vous-même'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Vérifier si une demande existe déjà
        existing_friendship = Friendship.objects.filter(
            Q(demandeur=user, destinataire=target_user) |
            Q(demandeur=target_user, destinataire=user)
        ).first()
        
        if existing_friendship:
            if existing_friendship.statut == 'accepted':
                return Response({
                    'success': False,
                    'error': 'Vous êtes déjà amis'
                }, status=status.HTTP_400_BAD_REQUEST)
            elif existing_friendship.statut == 'pending':
                return Response({
                    'success': False,
                    'error': 'Une demande est déjà en attente'
                }, status=status.HTTP_400_BAD_REQUEST)
        
        # Créer la nouvelle demande
        friendship = Friendship.objects.create(
            demandeur=user,
            destinataire=target_user,
            statut='pending'
        )
        
        return Response({
            'success': True,
            'message': 'Demande d\'ami envoyée avec succès',
            'friendship_id': friendship.id
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({
            'success': False,
            'error': 'Une erreur est survenue'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_recommendation_stats(request):

    """
    Retourne des statistiques sur les recommandations
    """
    user = request.user
    
    try:
        jaccard_count = len(friend_recommender.recommend_jaccard(user, limit=100))
        common_count = len(friend_recommender.recommend_common_friends(user, limit=100))
        
        user_interests = friend_recommender.get_user_interests(user)
        user_friends = friend_recommender.get_user_friends(user)
        
        return Response({
            'success': True,
            'stats': {
                'total_interests': len(user_interests),
                'total_friends': len(user_friends),
                'potential_friends_by_interests': jaccard_count,
                'potential_friends_by_common': common_count
            }
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'success': False,
            'error': 'Une erreur est survenue'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    


@api_view(['GET'])
@permission_classes([AllowAny])
def get_categories(request):
    """
    GET /api/categories/
    
    Retourne la liste des catégories disponibles pour le formulaire
    """
    categories = [
        {'value': choice[0], 'label': choice[1]}
        for choice in Post.CATEGORY_CHOICES
    ]
    
    return Response({
        'success': True,
        'categories': categories
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_popular_tags(request):
    """
    GET /api/tags/popular/?categorie=astronomie&limit=10
    
    Retourne les tags populaires (pour suggestions)
    """
    categorie = request.query_params.get('categorie')
    limit = int(request.query_params.get('limit', 10))
    
    posts = Post.objects.all()
    if categorie:
        posts = posts.filter(categorie=categorie)
    
    # Compter les tags
    tag_counts = {}
    for post in posts:
        if post.tags:
            for tag in post.tags:
                # Nettoyer le tag (enlever # si présent)
                clean_tag = tag.lstrip('#').lower()
                tag_counts[clean_tag] = tag_counts.get(clean_tag, 0) + 1
    
    # Trier par popularité
    popular = sorted(
        [{'tag': f'#{tag}', 'count': count} for tag, count in tag_counts.items()],
        key=lambda x: x['count'],
        reverse=True
    )[:limit]
    
    return Response({
        'success': True,
        'tags': popular
    }, status=status.HTTP_200_OK)


class FeedWithRecommendationsView(APIView):
    """
    GET /api/feed/
    
    Feed principal avec recommandations intégrées
    
    Query params:
    - limit: nombre de posts (default: 20)
    - offset: pagination (default: 0)
    - algo: algorithme (content|collaborative|item|hybrid|friends, default: hybrid)
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        limit = int(request.query_params.get('limit', 20))
        offset = int(request.query_params.get('offset', 0))
        algo = request.query_params.get('algo', 'hybrid')
        
        # 1. Calculer combien de posts recommandés (30% du feed)
        nb_recommended = max(1, int(limit * 0.3))
        nb_normal = limit - nb_recommended
        
        # 2. Obtenir les posts recommandés
        try:
            if algo == 'content':
                recommended = recommender.content_based_recommendation(user, nb_recommended)
            elif algo == 'collaborative':
                recommended = recommender.user_based_collaborative(user, nb_recommended)
            elif algo == 'item':
                recommended = recommender.item_based_collaborative(user, nb_recommended)
            elif algo == 'friends':
                recommended = recommender.friend_based_recommendation(user, nb_recommended)
            else:  # hybrid
                recommended = recommender.hybrid_recommendation(user, nb_recommended)
            
            recommended_ids = list(recommended.values_list('id', flat=True))
        except Exception as e:
            print(f"Erreur recommandations: {e}")
            import traceback
            traceback.print_exc()
            recommended = Post.objects.none()
            recommended_ids = []
        
        # 3. Obtenir les posts normaux (chronologiques, excluant les recommandés)
        normal_posts = Post.objects.exclude(
            Q(id__in=recommended_ids) | Q(auteur=user)
        ).order_by('-date_creation')[offset:offset + nb_normal]
        
        # 4. Sérialiser avec marquage
        recommended_data = []
        for post in recommended:
            # ✅ CORRECTION: Passer le contexte avec recommended=True
            serializer = PostSerializer(
                post, 
                context={
                    'request': request,
                    'recommended': True,
                    'recommendation_algo': algo
                }
            )
            recommended_data.append(serializer.data)
        
        normal_data = []
        for post in normal_posts:
            # ✅ CORRECTION: Passer le contexte avec recommended=False
            serializer = PostSerializer(
                post,
                context={
                    'request': request,
                    'recommended': False,
                    'recommendation_algo': None
                }
            )
            normal_data.append(serializer.data)
        
        # 5. Combiner: recommandations d'abord, puis posts normaux
        all_posts = recommended_data + normal_data
        
        return Response({
            'success': True,
            'total': len(all_posts),
            'recommended_count': len(recommended_data),
            'normal_count': len(normal_data),
            'algorithm': algo,
            'posts': all_posts  # ✅ Le frontend attend "posts"
        }, status=status.HTTP_200_OK)

class RecommendationsOnlyView(APIView):
    """
    GET /api/recommendations/
    
    Retourne UNIQUEMENT les posts recommandés (page dédiée)
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        limit = int(request.query_params.get('limit', 10))
        algo = request.query_params.get('algo', 'hybrid')
        
        try:
            if algo == 'content':
                posts = recommender.content_based_recommendation(user, limit)
            elif algo == 'collaborative':
                posts = recommender.user_based_collaborative(user, limit)
            elif algo == 'item':
                posts = recommender.item_based_collaborative(user, limit)
            elif algo == 'friends':
                posts = recommender.friend_based_recommendation(user, limit)
            else:
                posts = recommender.hybrid_recommendation(user, limit)
            
            posts_data = PostSerializer(posts, many=True, context={'request': request}).data
            
            # Marquer tous comme recommandés
            for post in posts_data:
                post['recommended'] = True
                post['recommendation_algo'] = algo
            
            return Response({
                'success': True,
                'algorithm': algo,
                'count': len(posts_data),
                'posts': posts_data
            }, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response({
                'success': False,
                'error': str(e),
                'posts': []
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_user_interests(request):
    """
    POST /api/users/interests/
    
    Mettre à jour les centres d'intérêt de l'utilisateur
    
    Body: {
        "interests": ["astronomie", "science", "technologie"]
    }
    """
    user = request.user
    interests = request.data.get('interests', [])
    
    # Valider les catégories
    valid_categories = [choice[0] for choice in Post.CATEGORY_CHOICES]
    invalid = [i for i in interests if i not in valid_categories]
    
    if invalid:
        return Response({
            'success': False,
            'error': f'Catégories invalides: {invalid}',
            'valid_categories': valid_categories
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Mettre à jour
    user.centres_interet = interests
    user.save()
    
    return Response({
        'success': True,
        'message': 'Centres d\'intérêt mis à jour',
        'interests': interests
    }, status=status.HTTP_200_OK)


# ==================== MESSAGES & CONVERSATIONS ====================

class ConversationListView(generics.ListAPIView):
    """
    GET /api/conversations/
    Liste toutes les conversations de l'utilisateur
    """
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        return Conversation.objects.filter(
            Q(participant1=user) | Q(participant2=user)
        ).order_by('-date_derniere_activite')


class ConversationDetailView(generics.RetrieveAPIView):
    """
    Récupérer les détails d'une conversation
    """
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        return Conversation.objects.filter(
            Q(participant1=user) | Q(participant2=user)
        )


    """
    Récupérer les détails d'une conversation
    """
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        return Conversation.objects.filter(
            Q(participant1=user) | Q(participant2=user)
        )
    """
    GET /api/conversations/{id}/
    Récupère une conversation spécifique
    """
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        return Conversation.objects.filter(
            Q(participant1=user) | Q(participant2=user)
        )
 

class ConversationMessagesView(APIView):
    """
    Vue simplifiée pour les messages
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request, pk):
        """Liste les messages"""
        user = request.user
        
        conversation = Conversation.objects.filter(
            Q(participant1=user) | Q(participant2=user),
            id=pk
        ).first()
        
        if not conversation:
            return Response(
                {'error': 'Conversation non trouvée'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        messages = Message.objects.filter(
            conversation=conversation
        ).select_related('expediteur', 'destinataire').order_by('date_envoi')
        
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)
    
    def post(self, request, pk):
        """Créer un nouveau message"""
        user = request.user
        
        print("=" * 50)
        print("📨 POST /messages/")
        print(f"   Body: {request.data}")
        print(f"   User: {user.id} ({user.prenom})")
        print(f"   Conversation: {pk}")
        print("=" * 50)
        
        # Récupérer la conversation
        conversation = Conversation.objects.filter(
            Q(participant1=user) | Q(participant2=user),
            id=pk
        ).first()
        
        if not conversation:
            return Response(
                {'error': 'Conversation non trouvée'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Récupérer le contenu
        contenu = request.data.get('contenu', '').strip()
        
        if not contenu:
            return Response(
                {'error': 'Le message ne peut pas être vide'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Déterminer le destinataire
        destinataire = conversation.get_other_participant(user)
        
        print(f"📤 Création:")
        print(f"   Expéditeur: {user.id} ({user.prenom})")
        print(f"   Destinataire: {destinataire.id} ({destinataire.prenom})")
        
        # Créer le message
        message = Message.objects.create(
            conversation=conversation,
            expediteur=user,
            destinataire=destinataire,
            contenu=contenu
        )
        
        # Mettre à jour la conversation
        conversation.date_derniere_activite = timezone.now()
        conversation.save()
        
        print(f"✅ Message créé: ID={message.id}")
        
        # Retourner le message
        serializer = MessageSerializer(message)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class CreateOrGetConversationView(APIView):
    def post(self, request):
        try:
            user_id = request.data.get('user_id')
            other_user = User.objects.get(id=user_id)
            
            # Chercher conversation existante
            conversation = Conversation.objects.filter(
                Q(participant1=request.user, participant2=other_user) |
                Q(participant1=other_user, participant2=request.user)
            ).first()
            
            # Créer si inexistante
            if not conversation:
                if request.user.id < other_user.id:
                    conversation = Conversation.objects.create(
                        participant1=request.user,
                        participant2=other_user
                    )
                else:
                    conversation = Conversation.objects.create(
                        participant1=other_user,
                        participant2=request.user
                    )
                print(f"✅ Conversation créée: ID={conversation.id}")
            else:
                print(f"✅ Conversation existante: ID={conversation.id}")
            
            serializer = ConversationSerializer(conversation, context={'request': request})
            return Response(serializer.data, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"❌ Erreur: {str(e)}")
            import traceback
            traceback.print_exc()
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class MarkMessagesAsReadView(APIView):
    """
    Marquer tous les messages d'une conversation comme lus
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        try:
            conversation = Conversation.objects.get(
                Q(pk=pk),
                Q(participant1=request.user) | Q(participant2=request.user)
            )
            
            # Marquer comme lus tous les messages non lus destinés à l'utilisateur
            Message.objects.filter(
                conversation=conversation,
                destinataire=request.user,
                lu=False
            ).update(lu=True)
            
            return Response({'message': 'Messages marqués comme lus'})
            
        except Conversation.DoesNotExist:
            return Response(
                {'error': 'Conversation non trouvée'},
                status=status.HTTP_404_NOT_FOUND
            )
    """
    POST /api/conversations/{id}/mark-read/
    Marque tous les messages comme lus
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        user = request.user
        
        conversation = Conversation.objects.filter(
            Q(participant1=user) | Q(participant2=user),
            id=pk
        ).first()
        
        if not conversation:
            return Response(
                {'error': 'Conversation non trouvée'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        updated = Message.objects.filter(
            conversation=conversation,
            destinataire=user,
            lu=False
        ).update(
            lu=True,
            date_lecture=timezone.now()
        )
        
        return Response({
            'message': f'{updated} message(s) marqué(s) comme lu(s)',
            'count': updated
        }, status=status.HTTP_200_OK)