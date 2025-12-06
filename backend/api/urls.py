# api/urls.py

from django.urls import path
from api import views

urlpatterns = [
    # ==================== USER ROUTES ====================
    path('users/register/', views.RegisterView.as_view(), name='register'),
    path('users/profile/', views.UserProfileView.as_view(), name='profile'),
    path('users/<int:pk>/', views.UserDetailView.as_view(), name='user-detail'),
    path('users/', views.UserListView.as_view(), name='user-list'),
    
    # ==================== POST ROUTES ====================
    path('posts/', views.PostListCreateView.as_view(), name='post-list-create'),
    path('posts/<int:pk>/', views.PostDetailView.as_view(), name='post-detail'),
    path('posts/<int:pk>/like/', views.PostLikeView.as_view(), name='post-like'),
    path('posts/<int:pk>/comments/', views.PostCommentView.as_view(), name='post-comments'),
    
    # ==================== FRIEND ROUTES ====================
    path('friends/request/', views.SendFriendRequestView.as_view(), name='friend-request'),
    path('friends/accept/<int:pk>/', views.AcceptFriendRequestView.as_view(), name='friend-accept'),
    path('friends/reject/<int:pk>/', views.RejectFriendRequestView.as_view(), name='friend-reject'),
    
    # ==================== RECOMMENDATION ROUTES ====================
    #path('recommendations/friends/', views.FriendRecommendationView.as_view(), name='recommend-friends'),
    #path('recommendations/posts/', views.ContentRecommendationView.as_view(), name='recommend-posts'),
]