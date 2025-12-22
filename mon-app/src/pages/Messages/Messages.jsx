// src/pages/Messages/Messages.jsx
import { useState, useEffect, useContext, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import Navbar from '../../components/Navbar';
import SettingsPopup from '../../components/SettingsPopup';
import FloatingStars from '../../components/FloatingStars';
import ConversationsList from '../../components/ConversationsList';
import ChatArea from '../../components/ChatArea';
import Swal from 'sweetalert2';
import './Messages.css';

const API_URL = 'http://127.0.0.1:8000/api';

const Messages = () => {
  const { authTokens, user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const hasProcessedNavigation = useRef(false);

  // ==================== CHARGER LES CONVERSATIONS ====================
  useEffect(() => {
    if (authTokens?.access) {
      fetchConversations();
    }
  }, [authTokens?.access]);

  // ✅ GÉRER LA NAVIGATION DEPUIS FRIENDS
  useEffect(() => {
    if (!loading && conversations.length > 0 && location.state?.conversationId && !hasProcessedNavigation.current) {
      console.log('🔍 Recherche conversation ID:', location.state.conversationId);
      console.log('📋 Conversations disponibles:', conversations.map(c => c.id));
      
      const targetConversation = conversations.find(
        conv => conv.id === location.state.conversationId
      );
      
      if (targetConversation) {
        console.log('✅ Conversation trouvée et sélectionnée:', targetConversation);
        setCurrentConversation(targetConversation);
        hasProcessedNavigation.current = true;
        navigate(location.pathname, { replace: true, state: {} });
      } else {
        console.log('❌ Conversation non trouvée');
      }
    }
  }, [loading, conversations, location.state]);

  // ==================== CHARGER LES MESSAGES ====================
  useEffect(() => {
    if (currentConversation) {
      console.log('📨 Chargement des messages pour conversation:', currentConversation.id);
      fetchMessages(currentConversation.id);
      markAsRead(currentConversation.id);
    }
  }, [currentConversation]);

  // ==================== RÉCUPÉRER LES CONVERSATIONS ====================
  const fetchConversations = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/conversations/`, {
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('📦 Données brutes reçues:', data);
        
        // ✅ CORRECTION: Gérer le format paginé
        let conversationsList = [];
        
        if (Array.isArray(data)) {
          // Format: tableau direct
          conversationsList = data;
        } else if (data.results && Array.isArray(data.results)) {
          // Format: objet paginé avec results
          conversationsList = data.results;
        } else {
          console.error('Format inattendu:', data);
        }
        
        console.log('✅ Conversations traitées:', conversationsList);
        setConversations(conversationsList);
      }
    } catch (err) {
      console.error('❌ Erreur chargement conversations:', err);
      Swal.fire({
        title: 'Erreur',
        text: 'Impossible de charger les conversations',
        icon: 'error',
        toast: true,
        timer: 3000,
        position: 'top-right'
      });
    } finally {
      setLoading(false);
    }
  };

  // ==================== RÉCUPÉRER LES MESSAGES ====================
  const fetchMessages = async (conversationId) => {
    try {
      const response = await fetch(
        `${API_URL}/conversations/${conversationId}/messages/`,
        {
          headers: {
            'Authorization': `Bearer ${authTokens?.access}`
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log('📬 Messages reçus:', data);
        
        // ✅ Gérer le format paginé si nécessaire
        const messagesList = Array.isArray(data) ? data : (data.results || []);
        setMessages(messagesList);
      }
    } catch (err) {
      console.error('❌ Erreur chargement messages:', err);
    }
  };

  // ==================== ENVOYER UN MESSAGE ====================
  const sendMessage = async (text) => {
    if (!currentConversation || !text.trim()) return;

    console.log('📤 Envoi du message...', {
      conversationId: currentConversation.id,
      text,
      currentUserId: user?.user_id
    });

    try {
      const response = await fetch(
        `${API_URL}/conversations/${currentConversation.id}/messages/`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authTokens?.access}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contenu: text
          })
        }
      );

      console.log('📡 Réponse serveur:', response.status);

      if (response.ok) {
        const newMessage = await response.json();
        console.log('✅ Message reçu du serveur:', newMessage);
        console.log('📋 Messages actuels avant ajout:', messages.length);
        
        // ✅ IMPORTANT: Créer un nouveau tableau pour forcer le re-render
        const updatedMessages = [...messages, newMessage];
        console.log('📋 Messages après ajout:', updatedMessages.length);
        
        setMessages(updatedMessages);
        fetchConversations();
      } else {
        const error = await response.json();
        console.error('❌ Erreur serveur:', error);
        throw new Error(error.detail || 'Erreur lors de l\'envoi');
      }
    } catch (err) {
      console.error('❌ Erreur envoi message:', err);
      Swal.fire({
        title: 'Erreur',
        text: 'Impossible d\'envoyer le message',
        icon: 'error'
      });
    }
  };

  // ==================== MARQUER COMME LU ====================
  const markAsRead = async (conversationId) => {
    try {
      await fetch(
        `${API_URL}/conversations/${conversationId}/mark-read/`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authTokens?.access}`
          }
        }
      );
      fetchConversations();
    } catch (err) {
      console.error('Erreur markAsRead:', err);
    }
  };

  // ==================== SÉLECTIONNER UNE CONVERSATION ====================
  const selectConversation = (conversation) => {
    console.log('👆 Conversation sélectionnée:', conversation);
    setCurrentConversation(conversation);
    hasProcessedNavigation.current = false;
  };

  // ==================== FILTRER LES CONVERSATIONS ====================
  const filteredConversations = Array.isArray(conversations) 
    ? conversations.filter(conv => {
        const otherUser = conv.other_participant;
        if (!otherUser) return false;
        const fullName = `${otherUser?.prenom} ${otherUser?.nom}`.toLowerCase();
        return fullName.includes(searchQuery.toLowerCase());
      })
    : [];

  return (
    <div className="app-container">
      <FloatingStars />
      
      <Navbar onSettingsClick={() => setShowSettings(true)} />

      <div className="main-content">
        <header className="header">
          <div className="search-bar">
            <input 
              type="text" 
              placeholder="Rechercher une conversation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="user-actions">
            <button className="btn" onClick={() => {
              navigate('/friends');
            }}>
              Nouveau message
            </button>
            <div className="user-avatar">
              {user?.prenom?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <div className="messages-container">
          <ConversationsList
            conversations={filteredConversations}
            currentConversation={currentConversation}
            onSelectConversation={selectConversation}
            loading={loading}
            currentUserId={user?.user_id}
          />

          <ChatArea
            conversation={currentConversation}
            messages={messages}
            onSendMessage={sendMessage}
            currentUserId={user?.user_id}
          />
        </div>
      </div>

      <SettingsPopup
        isVisible={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </div>
  );
};

export default Messages;