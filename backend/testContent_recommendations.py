# test_content_recommendations.py
# À placer au même niveau que manage.py
# Exécuter avec: python test_content_recommendations.py

import os
import django
import sys

# Configuration Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import User, Post
from api.algorithms.content_recommendation import recommender
import json
from collections import Counter


def afficher_post_details(post, score=None):
    """Affiche les détails d'un post recommandé"""
    tags = recommender._extract_tags_from_content(post.contenu_texte)
    
    print(f"   📄 Post #{post.id} par {post.auteur.get_full_name()}")
    print(f"      Contenu: {post.contenu_texte[:80]}{'...' if len(post.contenu_texte) > 80 else ''}")
    print(f"      Tags: {', '.join(tags) if tags else 'Aucun'}")
    print(f"      ❤️  {post.nombre_likes} likes")
    if score is not None:
        print(f"      Score: {score:.3f}")
    print()


def test_simple():
    """Test simple avec le premier utilisateur"""
    print("\n🧪 TEST SIMPLE - Premier utilisateur\n")
    print("="*70)
    
    # Prendre le premier utilisateur
    user = User.objects.first()
    
    if not user:
        print("❌ Aucun utilisateur dans la base de données")
        return
    
    print(f"👤 Utilisateur: {user.get_full_name()} ({user.email})")
    print(f"🎯 Centres d'intérêt déclarés: {', '.join(user.centres_interet) if user.centres_interet else 'Aucun'}")
    
    # Calculer le profil
    profile = recommender.compute_user_profile(user)
    if profile:
        print(f"\n📊 Profil d'intérêts calculé:")
        for tag, score in sorted(profile.items(), key=lambda x: x[1], reverse=True)[:5]:
            print(f"   - {tag}: {score:.2%}")
    
    # Générer des recommandations
    print(f"\n🎯 TOP 5 RECOMMANDATIONS:\n")
    recommendations = recommender.recommend_posts(user, max_recommendations=5)
    
    if not recommendations:
        print("   ❌ Aucune recommandation disponible")
    else:
        for i, post in enumerate(recommendations, 1):
            print(f"{i}.")
            afficher_post_details(post)
    
    # Évaluer la pertinence
    relevance = recommender.evaluate_recommendations(user, recommendations)
    print(f"📈 Score de pertinence: {relevance*100:.1f}%")
    print("="*70)


def test_profil_utilisateur():
    """Teste le calcul du profil pour plusieurs utilisateurs"""
    print("\n🧪 TEST DES PROFILS UTILISATEURS\n")
    print("="*70)
    
    users = User.objects.all()[:5]
    
    for user in users:
        print(f"\n👤 {user.get_full_name()}")
        print("-" * 70)
        
        # Centres d'intérêt déclarés
        if user.centres_interet:
            print(f"🎯 Intérêts déclarés: {', '.join(user.centres_interet)}")
        
        # Posts likés
        liked_posts_count = Post.objects.filter(likes__contains=[user.id]).count()
        print(f"❤️  Posts likés: {liked_posts_count}")
        
        # Profil calculé
        profile = recommender.compute_user_profile(user)
        if profile:
            print(f"📊 Top 5 intérêts calculés:")
            for tag, score in sorted(profile.items(), key=lambda x: x[1], reverse=True)[:5]:
                print(f"   {tag}: {score:.2%}")
        else:
            print("   ⚠️  Aucun profil calculé")
        
        print()


