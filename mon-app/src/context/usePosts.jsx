import { useState, useEffect } from 'react';
import { postAPI } from './api';

export const usePosts = (userId = null) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const response = userId 
        ? await postAPI.getUserPosts(userId)
        : await postAPI.getPosts();
      
      // ✅ Vérifier si response.data est un tableau
      const postsData = Array.isArray(response.data) ? response.data : [];
      setPosts(postsData);
      setError(null);
    } catch (err) {
      console.error('Erreur chargement posts:', err);
      setPosts([]); // ✅ Initialiser avec tableau vide en cas d'erreur
      setError(err.response?.data?.error || 'Erreur lors du chargement des posts');
    } finally {
      setLoading(false);
    }
  };


  const deletePost = async (postId) => {
    try {
      await postAPI.deletePost(postId);
      setPosts(posts.filter(p => p.id !== postId));
      return { success: true };
    } catch (err) {
      return { 
        success: false, 
        error: err.response?.data?.error || 'Erreur lors de la suppression' 
      };
    }
  };

  const likePost = async (postId) => {
    try {
      const response = await postAPI.likePost(postId);
      setPosts(posts.map(p => 
        p.id === postId 
          ? { ...p, nombre_likes: response.data.likes_count, liked: response.data.liked }
          : p
      ));
      return { success: true };
    } catch (err) {
    console.log(err)
      return { success: false };
    }
  };

  const addComment = async (postId, comment) => {
    try {
      const response = await postAPI.addComment(postId, comment);
      // Mettre à jour le post avec le nouveau commentaire
      setPosts(posts.map(p => 
        p.id === postId 
          ? { ...p, comments: [...(p.comments || []), response.data] }
          : p
      ));
      return { success: true, data: response.data };
    } catch (err) {
      return { 
        success: false, 
        error: err.response?.data?.error || 'Erreur lors de l\'ajout du commentaire' 
      };
    }
  };

  const sharePost = async (postId, comment) => {
    try {
      const response = await postAPI.sharePost(postId, comment);
      setPosts([response.data.post, ...posts]);
      return { success: true, data: response.data };
    } catch (err) {
      return { 
        success: false, 
        error: err.response?.data?.error || 'Erreur lors du partage' 
      };
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [userId]);

  return { 
    posts, 
    loading, 
    error, 
     
    deletePost, 
    likePost,
    addComment,
    sharePost,
    refetch: fetchPosts 
  };
};