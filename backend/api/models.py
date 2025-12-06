# api/models.py

from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin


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
class User(AbstractBaseUser, PermissionsMixin):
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
    """
    Modèle Post utilisant l'ORM Django
    ForeignKey crée automatiquement la relation avec User
    """
    auteur = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='posts',
        db_index=True
    )
    contenu_texte = models.TextField()
    image = models.ImageField(upload_to='posts/', blank=True, null=True)
    
    # JSONField pour stocker les IDs des users qui ont liké
    likes = models.JSONField(default=list, blank=True)
    nombre_likes = models.IntegerField(default=0)
    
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
        ]
    
    def __str__(self):
        return f"Post de {self.auteur.prenom} - {self.date_creation.strftime('%d/%m/%Y')}"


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