def test_recommandations_detaillees():
    """Test détaillé des recommandations pour un utilisateur"""
    print("\n🧪 TEST DÉTAILLÉ DES RECOMMANDATIONS\n")
    print("="*70)
    
    # Prendre un utilisateur au hasard
    user = User.objects.order_by('?').first()
    
    if not user:
        print("❌ Aucun utilisateur dans la base de données")
        return
    
    print(f"👤 Utilisateur: {user.get_full_name()}\n")
    
    # Profil de l'utilisateur
    profile = recommender.compute_user_profile(user)
    print("📊 Profil d'intérêts:")
    if profile:
        for tag, score in sorted(profile.items(), key=lambda x: x[1], reverse=True):
            print(f"   {tag}: {score:.2%}")
    else:
        print("   ⚠️  Pas de profil")
    
    # Posts non vus
    unseen_posts = recommender.get_unseen_posts(user)
    print(f"\n📚 Posts disponibles (non vus): {unseen_posts.count()}")
    
    # Recommandations
    print(f"\n🎯 TOP 10 RECOMMANDATIONS:\n")
    recommendations = recommender.recommend_posts(user, max_recommendations=10)
    
    if not recommendations:
        print("   ❌ Aucune recommandation")
    else:
        for i, post in enumerate(recommendations, 1):
            print(f"{i}.")
            afficher_post_details(post)
    
    # Évaluation
    relevance = recommender.evaluate_recommendations(user, recommendations)
    print(f"\n📈 Score de pertinence: {relevance*100:.1f}%")
    
    # Distribution des tags dans les recommandations
    if recommendations:
        all_tags = []
        for post in recommendations:
            all_tags.extend(recommender._extract_tags_from_content(post.contenu_texte))
        
        if all_tags:
            tag_counter = Counter(all_tags)
            print(f"\n📊 Distribution des tags recommandés:")
            for tag, count in tag_counter.most_common(10):
                print(f"   {tag}: {count} fois")
    
    print("="*70)


def test_posts_populaires():
    """Teste le système de posts populaires"""
    print("\n🧪 TEST DES POSTS POPULAIRES\n")
    print("="*70)
    
    user = User.objects.first()
    if not user:
        print("❌ Aucun utilisateur")
        return
    
    print(f"👤 Utilisateur: {user.get_full_name()}\n")
    print(f"🔥 TOP 10 POSTS POPULAIRES:\n")
    
    popular = recommender.get_popular_posts(user, limit=10)
    
    if not popular:
        print("   ❌ Aucun post populaire")
    else:
        for i, post in enumerate(popular, 1):
            print(f"{i}.")
            afficher_post_details(post)
    
    print("="*70)


def test_comparaison_utilisateurs():
    """Compare les recommandations pour plusieurs utilisateurs"""
    print("\n🧪 TEST COMPARATIF - 3 UTILISATEURS\n")
    print("="*70)
    
    users = User.objects.all()[:3]
    
    for user in users:
        print(f"\n👤 {user.get_full_name()}")
        print("-" * 70)
        
        # Profil
        profile = recommender.compute_user_profile(user)
        if profile:
            top_interests = sorted(profile.items(), key=lambda x: x[1], reverse=True)[:3]
            print(f"🎯 Top 3 intérêts: {', '.join([f'{t}({s:.0%})' for t, s in top_interests])}")
        
        # Recommandations
        recommendations = recommender.recommend_posts(user, max_recommendations=5)
        print(f"📊 Nombre de recommandations: {len(recommendations)}")
        
        if recommendations:
            print(f"🎯 Top 3 recommandations:")
            for i, post in enumerate(recommendations[:3], 1):
                tags = recommender._extract_tags_from_content(post.contenu_texte)
                print(f"   {i}. Post #{post.id} - Tags: {', '.join(tags) if tags else 'Aucun'}")
            
            # Pertinence
            relevance = recommender.evaluate_recommendations(user, recommendations)
            print(f"📈 Pertinence: {relevance*100:.1f}%")
        
        print()


