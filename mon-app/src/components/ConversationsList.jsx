// src/pages/Messages/ConversationsList.jsx
import '../Styles/ConversationsList.css';
import { TiMessages } from "react-icons/ti";
const ConversationsList = ({
  conversations,
  currentConversation,
  onSelectConversation,
  loading
}) => {
  
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    // Moins d'1 jour: afficher l'heure
    if (diff < 86400000) {
      return date.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    
    // Moins d'1 semaine: afficher "il y a X jours"
    if (diff < 604800000) {
      const days = Math.floor(diff / 86400000);
      return `Il y a ${days}j`;
    }
    
    // Plus ancien: afficher la date
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit'
    });
  };

  const getAvatar = (user) => {
    if (user?.photo_profil) {
      return <img src={user.photo_profil} alt={user.prenom} />;
    }
    return user?.prenom?.[0]?.toUpperCase() || 'U';
  };

  if (loading) {
    return (
      <div className="conversations-sidebar">
        <div className="conversations-header">
          <h2 className="conversations-title">
             Messages
          </h2>
        </div>
        <div className="conversations-list">
          <div style={{
            padding: '40px',
            textAlign: 'center',
            color: 'var(--text-secondary)'
          }}>
            Chargement...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="conversations-sidebar">
      <div className="conversations-header">
        <h2 className="conversations-title">
          <span>💬</span> Messages
        </h2>
      </div>

      <div className="conversations-list">
        {conversations.length === 0 ? (
          <div style={{
            padding: '40px 20px',
            textAlign: 'center',
            color: 'var(--text-secondary)'
          }}>
            <p>Aucune conversation</p>
            <p style={{ fontSize: '14px', marginTop: '10px' }}>
              Envoyez un message à vos amis pour commencer
            </p>
          </div>
        ) : (
          conversations.map(conv => {
            const otherUser = conv.other_participant;
            const lastMessage = conv.last_message;
            const isActive = currentConversation?.id === conv.id;
            const unreadCount = conv.unread_count || 0;

            return (
              <div
                key={conv.id}
                className={`conversation-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectConversation(conv)}
              >
                <div className="conversation-avatar">
                  {getAvatar(otherUser)}
                </div>

                <div className="conversation-info">
                  <div className="conversation-name">
                    {otherUser?.prenom} {otherUser?.nom}
                  </div>
                  <div className="conversation-preview">
                    {lastMessage ? lastMessage.contenu : 'Aucun message'}
                  </div>
                </div>

                <div className="conversation-meta">
                  <div className="conversation-time">
                    {lastMessage && formatTime(lastMessage.date_envoi)}
                  </div>
                  {unreadCount > 0 && (
                    <div className="unread-badge">{unreadCount}</div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ConversationsList;