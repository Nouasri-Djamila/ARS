import React, { useState } from 'react';
import '../Styles/PostCardProfile.css';

const PostCard = ({ post, currentUserId, onLike, onComment, onShare, onDelete }) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showOptions, setShowOptions] = useState(false);

  const isOwnPost = post.auteur?.id === currentUserId;

  const handleCommentSubmit = async () => {
    if (commentText.trim()) {
      await onComment(post.id, commentText);
      setCommentText('');
    }
  };

  const handleCommentKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCommentSubmit();
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette publication ?')) {
      await onDelete(post.id);
    }
  };

  const getAvatarContent = () => {
    if (post.auteur?.photo_profil) {
      return <img src={post.auteur.photo_profil} alt="Avatar" />;
    }
    return post.auteur?.prenom?.[0] || 'U';
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return "À l'instant";
    if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} minutes`;
    if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} heures`;
    return `Il y a ${Math.floor(diff / 86400)} jours`;
  };

  return (
    <div className="post-card">
      <div className="post-header">
        <div className="post-avatar">{getAvatarContent()}</div>
        <div className="post-user-info">
          <div className="post-username">
            {post.auteur?.prenom} {post.auteur?.nom}
          </div>
          <div className="post-time">{formatTime(post.date_creation)}</div>
        </div>
        {isOwnPost && (
          <div className="post-options" onClick={() => setShowOptions(!showOptions)}>
            ⋯
            {showOptions && (
              <div className="post-options-menu">
                <div className="post-option" onClick={handleDelete}>Supprimer</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="post-content">
        <div className="post-text">{post.contenu_texte}</div>

        {post.tags && post.tags.length > 0 && (
          <div className="post-tags">
            {post.tags.map((tag, index) => (
              <span key={index} className="post-tag">{tag}</span>
            ))}
          </div>
        )}

        {post.image && (
          <img src={post.image} className="post-image" alt="Post" />
        )}

        {post.video && (
          <video controls className="post-video">
            <source src={post.video} type="video/mp4" />
          </video>
        )}
      </div>

      <div className="post-stats">
        <span>{post.nombre_likes || 0} likes</span>
        <span>{post.comments?.length || 0} commentaires</span>
        <span>{post.shares || 0} partages</span>
      </div>

      <div className="post-actions-bar">
        <div 
          className={`post-action ${post.liked ? 'liked' : ''}`}
          onClick={() => onLike(post.id)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill={post.liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <span>Like</span>
        </div>

        <div className="post-action" onClick={() => setShowComments(!showComments)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span>Commenter</span>
        </div>

        <div className="post-action" onClick={() => onShare(post.id)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
            <polyline points="16 6 12 2 8 6"/>
            <line x1="12" y1="2" x2="12" y2="15"/>
          </svg>
          <span>Partager</span>
        </div>
      </div>

      {showComments && (
        <div className="comments-section">
          {post.comments && post.comments.map((comment) => (
            <div key={comment.id} className="comment">
              <div className="comment-avatar">
                {comment.auteur?.prenom?.[0] || 'U'}
              </div>
              <div className="comment-content">
                <div className="comment-header">
                  <div className="comment-author">
                    {comment.auteur?.prenom} {comment.auteur?.nom}
                  </div>
                  <div className="comment-time">{formatTime(comment.date_creation)}</div>
                </div>
                <div className="comment-text">{comment.contenu_texte}</div>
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
              onKeyPress={handleCommentKeyPress}
            />
            <button className="comment-btn" onClick={handleCommentSubmit}>
              Publier
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PostCard;