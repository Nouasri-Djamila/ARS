# api/models.py

from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.conf import settings
import datetime
from django.utils import timezone

# ==================== USER MANAGER ====================
class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('L\'email est obligatoire')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)


# ==================== USER MODEL ====================
class User(AbstractBaseUser):
    """
    Modèle User personnalisé utilisant l'ORM Django
    PostgreSQL stocke automatiquement les JSONField
    """
    email = models.EmailField(unique=True, db_index=True)
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    bio = models.TextField(blank=True, default='')
    photo_profil = models.ImageField(upload_to='profils/', blank=True, null=True)
    
    # JSONField natif de Django (PostgreSQL supporte JSON nativement)
    centres_interet = models.JSONField(default=list, blank=True)
    def get_amis(self):
        """Retourne la liste des amis acceptés"""
        amis_ids = Friendship.objects.filter(
            models.Q(demandeur=self, statut='accepted') |
            models.Q(destinataire=self, statut='accepted')
        ).values_list('demandeur_id', 'destinataire_id')
    
        ids = set()
        for d, r in amis_ids:
            ids.add(d if d != self.id else r)
    
        return User.objects.filter(id__in=ids)
    
    date_inscription = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    
    objects = UserManager()
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['nom', 'prenom']
    
    class Meta:
        db_table = 'users'
        verbose_name = 'Utilisateur'
        verbose_name_plural = 'Utilisateurs'
        ordering = ['-date_inscription']
    
    def __str__(self):
        return f"{self.prenom} {self.nom}"
    
    def get_full_name(self):
        return f"{self.prenom} {self.nom}"


# ==================== POST MODEL ====================
class Post(models.Model):
    """Modèle Post avec système de recommandation"""
    
    # 🔴 CATÉGORIES - Adaptées à votre thème spatial
    CATEGORY_CHOICES = [
        ('astronomie', 'Astronomie '),
        ('science', 'Science '),
        ('sport', 'Sport '),
        ('art', 'Art '),
        ('technologie', 'Technologie '),
        ('photo', 'Photographie '),
        ('education', 'Éducation '),
        ('voyage', 'Voyage '),
        ('autre', 'Autre '),
    ]
    
    auteur = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='posts',
        db_index=True
    )
    
    contenu_texte = models.TextField(
        help_text="Contenu du post (les #hashtags seront extraits automatiquement)"
    )
    
    image = models.ImageField(upload_to='posts/', blank=True, null=True)
    
    # 🔴 CATÉGORIE - OBLIGATOIRE pour recommandations
    categorie = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES,
        default='autre',
        db_index=True,
        help_text="Catégorie principale (OBLIGATOIRE pour recommandations)"
    )
    
    # 🟡 TAGS - Optionnels mais recommandés
    tags = models.JSONField(
        default=list, 
        blank=True, 
        help_text="Tags du post (auto-extraits des # OU manuels)"
    )
    
    # Likes et métriques
    likes = models.JSONField(
        default=list, 
        blank=True,
        help_text="Liste des user_ids qui ont liké"
    )
    nombre_likes = models.IntegerField(default=0)
    
    post_partage = models.ForeignKey(
        'self', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='partages'
    )
    nombre_partages = models.IntegerField(default=0)
    
    date_creation = models.DateTimeField(auto_now_add=True, db_index=True)
    date_modification = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'posts'
        verbose_name = 'Post'
        verbose_name_plural = 'Posts'
        ordering = ['-date_creation']
        indexes = [
            models.Index(fields=['-date_creation']),
            models.Index(fields=['auteur', '-date_creation']),
            models.Index(fields=['categorie']),
        ]
    
    def __str__(self):
        return f"Post de {self.auteur.prenom} - {self.categorie}"
    
    def save(self, *args, **kwargs):
        """
        Override save pour:
        1. Extraire automatiquement les hashtags
        2. Mettre à jour le compteur de likes
        """
        import re
        
        # Extraire les hashtags du contenu
        hashtags = re.findall(r'#(\w+)', self.contenu_texte)
        
        # Combiner hashtags auto-extraits avec tags manuels
        existing_tags = set(self.tags) if isinstance(self.tags, list) else set()
        new_tags = set(tag.lower() for tag in hashtags)
        self.tags = list(existing_tags | new_tags)
        
        # Mettre à jour le compteur de likes
        if isinstance(self.likes, list):
            self.nombre_likes = len(self.likes)
        
        super().save(*args, **kwargs)
    
    def add_like(self, user_id):
        """Ajoute un like"""
        if not isinstance(self.likes, list):
            self.likes = []
        
        if user_id not in self.likes:
            self.likes.append(user_id)
            self.nombre_likes = len(self.likes)
            self.save(update_fields=['likes', 'nombre_likes'])
            return True
        return False
    
    def remove_like(self, user_id):
        """Retire un like"""
        if isinstance(self.likes, list) and user_id in self.likes:
            self.likes.remove(user_id)
            self.nombre_likes = len(self.likes)
            self.save(update_fields=['likes', 'nombre_likes'])
            return True
        return False
    
    def to_recommendation_dict(self):
        """Format pour le système de recommandation"""
        return {
            'id': self.id,
            'content': self.contenu_texte,
            'category': self.categorie,
            'tags': self.tags if self.tags else [],
            'likes': self.nombre_likes,
            'comments': self.commentaires.count(),
        }
