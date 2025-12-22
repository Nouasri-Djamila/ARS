import axios from "axios";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";
import { useContext } from "react";
import AuthContext from "../context/AuthContext";

const baseURL = "http://127.0.0.1:8000/api/";

const useAxios = () => {
    const { authTokens, setUser, setAuthTokens, logoutUser } = useContext(AuthContext);

    const axiosInstance = axios.create({
        baseURL,
        headers: {
            Authorization: authTokens?.access
                ? `Bearer ${authTokens.access}`
                : null
        }
    });

    axiosInstance.interceptors.request.use(
        async req => {
            if (!authTokens) return req;

            try {
                const decoded = jwtDecode(authTokens.access);
                const isExpired = dayjs.unix(decoded.exp).diff(dayjs()) < 1;

                if (!isExpired) return req;

                // Token expiré, essayer de le rafraîchir
                const response = await axios.post(`${baseURL}token/refresh/`, {
                    refresh: authTokens.refresh
                });

                localStorage.setItem("authTokens", JSON.stringify(response.data));
                setAuthTokens(response.data);
                setUser(jwtDecode(response.data.access));

                req.headers.Authorization = `Bearer ${response.data.access}`;
                return req;
            } catch (error) {
                console.error("Error refreshing token:", error);
                // Si le refresh échoue, déconnecter l'utilisateur
                logoutUser();
                return Promise.reject(error);
            }
        },
        error => Promise.reject(error)
    );

    return axiosInstance;
};

export default useAxios;