def statistiques_recommandations():
    """Affiche des statistiques globales"""
    print("\n📊 STATISTIQUES DU SYSTÈME DE RECOMMANDATION\n")
    print("="*70)
    
    # Statistiques générales
    total_users = User.objects.count()
    total_posts = Post.objects.count()
    
    print(f"👥 Utilisateurs: {total_users}")
    print(f"📄 Posts: {total_posts}")
    
    # Posts avec hashtags
    posts_with_tags = 0
    all_tags = []
    for post in Post.objects.all():
        tags = recommender._extract_tags_from_content(post.contenu_texte)
        if tags:
            posts_with_tags += 1
            all_tags.extend(tags)
    
    print(f"📋 Posts avec hashtags: {posts_with_tags} ({posts_with_tags/total_posts*100:.1f}%)")
    
    # Tags les plus populaires
    if all_tags:
        tag_counter = Counter(all_tags)
        print(f"\n🏆 TOP 10 HASHTAGS POPULAIRES:")
        for i, (tag, count) in enumerate(tag_counter.most_common(10), 1):
            print(f"   {i}. #{tag}: {count} fois")
    
    # Statistiques des likes
    total_likes = sum(Post.objects.values_list('nombre_likes', flat=True))
    avg_likes = total_likes / total_posts if total_posts > 0 else 0
    print(f"\n❤️  Total de likes: {total_likes}")
    print(f"📈 Moyenne de likes par post: {avg_likes:.1f}")
    
    # Test de recommandations sur échantillon
    print(f"\n{'='*70}")
    print("🎯 QUALITÉ DES RECOMMANDATIONS (échantillon de 5 utilisateurs)")
    print("="*70)
    
    test_users = User.objects.order_by('?')[:5]
    relevance_scores = []
    
    for user in test_users:
        recommendations = recommender.recommend_posts(user, max_recommendations=10)
        relevance = recommender.evaluate_recommendations(user, recommendations)
        relevance_scores.append(relevance)
        
        profile = recommender.compute_user_profile(user)
        nb_interests = len(profile) if profile else 0
        
        print(f"\n{user.get_full_name()}:")
        print(f"   Intérêts dans le profil: {nb_interests}")
        print(f"   Recommandations générées: {len(recommendations)}")
        print(f"   Pertinence: {relevance*100:.1f}%")
    
    if relevance_scores:
        avg_relevance = sum(relevance_scores) / len(relevance_scores)
        print(f"\n📊 Pertinence moyenne: {avg_relevance*100:.1f}%")
    
    print("="*70)


def test_interactif():
    """Mode interactif pour tester avec un utilisateur spécifique"""
    print("\n🧪 TEST INTERACTIF\n")
    print("="*70)
    
    # Afficher les utilisateurs disponibles
    users = User.objects.all()[:10]
    
    print("Utilisateurs disponibles:")
    print("-" * 70)
    for i, user in enumerate(users, 1):
        interests_str = ', '.join(user.centres_interet[:3]) if user.centres_interet else 'Aucun'
        print(f"{i}. {user.get_full_name()} ({user.email})")
        print(f"   ID: {user.id} | Intérêts: {interests_str}")
    print()
    
    try:
        choix = int(input("Choisissez un numéro d'utilisateur (1-10): "))
        if 1 <= choix <= len(users):
            user = users[choix - 1]
            
            print(f"\n👤 Utilisateur sélectionné: {user.get_full_name()}\n")
            
            # Menu des options
            print("Options disponibles:")
            print("1. Voir le profil d'intérêts")
            print("2. Obtenir des recommandations (5)")
            print("3. Obtenir des recommandations (10)")
            print("4. Obtenir des recommandations (20)")
            print("5. Voir les posts populaires")
            print("6. Tout afficher")
            
            option = int(input("\nChoisissez une option (1-6): "))
            
            if option == 1:
                profile = recommender.compute_user_profile(user)
                print(f"\n📊 Profil d'intérêts de {user.get_full_name()}:")
                if profile:
                    for tag, score in sorted(profile.items(), key=lambda x: x[1], reverse=True):
                        print(f"   {tag}: {score:.2%}")
                else:
                    print("   ⚠️  Aucun profil calculé")
            
            elif option in [2, 3, 4]:
                limits = {2: 5, 3: 10, 4: 20}
                limit = limits[option]
                
                print(f"\n🎯 TOP {limit} RECOMMANDATIONS:\n")
                recommendations = recommender.recommend_posts(user, max_recommendations=limit)
                
                if not recommendations:
                    print("   ❌ Aucune recommandation")
                else:
                    for i, post in enumerate(recommendations, 1):
                        print(f"{i}.")
                        afficher_post_details(post)
                    
                    relevance = recommender.evaluate_recommendations(user, recommendations)
                    print(f"\n📈 Score de pertinence: {relevance*100:.1f}%")
            
            elif option == 5:
                print(f"\n🔥 POSTS POPULAIRES:\n")
                popular = recommender.get_popular_posts(user, limit=10)
                
                if not popular:
                    print("   ❌ Aucun post populaire")
                else:
                    for i, post in enumerate(popular, 1):
                        print(f"{i}.")
                        afficher_post_details(post)
            
            elif option == 6:
                # Tout afficher
                print(f"\n📊 PROFIL COMPLET DE {user.get_full_name()}")
                print("="*70)
                
                profile = recommender.compute_user_profile(user)
                if profile:
                    print(f"\n🎯 Profil d'intérêts:")
                    for tag, score in sorted(profile.items(), key=lambda x: x[1], reverse=True):
                        print(f"   {tag}: {score:.2%}")
                
                print(f"\n🎯 TOP 10 RECOMMANDATIONS:\n")
                recommendations = recommender.recommend_posts(user, max_recommendations=10)
                for i, post in enumerate(recommendations, 1):
                    print(f"{i}.")
                    afficher_post_details(post)
                
                if recommendations:
                    relevance = recommender.evaluate_recommendations(user, recommendations)
                    print(f"\n📈 Score de pertinence: {relevance*100:.1f}%")
                
                print(f"\n🔥 POSTS POPULAIRES:\n")
                popular = recommender.get_popular_posts(user, limit=5)
                for i, post in enumerate(popular, 1):
                    print(f"{i}.")
                    afficher_post_details(post)
                
                print("="*70)
            
            else:
                print("❌ Option invalide")
        else:
            print("❌ Choix invalide")
    
    except (ValueError, KeyboardInterrupt):
        print("\n❌ Test annulé")


