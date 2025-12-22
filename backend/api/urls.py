# api/urls.py

from django.urls import path
from rest_framework_simplejwt.views import (TokenRefreshView)
from api import views

urlpatterns = [
    # ==================== AUTH ROUTES (Compatible avec frontend) ====================
    # Obtenir les tokens (login)
    path('token/', views.MyTokenObtainPairView.as_view(), name='token-obtain'),
    
    # Rafraîchir l'access token
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    
    # Inscription
    path('register/', views.RegisterView.as_view(), name='register'),
    
    # Déconnexion
    path('logout/', views.LogoutView.as_view(), name='logout'),

    # ==================== USER ROUTES ====================
    path('user/profile/', views.UserProfileView.as_view(), name='profile'),  # Changé de users/ à user/
    path('users/<int:pk>/', views.UserDetailView.as_view(), name='user-detail'),
    path('users/', views.UserListView.as_view(), name='user-list'),
    
    # ==================== POST ROUTES ====================
    path('posts/', views.PostListCreateView.as_view(), name='post-list-create'),
    path('posts/<int:pk>/', views.PostDetailView.as_view(), name='post-detail'),
    path('posts/<int:pk>/like/', views.PostLikeView.as_view(), name='post-like'),
    path('posts/<int:pk>/comments/', views.PostCommentView.as_view(), name='post-comments'),
    path('posts/<int:pk>/share/', views.PostShareView.as_view(), name='post-share'),
    path('users/<int:user_id>/posts/', views.UserPostsView.as_view(), name='user-posts'),

    # ==================== FRIEND ROUTES ====================
    path('friends/request/', views.SendFriendRequestView.as_view(), name='friend-request'),
    path('friends/accept/<int:pk>/', views.AcceptFriendRequestView.as_view(), name='friend-accept'),
    path('friends/reject/<int:pk>/', views.RejectFriendRequestView.as_view(), name='friend-reject'),
    path('friends/', views.FriendsListView.as_view(), name='friends-list'),
    path('friends/remove/<int:user_id>/', views.RemoveFriendView.as_view(), name='friend-remove'),

    path('friends/requests/pending/', views.PendingFriendRequestsView.as_view(), name='pending-requests'),

    # ==================== RECOMMENDATION ROUTES ====================
# Recommandations d'amis
    path('recommendations/friends/', views.get_friend_recommendations, name='friend-recommendations'),
    path('recommendations/stats/', views.get_recommendation_stats, name='recommendation-stats'),
    
    # Envoyer une demande d'ami
    path('friends/request/<int:user_id>/', views.send_friend_request, name='send-friend-request'),


    path('categories/', views.get_categories, name='categories'),
    path('tags/popular/', views.get_popular_tags, name='popular-tags'),
    
    # Feed avec recommandations
    path('feed/', views.FeedWithRecommendationsView.as_view(), name='feed'),
    
    # Page recommandations uniquement
    path('recommendations/', views.RecommendationsOnlyView.as_view(), name='recommendations'),
    
    # Gestion des intérêts utilisateur
    path('users/interests/', views.update_user_interests, name='user-interests'),

    path('conversations/', views.ConversationListView.as_view(), name='conversation-list'),
    path('conversations/<int:pk>/', views.ConversationDetailView.as_view(), name='conversation-detail'),
    path('conversations/<int:pk>/messages/', views.ConversationMessagesView.as_view(), name='conversation-messages'),
    path('conversations/<int:pk>/mark-read/', views.MarkMessagesAsReadView.as_view(), name='mark-messages-read'),
    path('conversations/get-or-create/', views.CreateOrGetConversationView.as_view(), name='get-or-create-conversation'),
]