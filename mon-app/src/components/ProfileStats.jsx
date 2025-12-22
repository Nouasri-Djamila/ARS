import React from 'react';
import '../Styles/ProfileStats.css';

const ProfileStats = ({ postsCount, friendsCount, likesCount }) => {
  return (
    <div className="profile-stats">
      <div className="stat">
        <div className="stat-value">{postsCount}</div>
        <div className="stat-label">Publications</div>
      </div>
      <div className="stat">
        <div className="stat-value">{friendsCount}</div>
        <div className="stat-label">Amis</div>
      </div>
      <div className="stat">
        <div className="stat-value">{likesCount}</div>
        <div className="stat-label">J'aime</div>
      </div>
    </div>
  );
};

export default ProfileStats;