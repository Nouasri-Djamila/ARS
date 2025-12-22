// src/pages/Login/Login.jsx
import { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import FloatingStars from '../../components/FloatingStars';
import ThemeToggle from '../../components/ThemeToggle';
import './Login.css';

const Login = () => {
  const { loginUser, user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  
  const [errors, setErrors] = useState({
    email: false,
    password: false
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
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
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Masquer l'erreur quand l'utilisateur commence à corriger
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: false }));
    }
  };
  
  // Validation du formulaire
  const validateForm = () => {
    const newErrors = {
      email: !validateEmail(formData.email),
      password: formData.password.length < 6
    };
    
    setErrors(newErrors);
    return !newErrors.email && !newErrors.password;
  };
  
  // Soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const result = await loginUser(formData.email, formData.password);
      
      if (!result.success) {
        // L'erreur est déjà gérée dans loginUser avec SweetAlert
        setIsSubmitting(false);
      }
      // Si succès, la redirection est gérée dans loginUser
    } catch (error) {
      console.error('Erreur de connexion:', error);
      setIsSubmitting(false);
    }
  };
  
  // Toggle password visibility
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };
  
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
        
        {/* Carte de connexion */}
        <div className="auth-card">
          <h2 className="auth-title">Connexion</h2>
          <p className="auth-subtitle">Rejoignez votre galaxie d'idées</p>
          
          <form className="auth-form" onSubmit={handleSubmit}>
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
                  placeholder="Votre mot de passe"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={togglePasswordVisibility}
                  tabIndex="-1"
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {errors.password && (
                <div className="error-message show">
                  Le mot de passe doit contenir au moins 6 caractères
                </div>
              )}
            </div>
            
            <div className="form-options">
              <label className="remember-me">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
                <span className="checkbox-label">Se souvenir de moi</span>
              </label>
              <Link to="/forgot-password" className="forgot-password">
                Mot de passe oublié ?
              </Link>
            </div>
            
            <button 
              type="submit" 
              className="submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner"></span>
                  Connexion...
                </>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>
          
          <div className="auth-divider">
            <span>ou</span>
          </div>
          
          <div className="auth-switch">
            Pas encore de compte ? 
            <Link to="/register" className="auth-link">S'inscrire</Link>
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

export default Login;