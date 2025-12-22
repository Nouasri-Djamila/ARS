// ==================== ShareModal.jsx ====================
import React, { useState } from 'react';
import '../Styles/ShareModal.css';

const ShareModal = ({ isOpen, onClose, post, onShare }) => {
  const [shareType, setShareType] = useState('profile');
  const [comment, setComment] = useState('');

  const handleShare = async () => {
    if (shareType === 'copy') {
      const postUrl = `${window.location.origin}/post/${post?.id}`;
      try {
        await navigator.clipboard.writeText(postUrl);
        alert('Lien copié dans le presse-papiers !');
        onClose();
      } catch (error) {
        console.log(error)
        alert('Erreur lors de la copie du lien');
      }
    } else if (shareType === 'profile') {
      await onShare(post?.id, comment);
      onClose();
      setComment('');
    }
  };

  if (!isOpen || !post) return null;

  return (
    <>
      <div className="settings-overlay show" onClick={onClose}></div>
      <div className="share-modal show">
        <div className="share-modal-header">
          <div className="share-modal-title">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
              <polyline points="16 6 12 2 8 6"/>
              <line x1="12" y1="2" x2="12" y2="15"/>
            </svg>
            <span>Partager cette publication</span>
          </div>
          <button className="share-modal-close" onClick={onClose}>×</button>
        </div>

        <div className="share-options">
          <div 
            className={`share-option ${shareType === 'profile' ? 'selected' : ''}`}
            onClick={() => setShareType('profile')}
          >
            <div className="share-option-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
            <div className="share-option-text">Partager sur le profil</div>
            <div className="share-option-description">Ajoute cette publication à votre profil</div>
          </div>

          <div 
            className={`share-option ${shareType === 'copy' ? 'selected' : ''}`}
            onClick={() => setShareType('copy')}
          >
            <div className="share-option-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
            </div>
            <div className="share-option-text">Copier le lien</div>
            <div className="share-option-description">Pour partager ailleurs</div>
          </div>
        </div>

        {shareType === 'profile' && (
          <div className="share-comment">
            <textarea
              placeholder="Ajouter un commentaire (optionnel)..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
        )}

        <div className="share-actions">
          <button className="share-action cancel" onClick={onClose}>
            Annuler
          </button>
          <button className="share-action confirm" onClick={handleShare}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
              <polyline points="16 6 12 2 8 6"/>
              <line x1="12" y1="2" x2="12" y2="15"/>
            </svg>
            {shareType === 'copy' ? 'Copier le lien' : 'Partager sur le profil'}
          </button>
        </div>
      </div>
    </>
  );
};

export default ShareModal;