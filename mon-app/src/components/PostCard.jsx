import { useState } from 'react';
import '../Styles/PostCard.css';

const PostCard = ({ post, currentUserId, friendshipStatus, onLike, onAddComment, onShare, onFollowUser }) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareType, setShareType] = useState('feed');
  const [shareComment, setShareComment] = useState('');
  
  const isOwnPost = post.userId === currentUserId || post.auteur?.id === currentUserId;
  
  const handleLike = () => {
    onLike(post.id);
  };
  
  const handleComment = () => {
    if (commentText.trim()) {
      onAddComment(post.id, commentText);
      setCommentText('');
    }
  };
  
  const handleShare = () => {
    onShare(post.id, shareType, shareComment);
    setShowShareModal(false);
    setShareComment('');
  };

  const handleFollowClick = () => {
    const userId = post.userId || post.auteur?.id;
    if (userId && onFollowUser) {
      onFollowUser(userId);
    }
  };

  // Déterminer le statut du bouton de suivi
  const getFollowButtonContent = () => {
    if (!friendshipStatus) {
      return { text: '+ Suivre', className: 'follow-btn', icon: '+' };
    }
    
    switch (friendshipStatus) {
      case 'pending':
        return { text: 'En attente', className: 'follow-btn pending', icon: '' };
      case 'accepted':
        return { text: 'Amis', className: 'follow-btn friends', icon: '✓' };
      case 'none':
      default:
        return { text: '+ Suivre', className: 'follow-btn', icon: '+' };
    }
  };

  const followButton = getFollowButtonContent();
  
  return (
    <>
      <div className="post-card" data-post-id={post.id}>
        <div className="post-header">
          <div className="post-avatar">
            {post.avatar || post.auteur?.prenom?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="post-user-info">
            <div className="post-username">
              {post.username || `${post.auteur?.prenom} ${post.auteur?.nom}`}
            </div>
            <div className="post-time">{post.time}</div>
          </div>
          
          {/* Bouton Suivre - uniquement si ce n'est pas votre post */}
          {!isOwnPost && onFollowUser && (
            <button 
              className={followButton.className}
              onClick={handleFollowClick}
              disabled={friendshipStatus === 'pending' || friendshipStatus === 'accepted'}
            >
              <span className="follow-btn-icon">{followButton.icon}</span>
              <span className="follow-btn-text">{followButton.text}</span>
            </button>
          )}
          
          <div className="post-options">⋯</div>
        </div>
        
        <div className="post-content">
          {post.isShared && post.originalPost ? (
            <>
              <div className="post-text">{post.text}</div>
              {post.tags && post.tags.length > 0 && (
                <div className="post-tags">
                  {post.tags.map((tag, i) => (
                    <span key={i} className="post-tag">{tag}</span>
                  ))}
                </div>
              )}
              <div className="original-post-preview">
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                  <div className="post-avatar" style={{ width: '30px', height: '30px', fontSize: '14px', marginRight: '8px' }}>
                    {post.originalPost.avatar}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '14px' }}>{post.originalPost.username}</div>
                </div>
                <div style={{ fontSize: '14px', marginBottom: '8px' }}>{post.originalPost.text}</div>
                {post.originalPost.image && (
                  <img src={post.originalPost.image} alt="Original" style={{ width: '100%', borderRadius: '6px', marginTop: '8px' }} />
                )}
              </div>
            </>
          ) : (
            <>
              <div className="post-text">{post.text || post.contenu_texte}</div>
              {post.tags && post.tags.length > 0 && (
                <div className="post-tags">
                  {post.tags.map((tag, i) => (
                    <span key={i} className="post-tag">{tag}</span>
                  ))}
                </div>
              )}
              {post.image && <img src={post.image} className="post-image" alt="Publication" />}
              {post.video && (
                <video controls className="post-video">
                  <source src={post.video} type="video/mp4" />
                </video>
              )}
            </>
          )}
        </div>
        
        <div className="post-stats">
          <span>{post.likes || post.nombre_likes || 0} likes</span>
          <span>{post.comments?.length || 0} commentaires</span>
          <span>{post.shares || 0} partages</span>
        </div>
        
        <div className="post-actions-bar">
          <div className={`post-action ${post.liked ? 'liked' : ''}`} onClick={handleLike}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill={post.liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
            <span>Like</span>
          </div>
          <div className="post-action" onClick={() => setShowComments(!showComments)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <span>Commenter</span>
          </div>
          <div className="post-action" onClick={() => setShowShareModal(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
              <polyline points="16 6 12 2 8 6"/>
              <line x1="12" y1="2" x2="12" y2="15"/>
            </svg>
            <span>Partager</span>
          </div>
        </div>
        
        {showComments && (
          <div className="comments-section">
            {post.comments && post.comments.map(comment => (
              <div key={comment.id} className="comment">
                <div className="comment-avatar">{comment.avatar}</div>
                <div className="comment-content">
                  <div className="comment-header">
                    <div className="comment-author">{comment.username}</div>
                    <div className="comment-time">{comment.time}</div>
                  </div>
                  <div className="comment-text">{comment.text}</div>
                </div>
              </div>
            ))}
            <div className="add-comment">
              <input 
                type="text" 
                className="comment-input" 
                placeholder="Ajouter un commentaire..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleComment()}
              />
              <button className="comment-btn" onClick={handleComment}>Publier</button>
            </div>
          </div>
        )}
      </div>
      
      {/* Modal de partage */}
      {showShareModal && (
        <>
          <div className="settings-overlay show" onClick={() => setShowShareModal(false)}></div>
          <div className="share-modal show">
            <div className="share-modal-header">
              <div className="share-modal-title">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                  <polyline points="16 6 12 2 8 6"/>
                  <line x1="12" y1="2" x2="12" y2="15"/>
                </svg>
                <span style={{ marginLeft: '8px' }}>Partager cette publication</span>
              </div>
              <button className="share-modal-close" onClick={() => setShowShareModal(false)}>×</button>
            </div>
            
            <div className="share-options">
              <div 
                className={`share-option ${shareType === 'feed' ? 'selected' : ''}`}
                onClick={() => setShareType('feed')}
              >
                <div className="share-option-icon">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                    <polyline points="9 22 9 12 15 12 15 22"/>
                  </svg>
                </div>
                <div className="share-option-text">Partager sur le fil</div>
                <div className="share-option-description">Ajoute cette publication à votre profil</div>
              </div>
              
              <div 
                className={`share-option ${shareType === 'copy' ? 'selected' : ''}`}
                onClick={() => setShareType('copy')}
              >
                <div className="share-option-icon">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                </div>
                <div className="share-option-text">Copier le lien</div>
                <div className="share-option-description">Pour partager ailleurs</div>
              </div>
            </div>
            
            <div className="share-comment">
              <textarea 
                placeholder="Ajouter un commentaire (optionnel)..."
                value={shareComment}
                onChange={(e) => setShareComment(e.target.value)}
              />
            </div>
            
            <div className="share-actions">
              <button className="share-action cancel" onClick={() => setShowShareModal(false)}>
                Annuler
              </button>
              <button className="share-action confirm" onClick={handleShare}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                  <polyline points="16 6 12 2 8 6"/>
                  <line x1="12" y1="2" x2="12" y2="15"/>
                </svg>
                {shareType === 'feed' ? 'Partager sur le fil' : 'Copier le lien'}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default PostCard;