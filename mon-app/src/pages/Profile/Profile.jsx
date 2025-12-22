import React, { useState, useEffect, useContext } from 'react';
import AuthContext from '../../context/AuthContext';
import { useProfile } from '../../context/useProfile';
import { useFriends } from '../../context/useFriends';

// Components
import Sidebar from '../../components/Navbar';
import SettingsPopup from '../../components/SettingsPopup';
import Toast from '../../components/Toast';
import ProfileHeader from '../../components/ProfileHeader';
import FriendsSection from '../../components/ProfileFriend';
import CreatePost from '../../components/CreatePost';
import PostCard from '../../components/PostCardProfile';
import EditProfileModal from '../../components/EditProfileModal';
import ShareModal from '../../components/ShareModal';
import Swal from 'sweetalert2';

// Styles
import './Profile.css';

const API_URL = 'http://127.0.0.1:8000/api';

const Profile = () => {
  const { user, authTokens } = useContext(AuthContext);
  const { profile, loading: profileLoading, updateProfile, uploadAvatar } = useProfile();
  const { friends, loading: friendsLoading, removeFriend } = useFriends();
  const [friendsCount, setFriendsCount] = useState(0);
  const fetchFriendsCount = async () => {
  try {
    const response = await fetch(`${API_URL}/friends/`, {
      headers: {
        'Authorization': `Bearer ${authTokens?.access}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      const count = Array.isArray(data) ? data.length : (data.results?.length || 0);
      setFriendsCount(count);
    }
  } catch (err) {
    console.error('Erreur:', err);
  }
};

useEffect(() => {
  if (authTokens?.access) {
    fetchFriendsCount();
  }
}, [authTokens?.access]);
  // États pour les posts
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);

  // UI States
  const [theme, setTheme] = useState(() => localStorage.getItem('nebula-theme') || 'dark');
  const [showSettings, setShowSettings] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedPostForShare, setSelectedPostForShare] = useState(null);
  const [toast, setToast] = useState(null);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('nebula-theme', theme);
  }, [theme]);

  // ==================== FORMATER LE TEMPS ====================


  // ==================== RÉCUPÉRER LES POSTS DE L'UTILISATEUR ====================
  const fetchUserPosts = async () => {
    if (!authTokens?.access || !user?.user_id) return;

    try {
      setPostsLoading(true);
      // Récupérer tous les posts
      const response = await fetch(`${API_URL}/posts/`, {
        headers: {
          'Authorization': `Bearer ${authTokens.access}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Erreur lors de la récupération des posts');
      }

      let data = await response.json();

      // Gérer les différents formats de réponse
      if (data.results) {
        data = data.results;
      } else if (!Array.isArray(data)) {
        data = [];
      }

      // FILTRER uniquement les posts de l'utilisateur connecté
      const userPosts = data.filter(post => post.auteur.id === user.user_id);

      // Garder le format original de l'API pour PostCardProfile
      setPosts(userPosts);
    } catch (err) {
      console.error('Erreur:', err);
      showToast('Impossible de charger les posts', 'error');
    } finally {
      setPostsLoading(false);
    }
  };

  // Charger les posts au montage
  useEffect(() => {
    if (authTokens?.access && user?.user_id) {
      fetchUserPosts();
    }
  }, [authTokens?.access, user?.user_id]);

  // 🔍 DEBUG - Afficher les données du profil
  useEffect(() => {
    if (profile) {
      console.log('=== DEBUG PROFILE ===');
      console.log('Profile COMPLET:', profile);
      console.log('Clés du profile:', Object.keys(profile));
      console.log('Posts count:', posts.length);
      console.log('Friends count:', friends?.length);
      console.log('Stats from backend:', {
        posts_count: profile?.posts_count,
        friends_count: profile?.friends_count,
        likes_count: profile?.likes_count
      });
    }
  }, [profile, posts, friends]);

  // Show toast notification
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const hideToast = () => {
    setToast(null);
  };

  // Handle avatar change
  const handleAvatarChange = async (file) => {
    const result = await uploadAvatar(file);
    if (result.success) {
      showToast('Avatar mis à jour avec succès !');
    } else {
      showToast(result.error || 'Erreur lors de la mise à jour', 'error');
    }
  };

  // Handle profile update
  const handleProfileSave = async (data) => {
    const result = await updateProfile(data);
    if (result.success) {
      showToast('Profil mis à jour avec succès !');
      setShowEditModal(false);
    } else {
      showToast(result.error || 'Erreur lors de la mise à jour', 'error');
    }
  };

  // ==================== CRÉER UNE PUBLICATION ====================
  const handleCreatePost = async (newPostData) => {
    try {
      const formData = new FormData();
      formData.append('contenu_texte', newPostData.text);

      if (newPostData.image) {
        formData.append('image', newPostData.image);
      }

      const response = await fetch(`${API_URL}/posts/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`
        },
        body: formData
      });

      if (response.ok) {
        const createdPost = await response.json();

        // Ajouter le post en haut de la liste (garder le format API)
        setPosts([createdPost, ...posts]);
        showToast('Publication créée avec succès !');
        return { success: true };
      } else {
        throw new Error('Erreur lors de la création');
      }
    } catch (err) {
      console.error('Erreur:', err);
      showToast('Erreur lors de la création', 'error');
      return { success: false };
    }
  };

  // ==================== SUPPRIMER UN POST ====================
  const handleDeletePost = async (postId) => {
    try {
      const confirm = await Swal.fire({
        title: 'Êtes-vous sûr ?',
        text: 'Cette action est irréversible',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Oui, supprimer',
        cancelButtonText: 'Annuler'
      });

      if (confirm.isConfirmed) {
        const response = await fetch(`${API_URL}/posts/${postId}/`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${authTokens?.access}`
          }
        });

        if (response.ok) {
          setPosts(posts.filter(post => post.id !== postId));
          showToast('Publication supprimée');
        } else {
          throw new Error('Erreur lors de la suppression');
        }
      }
    } catch (err) {
      console.error('Erreur:', err);
      showToast('Erreur lors de la suppression', 'error');
    }
  };

  // ==================== LIKER UN POST ====================
  const handleLikePost = async (postId) => {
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

        showToast('Commentaire ajouté');
      }
    } catch (err) {
      console.error('Erreur:', err);
      showToast('Erreur lors de l\'ajout du commentaire', 'error');
    }
  };

  // Handle share
  const handleShareClick = (postId) => {
    const post = posts.find(p => p.id === postId);
    setSelectedPostForShare(post);
    setShowShareModal(true);
  };

  const handleSharePost = async (postId, comment) => {
    try {
      const originalPost = posts.find(p => p.id === postId);
      if (!originalPost) return;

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
          isShared: true
        };

        setPosts([newPost, ...posts]);
        showToast('Publication partagée avec succès !');
      }
    } catch (err) {
      console.error('Erreur:', err);
      showToast('Erreur lors du partage', 'error');
    }
  };

  // Handle friend removal
  const handleRemoveFriend = async (friendId) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet ami ?')) {
      const result = await removeFriend(friendId);
      if (result.success) {
        showToast('Ami supprimé');
      } else {
        showToast(result.error || 'Erreur lors de la suppression', 'error');
      }
    }
  };

  if (profileLoading && !profile) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">Chargement du profil...</div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <Sidebar onSettingsClick={() => setShowSettings(true)} />

      {/* Main Content */}
      <div className="main-content">
        {/* Header with Search */}
        <header className="header">
          <div className="search-bar">
            <input type="text" placeholder="Explorer la galaxie..." />
          </div>
          <div className="user-actions">
            <button className="btn" onClick={() => document.querySelector('.post-input')?.focus()}>
              Nouvelle publication
            </button>
            <div className="user-avatar" onClick={() => setShowEditModal(true)}>
              {profile?.prenom?.[0] || 'U'}
            </div>
          </div>
        </header>

        {/* Profile Header */}
        <ProfileHeader
          profile={profile ? {
            ...profile,
            posts_count: profile.posts_count || posts.length,
            friends_count: profile.friends_count || friendsCount,
            likes_count: profile.likes_count || posts.reduce((total, post) => total + (post.nombre_likes || 0), 0)
          } : null}
          onEditClick={() => setShowEditModal(true)}
          onAvatarChange={handleAvatarChange}
        />

        {/* Friends Section */}
        {!friendsLoading && Array.isArray(friends) && friends.length > 0 && (
          <FriendsSection
            friends={friends}
            onRemoveFriend={handleRemoveFriend}
          />
        )}

        {/* Create Post Section */}
        <CreatePost onCreatePost={handleCreatePost} />

        {/* Posts Feed */}
        <section className="feed">
          {postsLoading ? (
            <div className="loading-spinner">Chargement des publications...</div>
          ) : !Array.isArray(posts) || posts.length === 0 ? (
            <div className="no-posts">
              <p>Aucune publication pour le moment</p>
              <p>Créez votre première publication ci-dessus !</p>
            </div>
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={user?.user_id}
                onLike={handleLikePost}
                onComment={handleAddComment}
                onShare={handleShareClick}
                onDelete={handleDeletePost}
              />
            ))
          )}
        </section>
      </div>

      {/* Modals */}
      <EditProfileModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        profile={profile}
        onSave={handleProfileSave}
      />

      <ShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        post={selectedPostForShare}
        onShare={handleSharePost}
      />

      <SettingsPopup
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        theme={theme}
        onThemeChange={setTheme}
      />

      {/* Toast Notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={hideToast}
        />
      )}

      {/* Floating Stars Background */}
      <div className="floating-stars"></div>
    </div>
  );
};

export default Profile;