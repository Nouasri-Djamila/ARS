import { useState, useEffect, useContext } from 'react';
import AuthContext from '../context/AuthContext'; // Ajustez le chemin selon votre structure
import '../Styles/SidePanel.css';

const API_URL = 'http://127.0.0.1:8000/api';

const SidePanel = ({ isActive }) => {
  const { authTokens } = useContext(AuthContext); // Utiliser le contexte d'authentification
  const [friendSuggestions, setFriendSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [algorithm, setAlgorithm] = useState('hybrid'); // jaccard, common_friends, hybrid
  
  useEffect(() => {
    if (authTokens?.access) {
      loadFriendRecommendations();
    }
  }, [algorithm, authTokens?.access]);

  const loadFriendRecommendations = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_URL}/recommendations/friends/?algorithm=${algorithm}&limit=10`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        // Transformer les données pour correspondre au format attendu
        const recommendations = data.recommendations.map(rec => ({
          id: rec.id,
          username: rec.username,
          firstName: rec.first_name,
          lastName: rec.last_name,
          avatar: rec.avatar || rec.username.charAt(0).toUpperCase(),
          mutualFriends: rec.mutual_friends,
          score: rec.score,
          interests: rec.interests,
          added: false,
          pending: false
        }));
        
        setFriendSuggestions(recommendations);
      }
    } catch (err) {
      console.error('Erreur lors du chargement des recommandations:', err);
      
      if (err.message.includes('401')) {
        setError('Vous devez être connecté pour voir les recommandations');
      } else if (err.message.includes('500')) {
        setError('Erreur serveur. Veuillez réessayer plus tard.');
      } else {
        setError('Impossible de charger les recommandations d\'amis');
      }
      
      setFriendSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const sendFriendRequest = async (friendId) => {
    try {
      // Marquer comme en attente immédiatement pour un feedback rapide
      setFriendSuggestions(prevSuggestions => 
        prevSuggestions.map(friend => 
          friend.id === friendId ? { ...friend, pending: true } : friend
        )
      );

      const response = await fetch(`${API_URL}/friends/request/${friendId}/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        // Marquer comme ajouté
        setFriendSuggestions(prevSuggestions => 
          prevSuggestions.map(friend => 
            friend.id === friendId ? { ...friend, added: true, pending: false } : friend
          )
        );
      }
    } catch (err) {
      console.error('Erreur lors de l\'envoi de la demande:', err);
      
      // Réinitialiser l'état en cas d'erreur
      setFriendSuggestions(prevSuggestions => 
        prevSuggestions.map(friend => 
          friend.id === friendId ? { ...friend, pending: false } : friend
        )
      );
      
      // Afficher un message d'erreur à l'utilisateur
      alert('Erreur lors de l\'envoi de la demande d\'ami');
    }
  };

  const toggleFriend = (friendId) => {
    const friend = friendSuggestions.find(f => f.id === friendId);
    
    if (friend && !friend.added && !friend.pending) {
      sendFriendRequest(friendId);
    }
  };
  
  const changeAlgorithm = (newAlgorithm) => {
    setAlgorithm(newAlgorithm);
  };

  const refreshRecommendations = () => {
    loadFriendRecommendations();
  };
  
  return (
    <aside className={`side-panel ${isActive ? 'active' : ''}`}>
      <div className="panel-header">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 1v3m0 16v3M4.22 4.22l2.12 2.12m11.32 11.32l2.12 2.12M1 12h3m16 0h3M4.22 19.78l2.12-2.12m11.32-11.32l2.12-2.12"/>
        </svg>
        <span style={{ marginLeft: '8px' }}>Découvrir</span>
      </div>
      
      <div className="friends-section">
        <div className="section-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
          <span>Amis recommandés</span>
          <button 
            onClick={refreshRecommendations} 
            style={{ 
              marginLeft: 'auto', 
              background: 'none', 
              border: 'none', 
              cursor: 'pointer',
              fontSize: '18px'
            }}
            title="Actualiser"
          >
            🔄
          </button>
        </div>

        {/* Sélecteur d'algorithme */}
        <div style={{ padding: '10px', display: 'flex', gap: '5px', fontSize: '12px', flexWrap: 'wrap' }}>
          <button 
            onClick={() => changeAlgorithm('hybrid')}
            style={{ 
              padding: '5px 10px', 
              background: algorithm === 'hybrid' ? '#4CAF50' : '#ddd',
              color: algorithm === 'hybrid' ? 'white' : 'black',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '11px'
            }}
          >
            Hybride
          </button>
          <button 
            onClick={() => changeAlgorithm('jaccard')}
            style={{ 
              padding: '5px 10px', 
              background: algorithm === 'jaccard' ? '#4CAF50' : '#ddd',
              color: algorithm === 'jaccard' ? 'white' : 'black',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '11px'
            }}
          >
            Intérêts
          </button>
          <button 
            onClick={() => changeAlgorithm('common_friends')}
            style={{ 
              padding: '5px 10px', 
              background: algorithm === 'common_friends' ? '#4CAF50' : '#ddd',
              color: algorithm === 'common_friends' ? 'white' : 'black',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '11px'
            }}
          >
            Amis communs
          </button>
        </div>

        {/* État de chargement */}
        {loading && (
          <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
            Chargement...
          </div>
        )}

        {/* Erreur */}
        {error && !loading && (
          <div style={{ padding: '20px', textAlign: 'center', color: '#d32f2f', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {/* Liste des amis recommandés */}
        {!loading && !error && friendSuggestions.length === 0 && (
          <div style={{ padding: '20px', textAlign: 'center', color: '#666', fontSize: '14px' }}>
            Aucune recommandation disponible pour le moment.
          </div>
        )}

        {!loading && !error && friendSuggestions.map(friend => (
          <div key={friend.id} className="friend-card">
            <div className="friend-avatar">
              {typeof friend.avatar === 'string' && friend.avatar.startsWith('http') ? (
                <img src={friend.avatar} alt={friend.username} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                friend.avatar
              )}
            </div>
            <div className="friend-info">
              <div className="friend-name">
                
                {friend.firstName && friend.lastName && (
                  <span style={{ fontSize: '15px', color: '#ffffffff', display: 'block' }}>
                    {friend.firstName} {friend.lastName}
                  </span>
                )}
              </div>
              <div className="friend-mutual">
                {friend.mutualFriends} {friend.mutualFriends > 1 ? 'amis en commun' : 'ami en commun'}
              </div>
              {friend.interests && friend.interests.length > 0 && (
                <div style={{ fontSize: '11px', color: '#888', marginTop: '3px' }}>
                  {friend.interests.join(', ')}
                </div>
              )}
            </div>
            <button 
              className={`friend-action ${friend.added ? 'added' : ''} ${friend.pending ? 'pending' : ''}`}
              onClick={() => toggleFriend(friend.id)}
              disabled={friend.added || friend.pending}
            >
              {friend.pending ? '⏳' : friend.added ? '✓ Ajouté' : 'Ajouter'}
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
};

export default SidePanel;