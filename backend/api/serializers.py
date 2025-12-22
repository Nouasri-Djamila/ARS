# api/serializers.py

from rest_framework import serializers
from api.models import User, Post, Comment, Friendship,Conversation, Message


from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import authenticate
from django.db.models import Q,Sum
# ==================== USER SERIALIZERS ====================
class UserSerializer(serializers.ModelSerializer):
    """Serializer pour afficher les infos utilisateur"""
    class Meta:
        model = User
        fields = ['id', 'email', 'nom', 'prenom', 'bio', 'photo_profil', 
                  'centres_interet', 'date_inscription']
        read_only_fields = ['id', 'date_inscription']
    def get_posts_count(self, obj):
        """Nombre de posts de l'utilisateur"""
        return Post.objects.filter(auteur=obj).count()
    
    def get_friends_count(self, obj):
        """Compte les amitiés acceptées dans les deux sens"""
        return Friendship.objects.filter(
            Q(demandeur=obj, statut='accepted') |
            Q(destinataire=obj, statut='accepted')
        ).count()
    
    def get_likes_count(self, obj):
        """Total de likes reçus sur tous les posts"""
        total = Post.objects.filter(auteur=obj).aggregate(
            total_likes=Sum('nombre_likes')
        )['total_likes']
        return total or 0

class MyTOPS(TokenObtainPairSerializer):
    """Token personnalisé avec informations utilisateur"""
    
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        
        # Ajouter des données personnalisées au token
        token['user_id'] = user.id 
        token['nom'] = user.nom
        token['prenom'] = user.prenom
        token['email'] = user.email
        token['bio'] = user.bio if user.bio else ''
        
        return token
    
    def validate(self, attrs):
        """Retourner les tokens + infos utilisateur"""
        data = super().validate(attrs)
        
        # Ajouter les informations de l'utilisateur à la réponse
        data['user'] = UserSerializer(self.user).data
        
        return data


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer pour l'inscription"""
    password = serializers.CharField(
        write_only=True, 
        min_length=8,
        style={'input_type': 'password'},
        help_text='Minimum 8 caractères'
    )
    password2 = serializers.CharField(
        write_only=True, 
        min_length=8,
        style={'input_type': 'password'},
        help_text='Confirmez votre mot de passe'
    )
    
    class Meta:
        model = User
        fields = ['email', 'nom', 'prenom', 'password', 'password2']
    
    def validate_email(self, value):
        """Vérifier que l'email n'existe pas déjà"""
        if User.objects.filter(email=value.lower()).exists():
            raise serializers.ValidationError(
                "Cette adresse email est déjà utilisée"
            )
        return value.lower()
    
    def validate_nom(self, value):
        """Valider le nom"""
        if len(value.strip()) < 2:
            raise serializers.ValidationError(
                "Le nom doit contenir au moins 2 caractères"
            )
        return value.strip()
    
    def validate_prenom(self, value):
        """Valider le prénom"""
        if len(value.strip()) < 2:
            raise serializers.ValidationError(
                "Le prénom doit contenir au moins 2 caractères"
            )
        return value.strip()
    
    def validate(self, data):
        """Valider que les mots de passe correspondent"""
        if data['password'] != data['password2']:
            raise serializers.ValidationError({
                "password2": "Les mots de passe ne correspondent pas"
            })
        return data
    
    def create(self, validated_data):
        """Créer l'utilisateur"""
        validated_data.pop('password2')
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            nom=validated_data['nom'],
            prenom=validated_data['prenom']
        )
        return user
    """Serializer pour l'inscription"""
    password = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True, min_length=8)
    
    class Meta:
        model = User
        fields = ['email', 'nom', 'prenom', 'password', 'password2']
    
    def validate(self, data):
        """Valider que les mots de passe correspondent"""
        if data['password'] != data['password2']:
            raise serializers.ValidationError({
                "password2": "Les mots de passe ne correspondent pas"
            })
        return data
    
    def create(self, validated_data):
        """Créer l'utilisateur"""
        validated_data.pop('password2')
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            nom=validated_data['nom'],
            prenom=validated_data['prenom']
        )
        return user




class LoginSerializer(serializers.Serializer):
    """Serializer pour la connexion"""
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    
    def validate(self, data):
        """Authentifier l'utilisateur"""
        email = data.get('email')
        password = data.get('password')
        
        if email and password:
            user = authenticate(username=email, password=password)
            
            if not user:
                raise serializers.ValidationError(
                    "Email ou mot de passe incorrect"
                )
            
            if not user.is_active:
                raise serializers.ValidationError(
                    "Ce compte a été désactivé"
                )
            
            data['user'] = user
            return data
        
        raise serializers.ValidationError(
            "Email et mot de passe requis"
        )