# ==================== COMMENT MODEL ====================
class Comment(models.Model):
    """
    Modèle Comment utilisant l'ORM Django
    Les ForeignKey créent automatiquement les relations
    """
    post = models.ForeignKey(
        Post, 
        on_delete=models.CASCADE, 
        related_name='commentaires',
        db_index=True
    )
    auteur = models.ForeignKey(
        User, 
        on_delete=models.CASCADE,
        db_index=True
    )
    contenu = models.TextField()
    date_creation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'comments'
        verbose_name = 'Commentaire'
        verbose_name_plural = 'Commentaires'
        ordering = ['date_creation']
        indexes = [
            models.Index(fields=['post', 'date_creation']),
        ]
    
    def __str__(self):
        return f"Commentaire de {self.auteur.prenom} sur post {self.post.id}"


# ==================== FRIENDSHIP MODEL ====================
class Friendship(models.Model):

    """
    Modèle Friendship utilisant l'ORM Django
    unique_together empêche les doublons automatiquement
    """
    STATUS_CHOICES = [
        ('pending', 'En attente'),
        ('accepted', 'Acceptée'),
        ('rejected', 'Refusée'),
    ]
    
    demandeur = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='demandes_envoyees',
        db_index=True
    )
    destinataire = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='demandes_recues',
        db_index=True
    )
    statut = models.CharField(
        max_length=10, 
        choices=STATUS_CHOICES, 
        default='pending',
        db_index=True
    )
    date_creation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'friendships'
        verbose_name = 'Amitié'
        verbose_name_plural = 'Amitiés'
        unique_together = ['demandeur', 'destinataire']
        ordering = ['-date_creation']
        indexes = [
            models.Index(fields=['demandeur', 'statut']),
            models.Index(fields=['destinataire', 'statut']),
        ]
    
    def __str__(self):
        return f"{self.demandeur} → {self.destinataire} ({self.statut})"
    

class Conversation(models.Model):
    """
    Modèle pour une conversation entre deux utilisateurs
    """
    participant1 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='conversations_as_participant1'
    )
    participant2 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='conversations_as_participant2'
    )
    date_creation = models.DateTimeField(auto_now_add=True)
    date_derniere_activite = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['participant1', 'participant2']
        ordering = ['-date_derniere_activite']
    
    def __str__(self):
        return f"Conversation entre {self.participant1.email} et {self.participant2.email}"
    
    def get_other_participant(self, user):
        """Retourne l'autre participant de la conversation"""
        return self.participant2 if self.participant1 == user else self.participant1
    
    def get_last_message(self):
        """Retourne le dernier message de la conversation"""
        return self.messages.order_by('-date_envoi').first()
    
    def get_unread_count(self, user):
        """Compte les messages non lus pour un utilisateur"""
        return self.messages.filter(
            destinataire=user,
            lu=False
        ).count()


class Message(models.Model):
    """
    Modèle pour un message dans une conversation
    """
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name='messages'
    )
    expediteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='messages_envoyes'
    )
    destinataire = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='messages_recus'
    )
    contenu = models.TextField()
    date_envoi = models.DateTimeField(auto_now_add=True)
    lu = models.BooleanField(default=False)
    date_lecture = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['date_envoi']
    
    def __str__(self):
        return f"Message de {self.expediteur.email} à {self.destinataire.email}"
    
    def mark_as_read(self):
        """Marquer le message comme lu"""
        if not self.lu:
            self.lu = True
            self.date_lecture = timezone.now()
            self.save()