def menu_principal():
    """Menu principal pour choisir le type de test"""
    print("\n" + "="*70)
    print(" 🎯 SYSTÈME DE TEST DES RECOMMANDATIONS DE CONTENU")
    print("="*70)
    print("\nChoisissez un type de test:")
    print("\n1. Test simple (rapide)")
    print("2. Test des profils utilisateurs")
    print("3. Test détaillé des recommandations")
    print("4. Test des posts populaires")
    print("5. Comparaison entre utilisateurs")
    print("6. Statistiques globales")
    print("7. Mode interactif (choisir l'utilisateur)")
    print("8. Tout tester (complet)")
    print("0. Quitter")
    print()
    
    try:
        choix = input("Votre choix (0-8): ").strip()
        
        if choix == '1':
            test_simple()
        elif choix == '2':
            test_profil_utilisateur()
        elif choix == '3':
            test_recommandations_detaillees()
        elif choix == '4':
            test_posts_populaires()
        elif choix == '5':
            test_comparaison_utilisateurs()
        elif choix == '6':
            statistiques_recommandations()
        elif choix == '7':
            test_interactif()
        elif choix == '8':
            print("\n🚀 LANCEMENT DE TOUS LES TESTS...\n")
            test_simple()
            input("\n⏸  Appuyez sur Entrée pour continuer...")
            test_profil_utilisateur()
            input("\n⏸  Appuyez sur Entrée pour continuer...")
            test_recommandations_detaillees()
            input("\n⏸  Appuyez sur Entrée pour continuer...")
            test_posts_populaires()
            input("\n⏸  Appuyez sur Entrée pour continuer...")
            test_comparaison_utilisateurs()
            input("\n⏸  Appuyez sur Entrée pour continuer...")
            statistiques_recommandations()
        elif choix == '0':
            print("\n👋 Au revoir!")
            sys.exit(0)
        else:
            print("\n❌ Choix invalide")
        
        # Relancer le menu
        input("\n⏸  Appuyez sur Entrée pour retourner au menu...")
        menu_principal()
        
    except KeyboardInterrupt:
        print("\n\n👋 Au revoir!")
        sys.exit(0)


if __name__ == '__main__':
    # Vérifier que les modèles sont bien importés
    try:
        test_user = User.objects.first()
        if not test_user:
            print("\n⚠️  ATTENTION: Aucun utilisateur dans la base de données!")
            print("   Créez des utilisateurs et des posts avant de lancer les tests.\n")
            sys.exit(1)
        
        menu_principal()
    
    except Exception as e:
        print(f"\n❌ ERREUR: {e}")
        print("\nAssurez-vous que:")
        print("1. Le fichier content_recommender_django.py est bien dans api/recommender/")
        print("2. Les modèles User et Post sont correctement définis")
        print("3. La base de données contient des données")
        sys.exit(1)