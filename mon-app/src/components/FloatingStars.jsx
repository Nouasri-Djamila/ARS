// src/components/FloatingStars.jsx
import { useEffect } from 'react';
import '../Styles/FloatingStars.css';

const FloatingStars = () => {
  useEffect(() => {
    const starsContainer = document.getElementById('floating-stars-container');
    if (!starsContainer) return;
    
    const starCount = 100;
    
    for (let i = 0; i < starCount; i++) {
      const star = document.createElement('div');
      star.classList.add('star');
      
      const size = Math.random() * 3;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 100}%`;
      
      star.style.animationDelay = `${Math.random() * 5}s`;
      
      starsContainer.appendChild(star);
    }
    
    // Nettoyage
    return () => {
      if (starsContainer) {
        starsContainer.innerHTML = '';
      }
    };
  }, []);
  
  return <div className="floating-stars" id="floating-stars-container"></div>;
};

export default FloatingStars;