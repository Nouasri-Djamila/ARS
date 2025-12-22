import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

// Configuration axios avec token
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token à chaque requête
api.interceptors.request.use((config) => {
  const authTokens = localStorage.getItem('authTokens');
  if (authTokens) {
    try {
      const tokens = JSON.parse(authTokens);
      if (tokens?.access) {
        config.headers.Authorization = `Bearer ${tokens.access}`;
      }
    } catch (error) {
      console.error('Error parsing auth tokens:', error);
    }
  }
  return config;
});

// ==================== USER API ====================
export const userAPI = {
  // Récupérer le profil de l'utilisateur connecté
  getProfile: () => api.get('/user/profile/'),
  
  // Mettre à jour le profil
  updateProfile: (data) => api.patch('/user/profile/', data),
  
  // Récupérer les détails d'un utilisateur
  getUserDetail: (userId) => api.get(`/users/${userId}/`),
  
  // Lister tous les utilisateurs
  getUsers: () => api.get('/users/'),
  
  // Upload avatar
  uploadAvatar: (formData) => {
    return api.patch('/user/profile/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

// ==================== POST API ====================
export const postAPI = {
  // Lister tous les posts
  getPosts: () => api.get('/posts/'),
  
  // Récupérer les posts d'un utilisateur spécifique
  getUserPosts: (userId) => api.get(`/users/${userId}/posts/`),
  
  // Créer un post
  createPost: (data) => {
    const formData = new FormData();
    formData.append('contenu_texte', data.contenu_texte);
    formData.append('tags', JSON.stringify(data.tags));
    
    if (data.image) {
      formData.append('image', data.image);
    }
    if (data.video) {
      formData.append('video', data.video);
    }
    
    return api.post('/posts/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  
  // Récupérer un post spécifique
  getPost: (postId) => api.get(`/posts/${postId}/`),
  
  // Mettre à jour un post
  updatePost: (postId, data) => api.patch(`/posts/${postId}/`, data),
  
  // Supprimer un post
  deletePost: (postId) => api.delete(`/posts/${postId}/`),
  
  // Liker/unliker un post
  likePost: (postId) => api.post(`/posts/${postId}/like/`),
  
  // Récupérer les commentaires d'un post
  getComments: (postId) => api.get(`/posts/${postId}/comments/`),
  
  // Ajouter un commentaire
  addComment: (postId, contenu) => 
    api.post(`/posts/${postId}/comments/`, { contenu_texte: contenu }),
  
  // Partager un post
  sharePost: (postId, comment) => 
    api.post(`/posts/${postId}/share/`, { comment })
};

// ==================== FRIEND API ====================
export const friendAPI = {
  // Récupérer la liste des amis
  getFriends: () => api.get('/friends/'),
  
  // Envoyer une demande d'ami
  sendFriendRequest: (userId) => 
    api.post('/friends/request/', { to_user: userId }),
  
  // Accepter une demande d'ami
  acceptFriendRequest: (requestId) => 
    api.post(`/friends/accept/${requestId}/`),
  
  // Rejeter une demande d'ami
  rejectFriendRequest: (requestId) => 
    api.post(`/friends/reject/${requestId}/`),
  
  // Supprimer un ami
  removeFriend: (userId) => 
    api.delete(`/friends/remove/${userId}/`),
  
  // Récupérer les recommandations d'amis
  getRecommendations: (algorithm = 'hybrid', limit = 10) => 
    api.get(`/friends/recommendations/?algorithm=${algorithm}&limit=${limit}`)
};

export default api;