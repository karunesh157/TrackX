
import { createContext, useContext, useState } from "react";

import {
    loginUser,
    registerUser,
    saveAuth,
    getAuth,
    logoutUser
} from "../authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

    const [user, setUser] = useState(() => getAuth());

    // Login
    async function login(credentials) {
        const response = await loginUser(credentials);

        saveAuth(response);
        setUser(response);

        return response;
    }

    // Registration
    async function register(userData) {
        const response = await registerUser(userData);

        saveAuth(response);
        setUser(response);

        return response;
    }

    // Logout
    function logout() {
        logoutUser();
        setUser(null);
    }

    // Authentication status
    const isAuthenticated = Boolean(user?.token);

    // Role checking
    const isAdmin = user?.role === "ADMIN";

    const value = {
        user,
        login,
        register,
        logout,
        isAuthenticated,
        isAdmin
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// Custom authentication hook
export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used within AuthProvider"
        );
    }

    return context;
}
