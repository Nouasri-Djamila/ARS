// src/components/NotificationsPanel.jsx
import { useEffect, useRef } from 'react';
import '../Styles/NotificationsPanel.css'

const NotificationsPanel = ({ notifications, isVisible, onMarkAllRead, onClose }) => {
  const panelRef = useRef(null);
  
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target) && 
          !event.target.closest('.user-avatar')) {
        onClose();
      }
    };
    
    if (isVisible) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isVisible, onClose]);
  
  if (!isVisible) return null;
  
  return (
    <div className="notifications-panel" ref={panelRef}>
      <div className="notifications-header">
        <div className="notifications-title">Notifications</div>
        <button className="mark-all-read" onClick={onMarkAllRead}>
          Tout marquer comme lu
        </button>
      </div>
      <div className="notifications-list">
        {notifications.length === 0 ? (
          <div className="no-notifications">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            <p>Aucune notification</p>
          </div>
        ) : (
          notifications.map(notification => (
            <div 
              key={notification.id} 
              className={`notification-item ${notification.read ? '' : 'unread'}`}
            >
              <div className="notification-text">{notification.text}</div>
              <div className="notification-time">{notification.time}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationsPanel;