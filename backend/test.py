import psycopg2
import sqlite3
import pandas as pd

# ============================================
# ÉTAPE 1 : Configuration de la connexion PostgreSQL
# ============================================
# Remplacez ces valeurs par vos informations
POSTGRES_CONFIG = {
    'host': 'localhost',
    'database': 'ARS',  # Nom de votre base
    'user': 'postgres',  # Votre utilisateur
    'password': 'MAMA2003'  # Votre mot de passe
}

# Nom du fichier SQLite de sortie
SQLITE_FILE = 'ma_base.db'

# ============================================
# ÉTAPE 2 : Connexion aux bases de données
# ============================================
print("📡 Connexion à PostgreSQL...")
pg_conn = psycopg2.connect(**POSTGRES_CONFIG)
pg_cursor = pg_conn.cursor()

print("📁 Création de la base SQLite...")
sqlite_conn = sqlite3.connect(SQLITE_FILE)

# ============================================
# ÉTAPE 3 : Récupérer la liste des tables
# ============================================
pg_cursor.execute("""
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
""")
tables = [row[0] for row in pg_cursor.fetchall()]

print(f"✅ {len(tables)} tables trouvées : {tables}\n")

# ============================================
# ÉTAPE 4 : Copier chaque table
# ============================================
for table in tables:
    print(f"⏳ Copie de la table '{table}'...")
    
    try:
        # Lire la table depuis PostgreSQL avec pandas
        query = f"SELECT * FROM {table}"
        df = pd.read_sql(query, pg_conn)
        
        # Écrire dans SQLite
        df.to_sql(table, sqlite_conn, if_exists='replace', index=False)
        
        print(f"   ✅ {len(df)} lignes copiées\n")
    
    except Exception as e:
        print(f"   ❌ Erreur : {e}\n")

# ============================================
# ÉTAPE 5 : Fermeture des connexions
# ============================================
pg_conn.close()
sqlite_conn.close()

print("=" * 50)
print(f"🎉 CONVERSION TERMINÉE !")
print(f"📦 Fichier créé : {SQLITE_FILE}")
print("=" * 50)
print("\n📌 Les autres groupes peuvent maintenant utiliser ce fichier avec :")
print("""
import sqlite3
import pandas as pd

conn = sqlite3.connect('ma_base.db')
data = pd.read_sql_query("SELECT * FROM nom_table", conn)
print(data.head())
""")