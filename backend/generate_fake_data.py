# generate_fake_data.py
# À placer au même niveau que manage.py
# Exécuter avec: python generate_fake_data.py

import os
import django
import sys

# Configuration Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')  # Changez 'backend' par le nom de votre projet
django.setup()

from django.db import transaction
from faker import Faker
import random
from api.models import User, Post, Comment, Friendship

def main():
    fake = Faker(['fr_FR'])
    Faker.seed(42)
    
    # Configuration
    nb_users = 50
    nb_posts = 200
    clear_data = True  # Mettre False si vous ne voulez pas supprimer les données
    
    if clear_data:
        print('⚠️  Suppression des données existantes...')
        Comment.objects.all().delete()
        Post.objects.all().delete()
        Friendship.objects.all().delete()
        User.objects.all().delete()
        print('✓ Données supprimées')
        
    # Liste des centres d'intérêt possibles
    centres_interet_possibles = [
            'Technologie', 'Sport', 'Musique', 'Cinéma', 'Voyage',
            'Cuisine', 'Photographie', 'Lecture', 'Gaming', 'Art',
            'Mode', 'Fitness', 'Nature', 'Science', 'Politique',
            'Économie', 'Histoire', 'Philosophie', 'Éducation', 'Santé'
    ]
    
    # ==================== CRÉATION DES UTILISATEURS ====================
    print('📝 Création des utilisateurs...')
    users = []
    
    with transaction.atomic():
        for i in range(nb_users):
            user = User.objects.create_user(
                email=fake.unique.email(),
                password='password123',
                nom=fake.last_name(),
                prenom=fake.first_name(),
                bio=fake.text(max_nb_chars=200) if random.random() > 0.3 else '',
                centres_interet=random.sample(
                    centres_interet_possibles, 
                    k=random.randint(2, 6)
                )
            )
            users.append(user)
            
            if (i + 1) % 10 == 0:
                print(f'  {i + 1}/{nb_users} utilisateurs créés')
    
    print(f'✓ {len(users)} utilisateurs créés')
        
    # ==================== CRÉATION DES AMITIÉS ====================
    print('🤝 Création des relations d\'amitié...')
    friendships = []
    
    with transaction.atomic():
        for user in users:
            nb_amis = random.randint(5, min(15, len(users) - 1))
            amis_potentiels = [u for u in users if u != user]
            amis_choisis = random.sample(amis_potentiels, nb_amis)
            
            for ami in amis_choisis:
                if not Friendship.objects.filter(
                    demandeur=user, destinataire=ami
                ).exists() and not Friendship.objects.filter(
                    demandeur=ami, destinataire=user
                ).exists():
                    statut = random.choices(
                        ['accepted', 'pending', 'rejected'],
                        weights=[0.7, 0.2, 0.1]
                    )[0]
                    
                    friendship = Friendship.objects.create(
                        demandeur=user,
                        destinataire=ami,
                        statut=statut
                    )
                    friendships.append(friendship)
    
    print(f'✓ {len(friendships)} relations d\'amitié créées')
        
    # ==================== CRÉATION DES POSTS ====================
    print('📝 Création des posts...')
    posts = []
    
    textes_posts = [
            "Superbe journée aujourd'hui ! 🌞",
            "Quelqu'un a des recommandations de films ?",
            "Je viens de terminer un projet incroyable !",
            "Petit café en terrasse ☕",
            "Nouvelle passion : la photographie !",
            "Week-end parfait pour une randonnée 🏔️",
            "Qu'est-ce que vous pensez de cette nouvelle technologie ?",
            "Journée productive au bureau !",
            "À la recherche de nouveaux défis...",
            "Soirée entre amis réussie ! 🎉"
    ]
    
    with transaction.atomic():
        for i in range(nb_posts):
            auteur = random.choice(users)
            post = Post.objects.create(
                auteur=auteur,
                contenu_texte=random.choice(textes_posts) + " " + fake.sentence(),
                nombre_likes=0
            )
            
            nb_likes = random.randint(0, len(users) // 3)
            likers = random.sample(users, nb_likes)
            post.likes = [u.id for u in likers]
            post.nombre_likes = len(likers)
            post.save()
            
            posts.append(post)
            
            if (i + 1) % 50 == 0:
                print(f'  {i + 1}/{nb_posts} posts créés')
    
    print(f'✓ {len(posts)} posts créés')
        
    # ==================== CRÉATION DES COMMENTAIRES ====================
    print('💬 Création des commentaires...')
    comments = []
    
    commentaires_types = [
            "Super ! 👍",
            "Je suis d'accord avec toi",
            "Intéressant !",
            "Merci pour le partage",
            "Belle photo !",
            "C'est exactement ce que je pense",
            "Bravo !",
            "J'adore ! ❤️",
            "Trop cool !",
            "Merci pour l'info"
    ]
    
    with transaction.atomic():
        for post in posts:
            nb_comments = random.randint(0, 10)
            
            for _ in range(nb_comments):
                commentateur = random.choice(users)
                comment = Comment.objects.create(
                    post=post,
                    auteur=commentateur,
                    contenu=random.choice(commentaires_types) + " " + fake.sentence()
                )
                comments.append(comment)
    
    print(f'✓ {len(comments)} commentaires créés')
    
    # ==================== RÉSUMÉ ====================
    print('\n' + '='*50)
    print('✅ GÉNÉRATION TERMINÉE !')
    print('='*50)
    print(f'👥 Utilisateurs : {len(users)}')
    print(f'🤝 Relations d\'amitié : {len(friendships)}')
    print(f'   - Acceptées : {Friendship.objects.filter(statut="accepted").count()}')
    print(f'   - En attente : {Friendship.objects.filter(statut="pending").count()}')
    print(f'   - Refusées : {Friendship.objects.filter(statut="rejected").count()}')
    print(f'📝 Posts : {len(posts)}')
    print(f'💬 Commentaires : {len(comments)}')
    print(f'❤️  Likes totaux : {sum(p.nombre_likes for p in posts)}')
    print('='*50)
    print('\n💡 Identifiants de test:')
    print('   Email: n\'importe quel email créé')
    print('   Mot de passe: password123')
    print('='*50)


if __name__ == '__main__':
    main()