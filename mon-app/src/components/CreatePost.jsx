import { useState, useContext, useEffect } from 'react';
import AuthContext from '../context/AuthContext';
import '../Styles/CreatePost.css';

const CreatePost = ({ onCreatePost }) => {
  const { authTokens } = useContext(AuthContext);
  const [postText, setPostText] = useState('');
  const [categorie, setCategorie] = useState('');
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [popularTags, setPopularTags] = useState([]);
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    fetchCategories();
  }, []);
  
  useEffect(() => {
    if (categorie) {
      fetchPopularTags(categorie);
    } else {
      setPopularTags(['#astronomie', '#science', '#sport', '#art', '#technologie', '#photo']);
    }
  }, [categorie]);
  
  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/categories/');
      const data = await response.json();
      if (data.success) {
        setCategories(data.categories);
      }
    } catch (error) {
      console.error('Erreur chargement catégories:', error);
    }
  };
  
  const fetchPopularTags = async (cat) => {
    try {
      const response = await fetch(`http://localhost:8000/api/tags/popular/?categorie=${cat}&limit=6`);
      const data = await response.json();
      if (data.success) {
        setPopularTags(data.tags.map(t => t.tag));
      }
    } catch (error) {
      console.error('Erreur tags populaires:', error);
    }
  };
  
  const addTag = (tagText) => {
    let cleanedTag = tagText.trim();
    if (!cleanedTag.startsWith('#')) {
      cleanedTag = '#' + cleanedTag;
    }
    cleanedTag = cleanedTag.substring(0, 20);
    
    if (!tags.includes(cleanedTag) && cleanedTag.length > 1) {
      setTags([...tags, cleanedTag]);
    }
  };
  
  const removeTag = (index) => {
    setTags(tags.filter((_, i) => i !== index));
  };
  
  const handleTagInput = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (tagInput.trim()) {
        const newTags = tagInput.split(',').map(t => t.trim()).filter(t => t);
        newTags.forEach(tag => addTag(tag));
        setTagInput('');
      }
    }
  };
  
  const handleMediaSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const mediaType = file.type.startsWith('image/') ? 'image' : 
                     file.type.startsWith('video/') ? 'video' : null;
    
    if (!mediaType) {
      alert('Veuillez sélectionner une image ou une vidéo');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedMedia({ type: mediaType, file });
      setMediaPreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };
  
  const clearMedia = () => {
    setSelectedMedia(null);
    setMediaPreview(null);
  };
  
  const handleSubmit = async () => {
    // Validations
    if (!categorie) {
      alert('Veuillez sélectionner une catégorie');
      return;
    }
    
    if (!postText.trim() && !selectedMedia) {
      alert('Veuillez ajouter du texte ou un média');
      return;
    }
    
    setLoading(true);
    
    try {
      // Préparer les données
      const formData = new FormData();
      formData.append('contenu_texte', postText);
      formData.append('categorie', categorie);
      
      // Ajouter les tags (sans #)
      const cleanTags = tags.map(t => t.replace('#', ''));
      formData.append('tags', JSON.stringify(cleanTags));
      
      // Ajouter l'image si présente
      if (selectedMedia?.file) {
        formData.append('image', selectedMedia.file);
      }
      
      // Envoyer au backend
      const response = await fetch('http://localhost:8000/api/posts/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authTokens?.access}`
        },
        body: formData
      });
      
      const createdPost = await response.json();
      
      if (response.ok) {
        // ✅ CORRECTION: Envoyer le post créé au parent
        if (onCreatePost) {
          onCreatePost(createdPost);
        }
        
        // Réinitialiser le formulaire
        setPostText('');
        setCategorie('');
        setTags([]);
        setTagInput('');
        clearMedia();
        
        alert('Post publié avec succès!');
      } else {
        alert('Erreur lors de la publication: ' + JSON.stringify(createdPost.errors || createdPost.error));
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur lors de la publication');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <section className="create-post">
      <textarea 
        className="post-input"
        placeholder="Partagez vos idées avec l'univers..."
        value={postText}
        onChange={(e) => setPostText(e.target.value)}
      />
      
      <div className="category-selector">
        <div className="category-label">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 6v6l4 2"/>
          </svg>
          <span>Catégorie <span className="required">*</span></span>
        </div>
        <select 
          className="category-select"
          value={categorie}
          onChange={(e) => setCategorie(e.target.value)}
        >
          <option value="">Sélectionnez une catégorie...</option>
          {categories.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>
      
      <div className="tags-input-container">
        <div className="tags-input-label">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
            <line x1="7" y1="7" x2="7.01" y2="7"/>
          </svg>
          <span>Tags (optionnel)</span>
        </div>
        <input 
          type="text" 
          className="tags-input"
          placeholder="Ajoutez des tags (ex: #astronomie, #galaxie)"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={handleTagInput}
          onBlur={() => {
            if (tagInput.trim()) {
              const newTags = tagInput.split(',').map(t => t.trim()).filter(t => t);
              newTags.forEach(tag => addTag(tag));
              setTagInput('');
            }
          }}
        />
        {popularTags.length > 0 && (
          <div className="tags-hint">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <span>Tags populaires : {popularTags.map((tag, i) => (
              <span 
                key={i}
                className="highlight tag-suggestion" 
                onClick={() => addTag(tag)}
                style={{ cursor: 'pointer', marginLeft: '5px' }}
              >
                {tag}
              </span>
            ))}</span>
          </div>
        )}
        {tags.length > 0 && (
          <div className="tags-display">
            {tags.map((tag, index) => (
              <div key={index} className="tag">
                {tag}
                <span className="remove-tag" onClick={() => removeTag(index)}>×</span>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {mediaPreview && (
        <div className="media-preview">
          {selectedMedia?.type === 'image' ? (
            <img src={mediaPreview} alt="Preview" />
          ) : (
            <video controls src={mediaPreview} />
          )}
          <button className="remove-media" onClick={clearMedia}>×</button>
        </div>
      )}
      
      <div className="post-actions">
        <div className="action-icons">
          <label htmlFor="mediaInput" className="icon" title="Ajouter une photo/vidéo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21 15 16 10 5 21"/>
            </svg>
          </label>
          <input 
            type="file" 
            id="mediaInput" 
            accept="image/*, video/*"
            style={{ display: 'none' }}
            onChange={handleMediaSelect}
          />
        </div>
        <button 
          className="btn" 
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? 'Publication...' : 'Publier'}
        </button>
      </div>
    </section>
  );
};

export default CreatePost;