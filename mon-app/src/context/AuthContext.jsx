import { createContext, useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";
import Swal from 'sweetalert2';

const AuthContext = createContext();

export default AuthContext;

export const AuthProvider = ({ children }) => {
    const navigate = useNavigate();

    // Initialisation sécurisée des tokens
    const [authTokens, setAuthTokens] = useState(() => {
        const tokens = localStorage.getItem("authTokens");
        if (tokens) {
            try {
                return JSON.parse(tokens);
            } catch (error) {
                console.error("Error parsing tokens:", error);
                localStorage.removeItem("authTokens");
                return null;
            }
        }
        return null;
    });

    // Initialisation sécurisée de l'utilisateur
    const [user, setUser] = useState(() => {
        const tokens = localStorage.getItem("authTokens");
        if (tokens) {
            try {
                const parsedTokens = JSON.parse(tokens);
                if (parsedTokens?.access) {
                    return jwtDecode(parsedTokens.access);
                }
            } catch (error) {
                console.error("Error decoding token:", error);
                localStorage.removeItem("authTokens");
            }
        }
        return null;
    });

    const [loading, setLoading] = useState(true);

    // ==================== LOGIN ====================
    const loginUser = async (email, password) => {
        try {
            const response = await fetch("http://127.0.0.1:8000/api/token/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();

            if (response.ok) {
                if (data.access && data.refresh) {
                    // Stocker les tokens
                    setAuthTokens(data);
                    setUser(jwtDecode(data.access));
                    localStorage.setItem("authTokens", JSON.stringify(data));
                    
                    // Navigation et notification
                    navigate("/");
                    Swal.fire({
                        title: `Bienvenue ${data.user?.prenom || ''}!`,
                        icon: "success",
                        toast: true,
                        timer: 3000,
                        position: 'top-right',
                        timerProgressBar: true,
                        showConfirmButton: false
                    });
                    
                    return { success: true };
                } else {
                    throw new Error("Tokens manquants dans la réponse");
                }
            } else {
                // Erreur d'authentification
                const errorMsg = data.detail || data.error || "Email ou mot de passe incorrect";
                
                Swal.fire({
                    title: errorMsg,
                    icon: "error",
                    toast: true,
                    timer: 4000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false
                });
                
                return { success: false, error: errorMsg };
            }
        } catch (error) {
            console.error("Login error:", error);
            Swal.fire({
                title: "Erreur de connexion au serveur",
                text: "Vérifiez que le backend est lancé",
                icon: "error",
                toast: true,
                timer: 4000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false
            });
            
            return { success: false, error: error.message };
        }
    };

    // ==================== REGISTER ====================
    const registerUser = async (nom, email, prenom, password, password2) => {
        try {
            const response = await fetch("http://127.0.0.1:8000/api/register/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ nom, email, prenom, password, password2 })
            });
            
            const data = await response.json();

            if (response.ok) {
                // Inscription réussie
                navigate('/login');
                Swal.fire({
                    title: "Inscription réussie!",
                    text: "Vous pouvez maintenant vous connecter",
                    icon: "success",
                    toast: true,
                    timer: 4000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false
                });
                
                return { success: true };
            } else {
                // Erreurs de validation
                let errorMessage = "Une erreur est survenue";
                
                if (data.email) {
                    errorMessage = Array.isArray(data.email) ? data.email[0] : data.email;
                } else if (data.password) {
                    errorMessage = Array.isArray(data.password) ? data.password[0] : data.password;
                } else if (data.password2) {
                    errorMessage = Array.isArray(data.password2) ? data.password2[0] : data.password2;
                } else if (data.nom) {
                    errorMessage = Array.isArray(data.nom) ? data.nom[0] : data.nom;
                } else if (data.prenom) {
                    errorMessage = Array.isArray(data.prenom) ? data.prenom[0] : data.prenom;
                }
                
                Swal.fire({
                    title: errorMessage,
                    icon: "error",
                    toast: true,
                    timer: 4000,
                    position: 'top-right',
                    timerProgressBar: true,
                    showConfirmButton: false
                });
                
                return { success: false, error: errorMessage };
            }
        } catch (error) {
            console.error("Register error:", error);
            Swal.fire({
                title: "Erreur de connexion au serveur",
                icon: "error",
                toast: true,
                timer: 4000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false
            });
            
            return { success: false, error: error.message };
        }
    };

    // ==================== LOGOUT ====================
    const logoutUser = async () => {
        try {
            // Optionnel : Blacklister le token côté serveur
            if (authTokens?.refresh) {
                await fetch("http://127.0.0.1:8000/api/logout/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${authTokens.access}`
                    },
                    body: JSON.stringify({ refresh: authTokens.refresh })
                });
            }
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            // Nettoyer l'état local
            setAuthTokens(null);
            setUser(null);
            localStorage.removeItem("authTokens");
            navigate('/login');
            
            Swal.fire({
                title: "Déconnexion réussie",
                icon: "success",
                toast: true,
                timer: 3000,
                position: 'top-right',
                timerProgressBar: true,
                showConfirmButton: false
            });
        }
    };

    const contextData = {
        user,
        setUser,
        authTokens,
        setAuthTokens,
        registerUser,
        loginUser,
        logoutUser
    };

    useEffect(() => {
        setLoading(false);
    }, []);

    return (
        <AuthContext.Provider value={contextData}>
            {loading ? null : children}
        </AuthContext.Provider>
    );
};