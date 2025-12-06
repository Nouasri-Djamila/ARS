# test_recommendations.py
# À placer au même niveau que manage.py
# Exécuter avec: python test_recommendations.py

import os
import django
import sys

# Configuration Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import User
from api.algorithms.friend_recommendation import (
    FriendRecommendation, 
    comparer_algorithmes, 
    afficher_recommandations
)
import json


def test_simple():
    """Test simple avec le premier utilisateur"""
    print("\n🧪 TEST SIMPLE - Premier utilisateur\n")
    
    # Prendre le premier utilisateur
    user = User.objects.first()
    
    if not user:
        print("❌ Aucun utilisateur dans la base de données")
        return
    
    print(f"👤 Utilisateur de test: {user.get_full_name()} ({user.email})")
    print(f"🎯 Centres d'intérêt: {', '.join(user.centres_interet)}")
    
    # Créer le recommandeur
    recommender = FriendRecommendation(user)
    print(f"👥 Nombre d'amis: {len(recommender.amis_ids)}\n")
    
    # Tester l'algorithme hybride
    afficher_recommandations(user.id, algorithme='hybride', top_n=5)


def test_tous_algorithmes():
    """Test de tous les algorithmes pour un utilisateur"""
    print("\n🧪 TEST COMPARATIF - Tous les algorithmes\n")
    
    # Prendre un utilisateur au hasard
    user = User.objects.order_by('?').first()
    
    if not user:
        print("❌ Aucun utilisateur dans la base de données")
        return
    
    print(f"👤 Utilisateur de test: {user.get_full_name()}\n")
    
    # Comparer tous les algorithmes
    resultats = comparer_algorithmes(user.id, top_n=5)
    
    print(f"{'='*70}")
    print(f"COMPARAISON DES ALGORITHMES")
    print(f"{'='*70}\n")
    
    for algo_name, recs in resultats['algorithmes'].items():
        print(f"\n📊 Algorithme: {algo_name.upper()}")
        print("-" * 70)
        
        if isinstance(recs, str):
            print(f"   {recs}")
        elif not recs:
            print("   ❌ Aucune recommandation")
        else:
            for i, rec in enumerate(recs, 1):
                print(f"   {i}. {rec['nom']} - Score: {rec['score']}")
                print(f"      Raison: {rec['raison']}")
        print()


def test_algorithme_specifique(algorithme='hybride'):
    """Test d'un algorithme spécifique pour plusieurs utilisateurs"""
    print(f"\n🧪 TEST ALGORITHME: {algorithme.upper()}\n")
    
    # Tester avec 3 utilisateurs différents
    users = User.objects.all()[:3]
    
    for user in users:
        print(f"\n{'='*70}")
        afficher_recommandations(user.id, algorithme=algorithme, top_n=3)


def test_interactif():
    """Mode interactif pour tester avec un utilisateur spécifique"""
    print("\n🧪 TEST INTERACTIF\n")
    
    # Afficher les 10 premiers utilisateurs
    users = User.objects.all()[:10]
    
    print("Utilisateurs disponibles:")
    print("-" * 70)
    for i, user in enumerate(users, 1):
        print(f"{i}. {user.get_full_name()} ({user.email})")
        print(f"   ID: {user.id} | Centres d'intérêt: {', '.join(user.centres_interet[:3])}")
    print()
    
    try:
        choix = int(input("Choisissez un numéro d'utilisateur (1-10): "))
        if 1 <= choix <= len(users):
            user = users[choix - 1]
            
            print("\nAlgorithmes disponibles:")
            print("1. Amis communs")
            print("2. Centres d'intérêt")
            print("3. Activité sociale")
            print("4. Hybride (recommandé)")
            
            algo_choix = int(input("\nChoisissez un algorithme (1-4): "))
            algorithmes = ['amis_communs', 'interets', 'activite', 'hybride']
            
            if 1 <= algo_choix <= 4:
                algo = algorithmes[algo_choix - 1]
                afficher_recommandations(user.id, algorithme=algo, top_n=10)
            else:
                print("❌ Choix invalide")
        else:
            print("❌ Choix invalide")
    except (ValueError, KeyboardInterrupt):
        print("\n❌ Test annulé")


def statistiques_recommandations():
    """Affiche des statistiques sur les recommandations"""
    print("\n📊 STATISTIQUES DES RECOMMANDATIONS\n")
    print("="*70)
    
    # Nombre total d'utilisateurs
    total_users = User.objects.count()
    print(f"👥 Nombre total d'utilisateurs: {total_users}")
    
    # Statistiques sur les amitiés
    from api.models import Friendship
    total_friendships = Friendship.objects.filter(statut='accepted').count()
    print(f"🤝 Relations d'amitié acceptées: {total_friendships}")
    
    # Moyenne d'amis par utilisateur
    if total_users > 0:
        avg_friends = total_friendships * 2 / total_users  # *2 car chaque amitié compte pour 2
        print(f"📈 Moyenne d'amis par utilisateur: {avg_friends:.1f}")
    
    # Tester les recommandations pour 5 utilisateurs aléatoires
    print(f"\n{'='*70}")
    print("🎯 Test des algorithmes sur 5 utilisateurs aléatoires:")
    print("="*70)
    
    users_test = User.objects.order_by('?')[:5]
    
    for user in users_test:
        recommender = FriendRecommendation(user)
        
        # Compter les recommandations par algorithme
        nb_recs = {}
        for algo in ['amis_communs', 'interets', 'activite', 'hybride']:
            recs = recommender.recommander(algorithme=algo, top_n=100)
            nb_recs[algo] = len(recs)
        
        print(f"\n{user.get_full_name()}:")
        print(f"   Amis actuels: {len(recommender.amis_ids)}")
        print(f"   Recommandations par algorithme:")
        for algo, nb in nb_recs.items():
            print(f"      - {algo}: {nb}")


def menu_principal():
    """Menu principal pour choisir le type de test"""
    print("\n" + "="*70)
    print(" 🎯 SYSTÈME DE TEST DES RECOMMANDATIONS D'AMIS")
    print("="*70)
    print("\nChoisissez un type de test:")
    print("\n1. Test simple (rapide)")
    print("2. Comparer tous les algorithmes")
    print("3. Test d'un algorithme spécifique")
    print("4. Mode interactif (choisir l'utilisateur)")
    print("5. Statistiques des recommandations")
    print("6. Tout tester (complet)")
    print("0. Quitter")
    print()
    
    try:
        choix = input("Votre choix (0-6): ").strip()
        
        if choix == '1':
            test_simple()
        elif choix == '2':
            test_tous_algorithmes()
        elif choix == '3':
            print("\n1. amis_communs")
            print("2. interets")
            print("3. activite")
            print("4. hybride")
            algo_choix = input("\nAlgorithme (1-4): ").strip()
            algos = ['amis_communs', 'interets', 'activite', 'hybride']
            if algo_choix in ['1', '2', '3', '4']:
                test_algorithme_specifique(algos[int(algo_choix)-1])
            else:
                print("❌ Choix invalide")
        elif choix == '4':
            test_interactif()
        elif choix == '5':
            statistiques_recommandations()
        elif choix == '6':
            print("\n🚀 LANCEMENT DE TOUS LES TESTS...\n")
            test_simple()
            input("\n⏸  Appuyez sur Entrée pour continuer...")
            test_tous_algorithmes()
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
    menu_principal()