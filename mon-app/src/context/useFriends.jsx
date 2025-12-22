import { useState, useEffect } from 'react';
import { friendAPI } from './api';

export const useFriends = () => {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchFriends = async () => {
    try {
      setLoading(true);
      const response = await friendAPI.getFriends();
      setFriends(response.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du chargement des amis');
    } finally {
      setLoading(false);
    }
  };

  const removeFriend = async (userId) => {
    try {
      await friendAPI.removeFriend(userId);
      setFriends(friends.filter(f => f.id !== userId));
      return { success: true };
    } catch (err) {
      return { 
        success: false, 
        error: err.response?.data?.error || 'Erreur lors de la suppression' 
      };
    }
  };

  const sendFriendRequest = async (userId) => {
    try {
      const response = await friendAPI.sendFriendRequest(userId);
      return { success: true, data: response.data };
    } catch (err) {
      return { 
        success: false, 
        error: err.response?.data?.error || 'Erreur lors de l\'envoi' 
      };
    }
  };

  useEffect(() => {
    fetchFriends();
  }, []);

  return { 
    friends, 
    loading, 
    error, 
    removeFriend,
    sendFriendRequest,
    refetch: fetchFriends 
  };
};