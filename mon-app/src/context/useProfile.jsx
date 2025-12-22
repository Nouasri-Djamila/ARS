import { useState, useEffect } from 'react';
import { userAPI } from './api';

export const useProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await userAPI.getProfile();
      setProfile(response.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du chargement du profil');
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (data) => {
    try {
      const response = await userAPI.updateProfile(data);
      setProfile(response.data);
      return { success: true, data: response.data };
    } catch (err) {
      return { 
        success: false, 
        error: err.response?.data?.error || 'Erreur lors de la mise à jour' 
      };
    }
  };

  const uploadAvatar = async (file) => {
    try {
      const formData = new FormData();
      formData.append('photo_profil', file);
      const response = await userAPI.uploadAvatar(formData);
      setProfile(response.data);
      return { success: true };
    } catch (err) {
      return { 
        success: false, 
        error: err.response?.data?.error || 'Erreur lors de l\'upload' 
      };
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  return { 
    profile, 
    loading, 
    error, 
    updateProfile, 
    uploadAvatar,
    refetch: fetchProfile 
  };
};