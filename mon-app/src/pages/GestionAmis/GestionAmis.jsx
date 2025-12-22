// src/pages/Friends/Friends.jsx
import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext.jsx';
import Navbar from '../../components/Navbar.jsx';
import './GestionAmis.css';
import Swal from 'sweetalert2';

const API_URL = 'http://127.0.0.1:8000/api';

const Friends = () => {
  const { authTokens, logoutUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [currentTheme, setCurrentTheme] = useState('dark');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchModalQuery, setSearchModalQuery] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  // ==================== RÉCUPÉRER LES DONNÉES ====================
  useEffect(() => {
    if (authTokens?.access) {
      fetchCurrentUser();
      fetchFriends();
      fetchFriendRequests();
      fetchSuggestions();
    }
    
    const savedTheme = localStorage.getItem('nebula-theme') || 'dark';
    setCurrentTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, [authTokens?.access]);

  const fetchCurrentUser = async () => {
    try {
      const response = await fetch(`${API_URL}/user/profile/`, {
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data);
      }
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  // ✅ CORRECTION: Récupérer uniquement les VRAIS amis
const fetchFriends = async () => {
  try {
    setLoading(true);
    const response = await fetch(`${API_URL}/friends/`, {
      headers: {
        'Authorization': `Bearer ${authTokens?.access}`
      }
    });

    if (!response.ok) {
      throw new Error(`Erreur API: ${response.status}`);
    }

    let data = await response.json();
    
    // ✅ AJOUT: Gérer les deux formats possibles
    if (Array.isArray(data)) {
      setFriends(data);
    } else if (data.results && Array.isArray(data.results)) {
      setFriends(data.results);
    } else {
      console.error('Format inattendu:', data);
      setFriends([]);
    }
  } catch (err) {
    console.error('Erreur:', err);
    setFriends([]);
  } finally {
    setLoading(false);
  }
};

  const fetchFriendRequests = async () => {
    try {
      const response = await fetch(`${API_URL}/friends/requests/pending/`, {
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`
        }
      });

      if (response.ok) {
        let data = await response.json();
        
        let requests = [];
        
        if (Array.isArray(data)) {
          requests = data;
        } else if (data.results && Array.isArray(data.results)) {
          requests = data.results;
        } else {
          console.error('Format de données inattendu:', data);
          setFriendRequests([]);
          return;
        }
        
        if (requests.length === 0) {
          setFriendRequests([]);
          return;
        }
        
        const formattedRequests = requests.map(request => ({
          id: request.id,
          friendshipId: request.id,
          userId: request.demandeur?.id,
          prenom: request.demandeur?.prenom || 'Utilisateur',
          nom: request.demandeur?.nom || '',
          bio: request.demandeur?.bio || '',
          photo_profil: request.demandeur?.photo_profil || null
        }));
        
        setFriendRequests(formattedRequests);
      } else {
        setFriendRequests([]);
      }
    } catch (err) {
      console.error('Erreur:', err);
      setFriendRequests([]);
    }
  };

  // ✅ NOUVEAU: Récupérer les suggestions (utilisateurs qui ne sont PAS amis)
  const fetchSuggestions = async () => {
    try {
      const response = await fetch(`${API_URL}/recommendations/friends/?algorithm=hybrid&limit=10`, {
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.success && data.recommendations) {
          setSuggestions(data.recommendations.map(rec => ({
            id: rec.id,
            prenom: rec.first_name,
            nom: rec.last_name,
            bio: rec.interests?.join(', ') || 'Nouvel utilisateur',
            mutualFriends: rec.mutual_friends || 0,
            requestSent: false
          })));
        }
      }
    } catch (err) {
      console.error('Erreur:', err);
      setSuggestions([]);
    }
  };

  // ==================== GESTION DES AMIS ====================
  const handleRemoveFriend = async (friendId, friendName) => {
    const result = await Swal.fire({
      title: 'Supprimer cet ami ?',
      text: `Voulez-vous vraiment retirer ${friendName} de vos amis ?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#e94560'
    });

    if (result.isConfirmed) {
      try {
        const response = await fetch(`${API_URL}/friends/remove/${friendId}/`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${authTokens?.access}`
          }
        });

        if (response.ok) {
          setFriends(friends.filter(f => f.id !== friendId));
          Swal.fire({
            title: 'Ami supprimé',
            icon: 'success',
            toast: true,
            timer: 2000,
            position: 'top-right'
          });
        }
      } catch (err) {
        console.error('Erreur:', err);
        Swal.fire({
          title: 'Erreur',
          text: 'Impossible de supprimer cet ami',
          icon: 'error'
        });
      }
    }
  };

  const handleAcceptRequest = async (request) => {
    try {
      const response = await fetch(`${API_URL}/friends/accept/${request.friendshipId}/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setFriendRequests(friendRequests.filter(r => r.id !== request.id));
        fetchFriends();
        
        Swal.fire({
          title: `${request.prenom} ${request.nom} ajouté à vos amis !`,
          icon: 'success',
          toast: true,
          timer: 2000,
          position: 'top-right'
        });
      } else {
        throw new Error('Erreur lors de l\'acceptation');
      }
    } catch (err) {
      console.error('Erreur:', err);
      Swal.fire({
        title: 'Erreur',
        text: 'Impossible d\'accepter la demande',
        icon: 'error'
      });
    }
  };

  const handleDeclineRequest = async (request) => {
    try {
      const response = await fetch(`${API_URL}/friends/reject/${request.friendshipId}/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setFriendRequests(friendRequests.filter(r => r.id !== request.id));
        
        Swal.fire({
          title: 'Demande refusée',
          icon: 'info',
          toast: true,
          timer: 2000,
          position: 'top-right'
        });
      } else {
        throw new Error('Erreur lors du refus');
      }
    } catch (err) {
      console.error('Erreur:', err);
      Swal.fire({
        title: 'Erreur',
        text: 'Impossible de refuser la demande',
        icon: 'error'
      });
    }
  };

  const handleSendRequest = async (suggestionId, suggestionName) => {
    try {
      const response = await fetch(`${API_URL}/friends/request/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          to_user: suggestionId
        })
      });

      if (response.ok) {
        setSuggestions(suggestions.map(s =>
          s.id === suggestionId ? { ...s, requestSent: true } : s
        ));

        Swal.fire({
          title: `Demande envoyée à ${suggestionName}`,
          icon: 'success',
          toast: true,
          timer: 2000,
          position: 'top-right'
        });
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Erreur');
      }
    } catch (err) {
      console.error('Erreur:', err);
      Swal.fire({
        title: 'Erreur',
        text: err.message || 'Impossible d\'envoyer la demande',
        icon: 'error'
      });
    }
  };

  // ✅ NOUVEAU: Gérer le clic sur "Message"
  const handleSendMessage = async (friendId, friendName) => {
    try {
      // Créer ou récupérer la conversation avec cet ami
      const response = await fetch(`${API_URL}/conversations/get-or-create/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: friendId
        })
      });

      if (response.ok) {
        const conversation = await response.json();
        
        // Rediriger vers la page Messages
        navigate('/messages', { 
          state: { 
            conversationId: conversation.id,
            userName: friendName
          } 
        });
      } else {
        throw new Error('Erreur lors de la création de la conversation');
      }
    } catch (err) {
      console.error('Erreur:', err);
      Swal.fire({
        title: 'Erreur',
        text: 'Impossible d\'ouvrir la conversation',
        icon: 'error'
      });
    }
  };

  // ==================== RECHERCHE ====================
  const filteredFriends = friends.filter(friend =>
    `${friend.prenom} ${friend.nom}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredSuggestions = suggestions.filter(suggestion =>
    `${suggestion.prenom} ${suggestion.nom}`.toLowerCase().includes(searchModalQuery.toLowerCase())
  );

  // ==================== GESTION DU THÈME ====================
  const handleThemeChange = (theme) => {
    setCurrentTheme(theme);
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('nebula-theme', theme);
  };

  // ==================== RENDU ====================
  if (loading) {
    return (
      <div className="app-container">
        <Navbar />
        <div className="main-content">
          <div className="loading">Chargement des amis...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Navbar />

      <div className="main-content">
        {/* En-tête */}
        <header className="header">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Rechercher un ami..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="user-actions">
            <button className="btn" onClick={() => setShowModal(true)}>
              Ajouter un ami
            </button>
            <div className="user-avatar">
              {currentUser?.prenom?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        {/* Demandes d'amis en attente */}
        {friendRequests.length > 0 && (
          <section className="requests-section">
            <h3 className="section-title"> Demandes d'amis ({friendRequests.length})</h3>
            <div className="requests-list">
              {friendRequests.map(request => (
                <div key={request.id} className="request-card">
                  <div className="request-avatar">
                    {request.prenom?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="request-info">
                    <div className="request-name">
                      {request.prenom} {request.nom}
                    </div>
                    <div className="request-mutual">Demande d'ami</div>
                  </div>
                  <div className="request-actions">
                    <button
                      className="request-action accept"
                      onClick={() => handleAcceptRequest(request)}
                    >
                      ✓ Accepter
                    </button>
                    <button
                      className="request-action decline"
                      onClick={() => handleDeclineRequest(request)}
                    >
                      ✕ Refuser
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section amis */}
        <section className="friends-container">
          <div className="friends-header">
            <h2 className="friends-title">
              Mes Amis
            </h2>
            <div className="friends-stats">
              <div className="stat">
                <div className="stat-value">{friends.length}</div>
                <div className="stat-label">Amis</div>
              </div>
            </div>
          </div>

          <div className="friends-grid">
            {filteredFriends.length > 0 ? (
              filteredFriends.map(friend => (
                <div key={friend.id} className="friend-card">
                  <div className="friend-header">
                    <div className="friend-avatar">
                      {friend.prenom?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="friend-info">
                      <div className="friend-name">
                        {friend.prenom} {friend.nom}
                      </div>
                      <div className="friend-email">{friend.email}</div>
                    </div>
                  </div>
                  <div className="friend-actions">
                    <button 
                      className="friend-action message"
                      onClick={() => handleSendMessage(friend.id, `${friend.prenom} ${friend.nom}`)}
                    >
                      💬 Message
                    </button>
                    <button
                      className="friend-action remove"
                      onClick={() => handleRemoveFriend(friend.id, `${friend.prenom} ${friend.nom}`)}
                    >
                      ✕ Supprimer
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div style={{
                gridColumn: '1/-1',
                textAlign: 'center',
                padding: '40px',
                color: 'var(--text-secondary)'
              }}>
                {searchQuery ? 'Aucun ami trouvé' : 'Vous n\'avez pas encore d\'amis. Ajoutez-en pour commencer !'}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modal pour ajouter des amis */}
      {showModal && (
        <>
          <div
            className="modal-overlay"
            onClick={() => setShowModal(false)}
          />
          <div className="modal">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title"> Trouver de nouveaux amis</h2>
                <button
                  className="modal-close"
                  onClick={() => setShowModal(false)}
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div className="search-friends">
                  <input
                    type="text"
                    placeholder="Rechercher des personnes..."
                    value={searchModalQuery}
                    onChange={(e) => setSearchModalQuery(e.target.value)}
                  />
                </div>

                <h3 className="modal-section-title">⭐ Suggestions pour vous</h3>
                <div className="suggestions-grid">
                  {filteredSuggestions.length > 0 ? (
                    filteredSuggestions.map(suggestion => (
                      <div key={suggestion.id} className="suggestion-card">
                        <div className="suggestion-header">
                          <div className="suggestion-avatar">
                            {suggestion.prenom?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div className="suggestion-info">
                            <div className="suggestion-name">
                              {suggestion.prenom} {suggestion.nom}
                            </div>
                            <div className="suggestion-mutual">
                              {suggestion.mutualFriends} ami{suggestion.mutualFriends > 1 ? 's' : ''} en commun
                            </div>
                          </div>
                        </div>
                        <div className="suggestion-bio">
                          {suggestion.bio}
                        </div>
                        <div className="suggestion-actions">
                          <button
                            className={`suggestion-action ${suggestion.requestSent ? 'sent' : ''}`}
                            onClick={() => !suggestion.requestSent && handleSendRequest(suggestion.id, `${suggestion.prenom} ${suggestion.nom}`)}
                            disabled={suggestion.requestSent}
                          >
                            {suggestion.requestSent ? '✓ Demande envoyée' : '➜ Envoyer une demande'}
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{
                      gridColumn: '1/-1',
                      textAlign: 'center',
                      padding: '40px',
                      color: 'var(--text-secondary)'
                    }}>
                      Aucune suggestion trouvée
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Settings Popup */}
      {showSettings && (
        <>
          <div
            className="settings-overlay"
            onClick={() => setShowSettings(false)}
          />
          <div className="settings-popup show">
            <div className="popup-header">
              <div className="popup-title">⚙️ Paramètres</div>
              <button
                className="close-popup"
                onClick={() => setShowSettings(false)}
              >
                ×
              </button>
            </div>

            <div className="popup-section">
              <div className="section-label">Apparence</div>
              <div className="theme-options">
                <div
                  className={`theme-btn ${currentTheme === 'dark' ? 'active' : ''}`}
                  onClick={() => handleThemeChange('dark')}
                >
                  <span className="theme-btn-icon">🌙</span>
                  <span className="theme-btn-text">Mode Sombre</span>
                </div>
                <div
                  className={`theme-btn ${currentTheme === 'light' ? 'active' : ''}`}
                  onClick={() => handleThemeChange('light')}
                >
                  <span className="theme-btn-icon">☀️</span>
                  <span className="theme-btn-text">Mode Clair</span>
                </div>
              </div>
            </div>

            <div className="popup-section logout-section">
              <button className="logout-btn" onClick={logoutUser}>
                🚪 Se Déconnecter
              </button>
            </div>
          </div>
        </>
      )}

      <button
        className="settings-fab"
        onClick={() => setShowSettings(true)}
        title="Paramètres"
      >
        ⚙️
      </button>
    </div>
  );
};

export default Friends;