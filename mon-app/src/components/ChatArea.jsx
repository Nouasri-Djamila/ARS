// src/components/Messages/ChatArea.jsx
import { useState, useEffect, useRef } from 'react';
import '../Styles/ChatArea.css';
import { TiMessages } from "react-icons/ti";
const ChatArea = ({ conversation, messages, onSendMessage, currentUserId }) => {
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef(null);

  // ✅ DEBUG: Afficher les props reçues
  useEffect(() => {
    console.log('🎨 ChatArea - Props reçues:', {
      conversation,
      messagesCount: messages.length,
      currentUserId,
      messages
    });
  }, [conversation, messages, currentUserId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (messageText.trim()) {
      console.log('📤 Envoi du message:', messageText);
      onSendMessage(messageText);
      setMessageText('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatMessageTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getAvatar = (user) => {
    if (user?.photo_profil) {
      return <img src={user.photo_profil} alt={user.prenom} />;
    }
    return user?.prenom?.[0]?.toUpperCase() || 'U';
  };

  if (!conversation) {
    return (
      <div className="chat-area">
        <div className="empty-chat">
          <div className="empty-chat-icon"><TiMessages /></div>
          <div className="empty-chat-text">Sélectionnez une conversation</div>
          <div className="empty-chat-subtext">
            ou commencez une nouvelle discussion
          </div>
        </div>
      </div>
    );
  }

  const otherUser = conversation.other_participant;

  return (
    <div className="chat-area">
      {/* En-tête du chat */}
      <div className="chat-header">
        <div className="chat-user-avatar">
          {getAvatar(otherUser)}
        </div>
        <div className="chat-user-info">
          <div className="chat-user-name">
            {otherUser?.prenom} {otherUser?.nom}
          </div>
          <div className="chat-user-status">En ligne</div>
        </div>
        <div className="chat-actions">
          <button className="chat-action" title="Appeler">📞</button>
          <button className="chat-action" title="Plus d'options">⋮</button>
        </div>
      </div>

      {/* Zone des messages */}
      <div className="messages-area">
        {messages.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '40px',
            color: 'var(--text-secondary)'
          }}>
            Aucun message. Soyez le premier à écrire !
          </div>
        ) : (
          messages.map(message => {
            // ✅ DEBUG: Afficher les détails de chaque message
            console.log('💬 Message:', {
              id: message.id,
              expediteur_id: message.expediteur?.id,
              currentUserId,
              isSent: message.expediteur?.id === currentUserId,
              contenu: message.contenu
            });

            const isSent = message.expediteur?.id === currentUserId;
            const user = isSent ? message.expediteur : message.destinataire;

            return (
              <div
                key={message.id}
                className={`message ${isSent ? 'sent' : 'received'}`}
              >
                <div className="message-avatar">
                  {getAvatar(user)}
                </div>
                <div className="message-content">
                  <div className="message-text">{message.contenu}</div>
                  <div className="message-time">
                    {formatMessageTime(message.date_envoi)}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Zone de saisie */}
      <div className="message-input-area">
        <input
          type="text"
          className="message-input"
          placeholder="Tapez votre message..."
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          onKeyPress={handleKeyPress}
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={!messageText.trim()}
        >
          ➤
        </button>
      </div>
    </div>
  );
};

export default ChatArea;