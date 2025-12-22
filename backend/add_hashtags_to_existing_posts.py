# add_hashtags_to_existing_posts.py
# À placer au même niveau que manage.py
# Exécuter avec: python add_hashtags_to_existing_posts.py

import os
import django
import random

# Configuration Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import User, Post
from django.db import transaction

# Liste des hashtags possibles (en minuscules)
HASHTAGS_DISPONIBLES = [
    'technologie', 'sport', 'musique', 'cinema', 'voyage',
    'cuisine', 'photographie', 'lecture', 'gaming', 'art',
    'mode', 'fitness', 'nature', 'science', 'politique',
    'economie', 'histoire', 'philosophie', 'education', 'sante'
]

def ajouter_hashtags_aux_posts():
    """Ajoute des hashtags aux posts existants qui n'en ont pas"""
    
    print("🔄 Analyse des posts existants...\n")
    
    all_posts = Post.objects.all()
    posts_sans_hashtags = []
    posts_avec_hashtags = []
    
    for post in all_posts:
        if '#' in post.contenu_texte:
            posts_avec_hashtags.append(post)
        else:
            posts_sans_hashtags.append(post)
    
    print(f"📊 Statistiques:")
    print(f"  Total de posts: {all_posts.count()}")
    print(f"  Posts avec hashtags: {len(posts_avec_hashtags)}")
    print(f"  Posts sans hashtags: {len(posts_sans_hashtags)}")
    
    if not posts_sans_hashtags:
        print("\n✅ Tous les posts ont déjà des hashtags !")
        return
    
    print(f"\n⚠️  {len(posts_sans_hashtags)} posts n'ont pas de hashtags")
    reponse = input("Voulez-vous ajouter des hashtags à ces posts ? (oui/non): ").strip().lower()
    
    if reponse != 'oui':
        print("❌ Opération annulée")
        return
    
    print(f"\n🔧 Ajout de hashtags à {len(posts_sans_hashtags)} posts...\n")
    
    modifies = 0
    
    with transaction.atomic():
        for i, post in enumerate(posts_sans_hashtags, 1):
            # Choisir 1-3 hashtags pour ce post
            # Priorité aux centres d'intérêt de l'auteur
            if post.auteur.centres_interet:
                # 70% de chance d'utiliser les intérêts de l'auteur
                if random.random() < 0.7:
                    nb_tags = random.randint(1, min(3, len(post.auteur.centres_interet)))
                    hashtags = random.sample(post.auteur.centres_interet, nb_tags)
                else:
                    nb_tags = random.randint(1, 3)
                    hashtags = random.sample(HASHTAGS_DISPONIBLES, nb_tags)
            else:
                # Si l'auteur n'a pas d'intérêts, choisir aléatoirement
                nb_tags = random.randint(1, 3)
                hashtags = random.sample(HASHTAGS_DISPONIBLES, nb_tags)
            
            # Ajouter les hashtags à la fin du contenu
            hashtags_str = ' '.join([f'#{tag}' for tag in hashtags])
            post.contenu_texte = f"{post.contenu_texte.strip()} {hashtags_str}"
            post.save()
            
            modifies += 1
            
            if i % 50 == 0:
                print(f"  {i}/{len(posts_sans_hashtags)} posts traités...")
    
    print(f"\n✅ {modifies} posts modifiés avec succès !")
    
    # Afficher quelques exemples
    print("\n📄 Exemples de posts modifiés:")
    for post in random.sample(posts_sans_hashtags, min(5, len(posts_sans_hashtags))):
        print(f"  - {post.contenu_texte[:100]}...")
    
    # Statistiques des hashtags
    print("\n📊 Statistiques des hashtags:")
    from collections import Counter
    import re
    
    all_hashtags = []
    for post in Post.objects.all():
        hashtags = re.findall(r'#(\w+)', post.contenu_texte)
        all_hashtags.extend([tag.lower() for tag in hashtags])
    
    hashtag_counter = Counter(all_hashtags)
    print(f"  Total de hashtags: {len(all_hashtags)}")
    print(f"  Hashtags uniques: {len(hashtag_counter)}")
    print(f"\n  Top 10 hashtags:")
    for tag, count in hashtag_counter.most_common(10):
        print(f"    #{tag}: {count} fois")
    
    print("\n🎉 Migration terminée !")
    print("Vous pouvez maintenant tester le système de recommandation:")
    print("  python test_content_recommendations.py")


if __name__ == '__main__':
    try:
        ajouter_hashtags_aux_posts()
    except KeyboardInterrupt:
        print("\n\n❌ Opération interrompue")
    except Exception as e:
        print(f"\n❌ Erreur: {e}")
        import traceback
        traceback.print_exc()