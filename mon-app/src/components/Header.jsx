// src/components/Header.jsx
import { useState, useContext } from 'react';
import AuthContext from '../context/AuthContext';
import '../Styles/Header.css';

const Header = ({ onNotificationClick, unreadCount }) => {
  const { user } = useContext(AuthContext);
  const [searchQuery, setSearchQuery] = useState('');
  
  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    // TODO: Implémenter la logique de recherche
  };
  
  const getUserInitial = () => {
    if (user?.username) {
      return user.username[0].toUpperCase();
    }
    if (user?.nom) {
      return user.nom[0].toUpperCase();
    }
    return 'U';
  };
  
  return (
    <header className="header">
      <div className="search-bar">
        <input 
          type="text" 
          placeholder="Explorer la galaxie..."
          value={searchQuery}
          onChange={handleSearch}
        />
      </div>
      <div className="user-actions">
        <button className="btn" onClick={() => {
          // Scroll vers la zone de création
          document.querySelector('.create-post')?.scrollIntoView({ behavior: 'smooth' });
        }}>
          Nouvelle publication
        </button>
        <div className="user-avatar" onClick={onNotificationClick}>
          {getUserInitial()}
          {unreadCount > 0 && (
            <div className="notification-badge">{unreadCount}</div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;