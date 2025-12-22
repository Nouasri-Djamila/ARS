// ==================== ProfileFreind.jsx ====================
import React from 'react';
import '../Styles/ProfileFreind.css';

const ProfileFreind = ({ friends, onRemoveFriend, onMessage }) => {
  const getAvatarContent = (friend) => {
    if (friend.photo_profil) {
      return <img src={friend.photo_profil} alt="Avatar" />;
    }
    return friend.prenom?.[0] || 'U';
  };

  return (
    <section className="friends-section">
      <h2 className="section-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        <span>Mes amis</span>
      </h2>

      {friends.length === 0 ? (
        <div className="no-friends">
          <p>Vous n'avez pas encore d'amis</p>
        </div>
      ) : (
        <div className="friends-grid">
          {friends.map((friend) => (
            <div key={friend.id} className="friend-card">
              <div className="friend-avatar">{getAvatarContent(friend)}</div>
              <div className="friend-name">
                {friend.prenom} {friend.nom}
              </div>
              <div className="friend-actions">
                <button 
                  className="friend-action"
                  onClick={() => onMessage?.(friend.id)}
                >
                  Message
                </button>
                <button 
                  className="friend-action remove-friend"
                  onClick={() => onRemoveFriend(friend.id)}
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default ProfileFreind;