# ==================== POST SERIALIZERS ====================


class PostCreateSerializer(serializers.ModelSerializer):
    """
    Serializer pour CRÉER un nouveau post
    
    Usage:
    POST /api/posts/
    {
        "contenu_texte": "Super recette de #spaghetti #carbonara 🍝",
        "categorie": "Cuisine",
        "tags": ["italien", "pasta"],  // Optionnel
        "image": <file>  // Optionnel
    }
    """
    
    # Tags optionnels (peuvent être laissés vides)
    tags = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        allow_empty=True,
        help_text="Tags additionnels (optionnel, les # seront auto-extraits)"
    )
    
    # Catégorie OBLIGATOIRE
    categorie = serializers.ChoiceField(
        choices=Post.CATEGORY_CHOICES,
        required=True,
        help_text="Catégorie OBLIGATOIRE (sélection depuis la liste)"
    )
    
    class Meta:
        model = Post
        fields = [
            'contenu_texte',
            'categorie',
            'tags',
            'image'
        ]
    
    def validate_contenu_texte(self, value):
        """Valider que le contenu n'est pas vide"""
        if not value or len(value.strip()) < 3:
            raise serializers.ValidationError(
                "Le contenu doit contenir au moins 3 caractères"
            )
        return value.strip()
    
    def validate_tags(self, value):
        """Normaliser les tags (minuscules, sans doublons)"""
        if value:
            # Nettoyer: minuscules, trim, supprimer doublons
            cleaned = [tag.lower().strip() for tag in value if tag.strip()]
            return list(set(cleaned))
        return []
    
    def create(self, validated_data):
        """
        Créer le post
        - L'auteur est ajouté automatiquement (request.user)
        - Les hashtags du contenu seront extraits automatiquement par save()
        """
        user = self.context['request'].user
        validated_data['auteur'] = user
        
        post = Post.objects.create(**validated_data)
        return post
# ==================== COMMENT SERIALIZERS ====================
class CommentSerializer(serializers.ModelSerializer):
    auteur = UserSerializer(read_only=True)
    
    class Meta:
        model = Comment
        fields = '__all__'

class PostSerializer(serializers.ModelSerializer):
    """
    Serializer pour LIRE un post
    Format complet avec toutes les infos + support recommandations
    """
    
    # Informations de l'auteur
    auteur = UserSerializer(read_only=True)  # ✅ IMPORTANT: Inclure l'objet auteur complet
    
    # Métriques
    nombre_commentaires = serializers.SerializerMethodField()
    est_aime = serializers.SerializerMethodField()
    
    # Label de catégorie lisible
    categorie_label = serializers.CharField(source='get_categorie_display', read_only=True)
    
    # ✅ NOUVEAU: Support des recommandations
    recommended = serializers.SerializerMethodField()
    recommendation_algo = serializers.SerializerMethodField()
    
    class Meta:
        model = Post
        fields = [
            'id',
            'contenu_texte',
            'categorie',
            'categorie_label',
            'tags',
            'image',
            'likes',
            'nombre_likes',
            'nombre_commentaires',
            'nombre_partages',
            'est_aime',
            'auteur',              # ✅ Objet complet
            'date_creation',
            'date_modification',
            'recommended',         # ✅ NOUVEAU
            'recommendation_algo'  # ✅ NOUVEAU
        ]
        read_only_fields = [
            'id',
            'likes',
            'nombre_likes',
            'nombre_partages',
            'date_creation',
            'date_modification'
        ]
    
    def get_nombre_commentaires(self, obj):
        """Compter les commentaires"""
        return obj.commentaires.count()
    
    def get_est_aime(self, obj):
        """Vérifier si l'utilisateur actuel a aimé ce post"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return request.user.id in (obj.likes or [])
        return False
    
    def get_recommended(self, obj):
        """
        Retourne True si ce post est marqué comme recommandé
        Cette valeur est définie dans le contexte par la vue
        """
        return self.context.get('recommended', False)
    
    def get_recommendation_algo(self, obj):
        """
        Retourne l'algorithme de recommandation utilisé
        Cette valeur est définie dans le contexte par la vue
        """
        return self.context.get('recommendation_algo', None)
class PostUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer pour MODIFIER un post existant
    """
    
    tags = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        allow_empty=True
    )
    
    class Meta:
        model = Post
        fields = [
            'contenu_texte',
            'categorie',
            'tags',
            'image'
        ]
    
    def validate_tags(self, value):
        """Normaliser les tags"""
        if value:
            cleaned = [tag.lower().strip() for tag in value if tag.strip()]
            return list(set(cleaned))
        return []
    
    def update(self, instance, validated_data):
        """Mettre à jour le post"""
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        instance.save()  # save() extraira les hashtags automatiquement
        return instance


