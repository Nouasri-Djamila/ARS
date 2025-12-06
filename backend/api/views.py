# api/views.py

from rest_framework import status, generics
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
#from rest_framework_simplejwt.tokens import RefreshToken

from api.models import User, Post, Comment, Friendship
from api.serializers import (
    UserSerializer, RegisterSerializer, 
    PostSerializer, CommentSerializer, FriendshipSerializer
)
#from api.algorithms.friend_recommendation import FriendRecommender
#from api.algorithms.content_recommender import ContentRecommender


# ==================== USER VIEWS ====================
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer
    # ... logique


class UserProfileView(generics.RetrieveUpdateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    # ... logique


class UserDetailView(generics.RetrieveAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]


class UserListView(generics.ListAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]


# ==================== POST VIEWS ====================
class PostListCreateView(generics.ListCreateAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated]
    # ... logique


class PostDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated]


class PostLikeView(APIView):
    permission_classes = [IsAuthenticated]
    # ... logique like


class PostCommentView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]
    # ... logique


# ==================== FRIEND VIEWS ====================
class SendFriendRequestView(APIView):
    permission_classes = [IsAuthenticated]
    # ... logique


class AcceptFriendRequestView(APIView):
    permission_classes = [IsAuthenticated]
    # ... logique


class RejectFriendRequestView(APIView):
    permission_classes = [IsAuthenticated]
    # ... logique


# ==================== RECOMMENDATION VIEWS ====================
#class FriendRecommendationView(APIView):
    #permission_classes = [IsAuthenticated]
    
    #def get(self, request):
        #user = request.user
        #recommandations = FriendRecommender.recommander_hybride(user, limit=10)
        #return Response(recommandations)


#class ContentRecommendationView(APIView):
    #permission_classes = [IsAuthenticated]
    
    #def get(self, request):
        #user = request.user
        #posts = ContentRecommender.recommander_hybride(user, limit=20)
        #return Response(PostSerializer(posts, many=True).data)