import React, { useState } from 'react';
import '../Styles/EditProfileModal.css';

const EditProfileModal = ({ isOpen, onClose, profile, onSave }) => {
  // ✅ Initialisation directe sans useEffect
  const [formData, setFormData] = useState({
    prenom: profile?.prenom || '',
    nom: profile?.nom || '',
    bio: profile?.bio || '',
    centres_interet: profile?.centres_interet || [],
  });
  
  const [interestInput, setInterestInput] = useState('');

  // ✅ Fonction pour réinitialiser le formulaire
  const resetForm = () => {
    setFormData({
      prenom: profile?.prenom || '',
      nom: profile?.nom || '',
      bio: profile?.bio || '',
      centres_interet: profile?.centres_interet || [],
    });
    setInterestInput('');
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddInterest = () => {
    const interestValue = interestInput.trim();
    if (!interestValue) return;

    const interestsToAdd = interestValue.split(',').map(i => {
      const cleaned = i.trim();
      return cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    }).filter(i => i.length > 1);

    const newInterests = [...formData.centres_interet];
    interestsToAdd.forEach(interest => {
      if (!newInterests.includes(interest) && interest.length <= 20) {
        newInterests.push(interest);
      }
    });

    setFormData({ ...formData, centres_interet: newInterests });
    setInterestInput('');
  };

  const handleRemoveInterest = (index) => {
    const newInterests = formData.centres_interet.filter((_, i) => i !== index);
    setFormData({ ...formData, centres_interet: newInterests });
  };

  const handleInterestKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddInterest();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  // ✅ Gestion de la fermeture avec réinitialisation
  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Modifier le profil</h2>
          <button className="close-modal" onClick={handleClose}>&times;</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Prénom</label>
            <input
              type="text"
              name="prenom"
              className="form-input"
              value={formData.prenom}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Nom</label>
            <input
              type="text"
              name="nom"
              className="form-input"
              value={formData.nom}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Bio</label>
            <textarea
              name="bio"
              className="form-textarea"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Décrivez-vous en quelques mots..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Intérêts et passions</label>
            <input
              type="text"
              className="form-input"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={handleInterestKeyDown}
              onBlur={handleAddInterest}
              placeholder="Ajoutez vos centres d'intérêt"
            />
            
            {formData.centres_interet.length > 0 && (
              <div className="interests-display">
                {formData.centres_interet.map((interest, index) => (
                  <div 
                    key={index} 
                    className="interest-tag"
                    onClick={() => handleRemoveInterest(index)}
                  >
                    {interest}
                    <span className="remove-tag">×</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Annuler
            </button>
            <button type="submit" className="btn btn-primary">
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfileModal;