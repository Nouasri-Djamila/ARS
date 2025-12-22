import { useState, useEffect, useContext } from 'react';
import AuthContext from '../context/AuthContext';
import '../Styles/SettingsPopup.css';

const SettingsPopup = ({ isVisible, onClose }) => {
  const { logoutUser } = useContext(AuthContext);
const [theme, setTheme] = useState(() => {
  return localStorage.getItem('nebula-theme') || 'dark';
});
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('nebula-theme', theme);
  }, [theme]);

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
  };
  

  
  const handleLogout = () => {
    if (window.confirm('Êtes-vous sûr de vouloir vous déconnecter ?')) {
      logoutUser();
    }
  };
  
  if (!isVisible) return null;
  
  return (
    <>
      <div className="settings-overlay show" onClick={onClose}></div>
      <div className="settings-popup show">
        <div className="popup-header">
          <div className="popup-title">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 1v6m0 6v6m5.2-14.8l-4.2 4.2m-6 6l-4.2 4.2M23 12h-6m-6 0H1m14.8 5.2l-4.2-4.2m-6-6l-4.2-4.2"/>
            </svg>
            <span style={{ marginLeft: '8px' }}>Paramètres</span>
          </div>
          <button className="close-popup" onClick={onClose}>×</button>
        </div>

        <div className="popup-section">
          <div className="section-label">Apparence</div>
          <div className="theme-options">
            <div 
              className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
              onClick={() => handleThemeChange('dark')}
            >
              <span className="theme-btn-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              </span>
              <span className="theme-btn-text">Mode Sombre</span>
            </div>
            <div 
              className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
              onClick={() => handleThemeChange('light')}
            >
              <span className="theme-btn-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/>
                  <line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/>
                  <line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              </span>
              <span className="theme-btn-text">Mode Clair</span>
            </div>
          </div>
        </div>

        <div className="popup-section logout-section">
          <button className="logout-btn" onClick={handleLogout}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span>Se Déconnecter</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default SettingsPopup;