# api/serializers.py

from rest_framework import serializers
from api.models import User, Post, Comment, Friendship

# ==================== USER SERIALIZERS ====================
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'nom', 'prenom', 'bio', 'photo_profil', 
                  'centres_interet', 'amis', 'date_inscription']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    password2 = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ['email', 'password', 'password2', 'nom', 'prenom', 'bio', 'centres_interet']
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Les mots de passe ne correspondent pas."})
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        return user


# ==================== POST SERIALIZERS ====================
class PostSerializer(serializers.ModelSerializer):
    auteur = UserSerializer(read_only=True)
    
    class Meta:
        model = Post
        fields = '__all__'


# ==================== COMMENT SERIALIZERS ====================
class CommentSerializer(serializers.ModelSerializer):
    auteur = UserSerializer(read_only=True)
    
    class Meta:
        model = Comment
        fields = '__all__'


# ==================== FRIENDSHIP SERIALIZERS ====================
class FriendshipSerializer(serializers.ModelSerializer):
    demandeur = UserSerializer(read_only=True)
    destinataire = UserSerializer(read_only=True)
    
    class Meta:
        model = Friendship
        fields = '__all__'