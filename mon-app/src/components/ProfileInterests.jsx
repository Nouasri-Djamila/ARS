import React from 'react';
import '../Styles/ProfileInterests.css';

const ProfileInterests = ({ interests }) => {
  if (!interests || interests.length === 0) {
    return null;
  }

  const handleInterestClick = (interest) => {
    // Vous pouvez implémenter une recherche par intérêt ici
    console.log('Recherche par intérêt:', interest);
  };

  return (
    <div className="profile-interests">
      {interests.map((interest, index) => (
        <div
          key={index}
          className="interest-tag"
          onClick={() => handleInterestClick(interest)}
        >
          {interest.startsWith('#') ? interest : `#${interest}`}
        </div>
      ))}
    </div>
  );
};

export default ProfileInterests;