class CategoryListSerializer(serializers.Serializer):
    """
    Serializer pour retourner la liste des catégories disponibles
    
    GET /api/categories/
    """
    value = serializers.CharField()
    label = serializers.CharField()
    
    @staticmethod
    def get_all_categories():
        """Retourne toutes les catégories disponibles"""
        return [
            {'value': choice[0], 'label': choice[1]}
            for choice in Post.CATEGORY_CHOICES
        ]


class TagSuggestionSerializer(serializers.Serializer):
    """
    Serializer pour suggérer des tags populaires par catégorie
    
    GET /api/tags/suggestions/?categorie=Cuisine
    """
    tag = serializers.CharField()
    count = serializers.IntegerField()


class PostLikeSerializer(serializers.Serializer):
    """Serializer pour gérer les likes"""
    action = serializers.ChoiceField(
        choices=['like', 'unlike'],
        required=True
    )











# api/serializers.py - AJOUTER CES SERIALIZERS À LA FIN DU FICHIER

# ==================== MESSAGE & CONVERSATION SERIALIZERS ====================

# api/serializers.py

class MessageSerializer(serializers.ModelSerializer):
    """
    Serializer pour les messages
    ✅ Les champs expediteur, destinataire et conversation sont gérés automatiquement
    """
    expediteur = UserSerializer(read_only=True)
    destinataire = UserSerializer(read_only=True)
    
    class Meta:
        model = Message
        fields = ['id', 'conversation', 'expediteur', 'destinataire', 
                  'contenu', 'date_envoi', 'lu', 'date_lecture']
        # ✅ IMPORTANT: Tous ces champs sont en lecture seule
        read_only_fields = ['id', 'conversation', 'expediteur', 'destinataire', 
                           'date_envoi', 'lu', 'date_lecture']
    
    def validate_contenu(self, value):
        """Valider que le contenu n'est pas vide"""
        if not value or not value.strip():
            raise serializers.ValidationError("Le message ne peut pas être vide")
        return value.strip()


# ✅ ALTERNATIVE: Si ça ne marche toujours pas, utilisez cette version
class MessageCreateSerializer(serializers.Serializer):
    """
    Serializer simplifié pour la création de messages
    N'accepte QUE le contenu
    """
    contenu = serializers.CharField(required=True, allow_blank=False)
    
    def validate_contenu(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Le message ne peut pas être vide")
        return value.strip()
class ConversationSerializer(serializers.ModelSerializer):
    other_participant = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Conversation
        fields = [
            'id',
            'other_participant',
            'last_message',
            'unread_count',
            'date_creation',
            'date_derniere_activite'
        ]
        read_only_fields = ['date_creation', 'date_derniere_activite']
    
    def get_other_participant(self, obj):
        """Retourne l'autre participant (pas l'utilisateur connecté)"""
        request = self.context.get('request')
        if not request:
            return None
        
        # ✅ Utiliser la méthode du modèle
        other_user = obj.get_other_participant(request.user)
        
        if other_user:
            return {
                'id': other_user.id,
                'prenom': other_user.prenom,
                'nom': other_user.nom,
                'email': other_user.email,
                'photo_profil': other_user.photo_profil.url if other_user.photo_profil else None
            }
        return None
    
    def get_last_message(self, obj):
        """Retourne le dernier message de la conversation"""
        last_msg = obj.get_last_message()
        if last_msg:
            return {
                'contenu': last_msg.contenu,
                'date_envoi': last_msg.date_envoi,
                'expediteur_id': last_msg.expediteur.id
            }
        return None
    
    def get_unread_count(self, obj):
        """Compte les messages non lus pour l'utilisateur connecté"""
        request = self.context.get('request')
        if not request:
            return 0
        
        # ✅ Utiliser la méthode du modèle
        return obj.get_unread_count(request.user)








# ==================== FRIENDSHIP SERIALIZERS ====================
class FriendshipSerializer(serializers.ModelSerializer):
    demandeur = UserSerializer(read_only=True)
    destinataire = UserSerializer(read_only=True)
    
    class Meta:
        model = Friendship
        fields = '__all__'
        read_only_fields = ['id', 'date_creation']