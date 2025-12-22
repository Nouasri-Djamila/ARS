# test_friend_recommendations.py
# Exécuter avec: python test_friend_recommendations.py

import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import User
from api.algorithms.friend_recommendation import friend_recommender


def test_simple():
    """Test simple avec le premier utilisateur"""
    print("\n🧪 TEST SIMPLE - Recommandation d'amis\n")
    print("="*70)
    
    user = User.objects.first()
    if not user:
        print("❌ Aucun utilisateur")
        return
    
    print(f"👤 Utilisateur: {user.get_full_name()}")
    print(f"🎯 Intérêts: {', '.join(user.centres_interet) if user.centres_interet else 'Aucun'}")
    
    # Amis actuels
    friends = friend_recommender.get_user_friends(user)
    print(f"👥 Nombre d'amis: {len(friends)}")
    
    # Recommandations
    print(f"\n🎯 TOP 5 RECOMMANDATIONS (Jaccard):\n")
    recs = friend_recommender.recommend_jaccard(user, 5)
    
    for i, (user_id, score) in enumerate(recs, 1):
        rec_user = User.objects.get(id=user_id)
        print(f"{i}. {rec_user.get_full_name()} - Score: {score:.3f}")
        print(f"   Intérêts: {', '.join(rec_user.centres_interet[:3]) if rec_user.centres_interet else 'Aucun'}")
    
    print("="*70)


def test_algorithmes():
    """Test des 3 algorithmes"""
    print("\n🧪 TEST DES ALGORITHMES\n")
    print("="*70)
    
    user = User.objects.order_by('?').first()
    print(f"👤 Utilisateur: {user.get_full_name()}\n")
    
    algorithms = {
        'jaccard': 'Similarité d\'intérêts',
        'common_friends': 'Amis en commun',
        'hybrid': 'Hybride'
    }
    
    for algo, name in algorithms.items():
        print(f"\n📊 {name.upper()}")
        print("-" * 70)
        
        recs = friend_recommender.recommend(user, algorithm=algo, limit=5)
        
        if not recs:
            print("   ❌ Aucune recommandation")
        else:
            for i, (user_id, score) in enumerate(recs, 1):
                rec_user = User.objects.get(id=user_id)
                print(f"{i}. {rec_user.get_full_name()} - Score: {score:.3f}")


def test_statistiques():
    """Statistiques globales"""
    print("\n📊 STATISTIQUES\n")
    print("="*70)
    
    from api.models import Friendship
    
    total_users = User.objects.count()
    total_friendships = Friendship.objects.filter(statut='accepted').count()
    
    print(f"👥 Utilisateurs: {total_users}")
    print(f"🤝 Amitiés: {total_friendships}")
    print(f"📈 Moyenne: {total_friendships * 2 / total_users:.1f} amis/utilisateur")
    
    # Test sur échantillon
    print(f"\n🎯 Test sur 5 utilisateurs:")
    
    for user in User.objects.order_by('?')[:5]:
        recs = friend_recommender.recommend_hybrid(user, 10)
        friends = friend_recommender.get_user_friends(user)
        
        print(f"\n{user.get_full_name()}:")
        print(f"   Amis: {len(friends)}")
        print(f"   Recommandations: {len(recs)}")
    
    print("="*70)


def menu():
    """Menu principal"""
    print("\n" + "="*70)
    print(" 🎯 TEST - RECOMMANDATION D'AMIS")
    print("="*70)
    print("\n1. Test simple")
    print("2. Test des algorithmes")
    print("3. Statistiques")
    print("0. Quitter")
    
    choix = input("\nChoix: ").strip()
    
    if choix == '1':
        test_simple()
    elif choix == '2':
        test_algorithmes()
    elif choix == '3':
        test_statistiques()
    elif choix == '0':
        return
    else:
        print("❌ Choix invalide")
    
    input("\n⏸  Entrée pour continuer...")
    menu()


if __name__ == '__main__':
    try:
        menu()
    except KeyboardInterrupt:
        print("\n\n👋 Au revoir!")