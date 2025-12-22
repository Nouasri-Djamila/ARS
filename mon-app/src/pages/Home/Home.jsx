// src/pages/Home.jsx
import { useState, useEffect, useContext } from 'react';
import AuthContext from '../../context/AuthContext.jsx';
import Navbar from '../../components/Navbar.jsx';
import Header from '../../components/Header';
import CreatePost from '../../components/CreatePost';
import PostCard from '../../components/PostCard';
import SidePanel from '../../components/SidePanel';
import NotificationsPanel from '../../components/NotificationsPanel';
import SettingsPopup from '../../components/SettingsPopup';
import FloatingStars from '../../components/FloatingStars';
import Swal from 'sweetalert2';
import './Home.css';

const API_URL = 'http://127.0.0.1:8000/api';

const Home = () => {
  const { authTokens, user } = useContext(AuthContext);
  const [posts, setPosts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sidePanelActive, setSidePanelActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [friendshipStatuses, setFriendshipStatuses] = useState({});

  // ==================== RÉCUPÉRER LES STATUTS D'AMITIÉ ====================
  const fetchFriendshipStatuses = async () => {
    try {
      const response = await fetch(`${API_URL}/friends/`, {
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`
        }
      });

      if (response.ok) {
        const friends = await response.json();
        const statusMap = {};
        friends.forEach(friend => {
          statusMap[friend.id] = 'accepted';
        });
        setFriendshipStatuses(statusMap);
      }
    } catch (err) {
      console.error('Erreur lors de la récupération des amitiés:', err);
    }
  };

  // Charger les statuts au montage
  useEffect(() => {
    if (authTokens?.access) {
      fetchPosts();
      fetchFriendshipStatuses();
    }
  }, [authTokens?.access]);

  // ==================== ENVOYER UNE DEMANDE D'AMI ====================
  const handleFollowUser = async (userId) => {
    try {
      const response = await fetch(`${API_URL}/friends/request/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          to_user: userId
        })
      });

      if (response.ok) {
        setFriendshipStatuses(prev => ({
          ...prev,
          [userId]: 'pending'
        }));

        Swal.fire({
          title: 'Demande envoyée !',
          text: 'Votre demande d\'ami a été envoyée',
          icon: 'success',
          toast: true,
          timer: 3000,
          position: 'top-right'
        });
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Erreur lors de l\'envoi');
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

  // ==================== OBTENIR LE STATUT D'AMITIÉ POUR UN POST ====================
  const getFriendshipStatus = (post) => {
    const userId = post.userId || post.auteur?.id;
    if (userId === user?.user_id) {
      return null;
    }
    return friendshipStatuses[userId] || 'none';
  };

  // ==================== FORMATER LE TEMPS ====================
  const formatTimeAgo = (date) => {
    const now = new Date();
    const secondsAgo = Math.floor((now - date) / 1000);

    if (secondsAgo < 60) return 'À l\'instant';
    if (secondsAgo < 3600) return `Il y a ${Math.floor(secondsAgo / 60)}m`;
    if (secondsAgo < 86400) return `Il y a ${Math.floor(secondsAgo / 3600)}h`;
    if (secondsAgo < 604800) return `Il y a ${Math.floor(secondsAgo / 86400)}j`;

    return date.toLocaleDateString('fr-FR');
  };

  // ==================== RÉCUPÉRER LES POSTS (AVEC RECOMMANDATIONS) ====================
// ==================== RÉCUPÉRER LES POSTS (AVEC RECOMMANDATIONS) ====================
const fetchPosts = async () => {
  try {
    setLoading(true);
    
    // ✅ Utiliser l'endpoint avec recommandations si connecté
    const endpoint = authTokens?.access 
      ? `${API_URL}/feed/?limit=20&algo=hybrid`  // Avec recommandations
      : `${API_URL}/posts/`;                      // Sans recommandations
    
    const response = await fetch(endpoint, {
      headers: {
        'Authorization': `Bearer ${authTokens?.access}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des posts');
    }

    let data = await response.json();

    // ✅ Gérer les deux formats de réponse
    let postsData = [];
    if (data.posts) {
      // Format avec recommandations (feed)
      postsData = data.posts;
    } else if (data.results) {
      // Format paginated
      postsData = data.results;
    } else if (Array.isArray(data)) {
      // Format array direct
      postsData = data;
    }

    console.log('📦 Posts reçus:', postsData); // ✅ Debug

    // Transformer les données du backend au format attendu par le frontend
    const formattedPosts = postsData.map(post => {
      // ✅ CORRECTION: Gérer le format de l'auteur
      const auteur = post.auteur || {};
      const auteurNom = auteur.prenom && auteur.nom 
        ? `${auteur.prenom} ${auteur.nom}`
        : auteur.username || 'Utilisateur';
      
      const formattedPost = {
        id: post.id,
        userId: auteur.id,
        username: auteurNom,
        avatar: auteur.photo_profil || auteur.prenom?.[0]?.toUpperCase() || 'U',
        time: formatTimeAgo(new Date(post.date_creation)),
        text: post.contenu_texte,
        image: post.image || null,
        video: null,
        tags: post.tags || [],
        likes: post.nombre_likes || 0,
        comments: [],
        shares: post.nombre_partages || 0,
        liked: post.est_aime || false,
        originalPost: null,
        isShared: false,
        // ✅ IMPORTANT: Marquer si c'est recommandé
        recommended: post.recommended || false,
        recommendationAlgo: post.recommendation_algo || null,
        // ✅ Garder l'objet auteur complet
        auteur: auteur
      };
      
      console.log('✨ Post formaté:', {
        id: formattedPost.id,
        recommended: formattedPost.recommended,
        algo: formattedPost.recommendationAlgo
      });
      
      return formattedPost;
    });

    console.log('✅ Total posts:', formattedPosts.length);
    console.log('⭐ Posts recommandés:', formattedPosts.filter(p => p.recommended).length);

    setPosts(formattedPosts);
    setError(null);
  } catch (err) {
    console.error('❌ Erreur:', err);
    setError(err.message);
    Swal.fire({
      title: 'Erreur',
      text: 'Impossible de charger les posts',
      icon: 'error',
      toast: true,
      timer: 3000
    });
  } finally {
    setLoading(false);
  }
};

  // ==================== CHARGER LES DONNÉES AU MONTAGE ====================
  useEffect(() => {
    if (authTokens?.access) {
      fetchPosts();
    }
  }, [authTokens?.access]);

  // ==================== CRÉER UNE PUBLICATION ====================
const handleCreatePost = (createdPost) => {
  try {
    // Formatter le post créé pour l'affichage
    const newPost = {
      id: createdPost.id,
      userId: createdPost.auteur?.id,
      username: `${createdPost.auteur?.prenom} ${createdPost.auteur?.nom}`,
      avatar: createdPost.auteur?.prenom?.[0]?.toUpperCase() || 'U',
      time: 'À l\'instant',
      text: createdPost.contenu_texte,
      image: createdPost.image || null,
      video: null,
      tags: createdPost.tags || [],
      likes: 0,
      comments: [],
      shares: 0,
      liked: false,
      originalPost: null,
      isShared: false,
      recommended: false,
      recommendationAlgo: null
    };

    // Ajouter au début du feed
    setPosts([newPost, ...posts]);

    // Notification de succès (optionnel, CreatePost le fait déjà)
    // Swal.fire({
    //   title: 'Publication créée !',
    //   icon: 'success',
    //   toast: true,
    //   timer: 3000,
    //   position: 'top-right'
    // });
  } catch (err) {
    console.error('Erreur lors du formatage du post:', err);
    Swal.fire({
      title: 'Erreur',
      text: 'Le post a été créé mais n\'apparaît pas dans le feed',
      icon: 'warning'
    });
  }
};




  // ==================== LIKER UN POST ====================
  const handleLike = async (postId) => {
    try {
      const response = await fetch(`${API_URL}/posts/${postId}/like/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();

        setPosts(posts.map(post =>
          post.id === postId
            ? {
              ...post,
              liked: data.liked,
              likes: data.likes_count
            }
            : post
        ));
      }
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  // ==================== AJOUTER UN COMMENTAIRE ====================
  const handleAddComment = async (postId, commentText) => {
    try {
      const response = await fetch(`${API_URL}/posts/${postId}/comments/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contenu: commentText
        })
      });

      if (response.ok) {
        const newComment = await response.json();

        setPosts(posts.map(post => {
          if (post.id === postId) {
            return {
              ...post,
              comments: [
                ...post.comments,
                {
                  id: newComment.id,
                  userId: newComment.auteur.id,
                  username: `${newComment.auteur.prenom} ${newComment.auteur.nom}`,
                  avatar: newComment.auteur.prenom?.[0]?.toUpperCase() || 'U',
                  text: newComment.contenu,
                  time: 'À l\'instant'
                }
              ]
            };
          }
          return post;
        }));

        Swal.fire({
          title: 'Commentaire ajouté',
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
        text: 'Impossible d\'ajouter le commentaire',
        icon: 'error'
      });
    }
  };

  // ==================== PARTAGER UN POST ====================
  const handleShare = async (postId, shareType, comment) => {
    try {
      const originalPost = posts.find(p => p.id === postId);
      if (!originalPost) return;

      if (shareType === 'feed') {
        const formData = new FormData();
        formData.append('contenu_texte', comment || `Partagé depuis ${originalPost.username}`);

        const response = await fetch(`${API_URL}/posts/`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authTokens?.access}`
          },
          body: formData
        });

        if (response.ok) {
          const sharedPost = await response.json();

          const newPost = {
            id: sharedPost.id,
            userId: sharedPost.auteur.id,
            username: `${sharedPost.auteur.prenom} ${sharedPost.auteur.nom}`,
            avatar: sharedPost.auteur.prenom?.[0]?.toUpperCase() || 'U',
            time: 'À l\'instant',
            text: sharedPost.contenu_texte,
            tags: sharedPost.tags || [],
            originalPost: originalPost,
            image: null,
            video: null,
            likes: 0,
            comments: [],
            shares: 0,
            liked: false,
            isShared: true,
            recommended: false
          };

          setPosts([newPost, ...posts]);

          setPosts(prevPosts => prevPosts.map(post =>
            post.id === postId
              ? { ...post, shares: post.shares + 1 }
              : post
          ));

          Swal.fire({
            title: 'Publication partagée !',
            icon: 'success',
            toast: true,
            timer: 3000,
            position: 'top-right'
          });
        }
      } else if (shareType === 'copy') {
        await navigator.clipboard.writeText(`https://nebula.app/post/${postId}`);
        Swal.fire({
          title: 'Lien copié !',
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
        text: 'Impossible de partager la publication',
        icon: 'error'
      });
    }
  };

  // ==================== NOTIFICATIONS ====================
  const handleNotificationClick = () => {
    setShowNotifications(!showNotifications);
  };

  const handleMarkAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  // ==================== RENDU ====================
  if (loading && posts.length === 0) {
    return (
      <div className="app-container">
        <FloatingStars />
        <Navbar onSettingsClick={() => setShowSettings(true)} />
        <div className="main-content">
          <Header onNotificationClick={handleNotificationClick} unreadCount={unreadCount} />
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '400px',
            color: 'var(--text)',
            fontSize: '18px'
          }}>
            Chargement des publications...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <FloatingStars />

      <Navbar onSettingsClick={() => setShowSettings(true)} />

      <div className="main-content">
        <Header
          onNotificationClick={handleNotificationClick}
          unreadCount={unreadCount}
        />

        <CreatePost onCreatePost={handleCreatePost} />

        {error && (
          <div style={{
            padding: '15px',
            background: '#ff4757',
            color: 'white',
            borderRadius: '10px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            ⚠️ {error}
          </div>
        )}

        <section className="feed">
          {posts.length > 0 ? (
            posts.map(post => (
              <div key={post.id} className="post-wrapper">
                {/* ✅ NOUVEAU: Badge RECOMMANDÉ */}
                {post.recommended && (
                  <div className="recommended-badge">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                    <span>RECOMMANDÉ</span>
                  </div>
                )}
                
                <PostCard
                  post={post}
                  currentUserId={user?.user_id}
                  friendshipStatus={getFriendshipStatus(post)}
                  onLike={handleLike}
                  onAddComment={handleAddComment}
                  onShare={handleShare}
                  onFollowUser={handleFollowUser}
                />
              </div>
            ))
          ) : (
            <div style={{
              textAlign: 'center',
              padding: '40px',
              color: 'var(--text-secondary)'
            }}>
              <p>Aucune publication pour le moment</p>
            </div>
          )}
        </section>
      </div>

      <SidePanel isActive={sidePanelActive} />

      <NotificationsPanel
        notifications={notifications}
        isVisible={showNotifications}
        onMarkAllRead={handleMarkAllRead}
        onClose={() => setShowNotifications(false)}
      />

      <SettingsPopup
        isVisible={showSettings}
        onClose={() => setShowSettings(false)}
      />

      <div
        className="toggle-panel"
        onClick={() => setSidePanelActive(!sidePanelActive)}
      >
        💥
      </div>
    </div>
  );
};

export default Home;