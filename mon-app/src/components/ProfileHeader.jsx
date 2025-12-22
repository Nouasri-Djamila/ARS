import React, { useRef } from 'react';
import '../Styles/ProfileHeader.css';
import ProfileStats from './ProfileStats';
import ProfileInterests from './ProfileInterests';

const ProfileHeader = ({ profile, onEditClick, onAvatarChange }) => {
  const avatarInputRef = useRef(null);
  
  const handleAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      onAvatarChange(file);
    } else {
      alert('Veuillez sélectionner une image');
    }
  };

  const getAvatarContent = () => {
    if (profile?.photo_profil) {
      return <img src={profile.photo_profil} alt="Avatar" />;
    }
    return <div id="avatarText">{profile?.prenom?.[0] || 'U'}</div>;
  };

  const handleShareProfile = () => {
    const profileUrl = `${window.location.origin}/profile/${profile?.id}`;
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(profileUrl)
        .then(() => alert('Lien du profil copié !'))
        .catch(() => alert('Erreur lors de la copie'));
    } else {
      alert(`Lien du profil: ${profileUrl}`);
    }
  };

  if (!profile) {
    return (
      <section className="profile-header">
        <div className="loading-spinner">Chargement...</div>
      </section>
    );
  }

  return (
    <section className="profile-header">
      <div className="profile-avatar" onClick={handleAvatarClick}>
        {getAvatarContent()}
        <button className="change-avatar-btn">Changer</button>
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarChange}
          style={{ display: 'none' }}
        />
      </div>

      <h1 className="profile-name">
        {profile.prenom} {profile.nom}
      </h1>

      {profile.bio && (
        <p className="profile-bio">{profile.bio}</p>
      )}

      <ProfileInterests interests={profile.centres_interet || []} />

      <ProfileStats
        postsCount={profile.posts_count || 0}
        friendsCount={profile.friends_count || 0}
        likesCount={profile.likes_count || 0}
      />

      <div className="profile-actions">
        <button className="btn" onClick={onEditClick}>
          Modifier le profil
        </button>
        <button className="btn" onClick={handleShareProfile}>
          Partager le profil
        </button>
      </div>
    </section>
  );
};

export default ProfileHeader;