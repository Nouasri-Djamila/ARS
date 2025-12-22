// src/pages/Register/Register.jsx
import { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import FloatingStars from '../../components/FloatingStars';
import ThemeToggle from '../../components/ThemeToggle';
import './Register.css';

const Register = () => {
  const { registerUser, user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    password: '',
    password2: ''
  });
  
  const [errors, setErrors] = useState({
    nom: false,
    prenom: false,
    email: false,
    password: false,
    password2: false
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPassword2, setShowPassword2] = useState(false);
  
  // Rediriger si déjà connecté
  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);
  

    
  
  // Validation email
  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };
  
  // Gestion des changements dans le formulaire
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Masquer l'erreur quand l'utilisateur commence à corriger
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: false }));
    }
  };
  
  // Validation du formulaire
  const validateForm = () => {
    const newErrors = {
      nom: formData.nom.trim().length < 2,
      prenom: formData.prenom.trim().length < 2,
      email: !validateEmail(formData.email),
      password: formData.password.length < 8,
      password2: formData.password !== formData.password2 || formData.password2.length === 0
    };
    
    setErrors(newErrors);
    return !Object.values(newErrors).includes(true);
  };
  
  // Soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const result = await registerUser(
        formData.nom,
        formData.email,
        formData.prenom,
        formData.password,
        formData.password2
      );
      
      if (!result.success) {
        // L'erreur est déjà gérée dans registerUser avec SweetAlert
        setIsSubmitting(false);
      }
      // Si succès, la redirection vers /login est gérée dans registerUser
    } catch (error) {
      console.error('Erreur d\'inscription:', error);
      setIsSubmitting(false);
    }
  };
  
  // Toggle password visibility
  const togglePasswordVisibility = (field) => {
    if (field === 'password') {
      setShowPassword(!showPassword);
    } else {
      setShowPassword2(!showPassword2);
    }
  };
  
  // Obtenir la classe de force du mot de passe

  
  return (
    <div className="auth-page">
      <ThemeToggle />
      <FloatingStars />
      
      <div className="auth-container">
        {/* Logo */}
        <div className="auth-logo">
          <span className="logo-icon">✦</span>
          <div className="logo-text">Nebula</div>
        </div>
        
        {/* Carte d'inscription */}
        <div className="auth-card">
          <h2 className="auth-title">Inscription</h2>
          <p className="auth-subtitle">Rejoignez notre communauté spatiale</p>
          
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="prenom">
                  Prénom
                </label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    className={`form-input ${errors.prenom ? 'error' : ''}`}
                    id="prenom"
                    name="prenom"
                    placeholder="Votre prénom"
                    value={formData.prenom}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    required
                    autoComplete="given-name"
                  />
                  <span className="input-icon">👤</span>
                </div>
                {errors.prenom && (
                  <div className="error-message show">
                    Le prénom doit contenir au moins 2 caractères
                  </div>
                )}
              </div>
              
              <div className="form-group">
                <label className="form-label" htmlFor="nom">
                  Nom
                </label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    className={`form-input ${errors.nom ? 'error' : ''}`}
                    id="nom"
                    name="nom"
                    placeholder="Votre nom"
                    value={formData.nom}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    required
                    autoComplete="family-name"
                  />
                  <span className="input-icon">👤</span>
                </div>
                {errors.nom && (
                  <div className="error-message show">
                    Le nom doit contenir au moins 2 caractères
                  </div>
                )}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Adresse e-mail
              </label>
              <div className="input-wrapper">
                <input
                  type="email"
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  id="email"
                  name="email"
                  placeholder="votre@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                  autoComplete="email"
                />
                <span className="input-icon">📧</span>
              </div>
              {errors.email && (
                <div className="error-message show">
                  Veuillez entrer une adresse e-mail valide
                </div>
              )}
            </div>
            
            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Mot de passe
              </label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  id="password"
                  name="password"
                  placeholder="Créez un mot de passe (min. 8 caractères)"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => togglePasswordVisibility('password')}
                  tabIndex="-1"
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              

              
              {errors.password && (
                <div className="error-message show">
                  Le mot de passe doit contenir au moins 8 caractères
                </div>
              )}
            </div>
            
            <div className="form-group">
              <label className="form-label" htmlFor="password2">
                Confirmer le mot de passe
              </label>
              <div className="input-wrapper">
                <input
                  type={showPassword2 ? "text" : "password"}
                  className={`form-input ${errors.password2 ? 'error' : ''}`}
                  id="password2"
                  name="password2"
                  placeholder="Confirmez votre mot de passe"
                  value={formData.password2}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => togglePasswordVisibility('password2')}
                  tabIndex="-1"
                >
                  {showPassword2 ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {errors.password2 && (
                <div className="error-message show">
                  Les mots de passe ne correspondent pas
                </div>
              )}
            </div>
            
            <button 
              type="submit" 
              className="submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner"></span>
                  Inscription...
                </>
              ) : (
                'S\'inscrire'
              )}
            </button>
          </form>
          
          <div className="auth-divider">
            <span>ou</span>
          </div>
          
          <div className="auth-switch">
            Déjà un compte ? 
            <Link to="/login" className="auth-link">Se connecter</Link>
          </div>
        </div>
        
        {/* Footer */}
        <div className="auth-footer">
          <p>© 2024 Nebula. Tous droits réservés.</p>
        </div>
      </div>
    </div>
  );
};

export default Register;