import React, { createContext, useContext, useEffect, useState } from 'react';
import {
    loginAPI,
    registerAPI,
    getMeAPI,
    updateProfileAPI
} from '../services/authService.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            setUser(null);
            setLoading(false);
            return;
        }
        try {
            const data = await getMeAPI();
            setUser(data.user);
        } catch {
            localStorage.removeItem('token');
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshUser();
        const onUnauthorized = () => {
            setUser(null);
            setLoading(false);
        };
        window.addEventListener('clb:unauthorized', onUnauthorized);
        return () => window.removeEventListener('clb:unauthorized', onUnauthorized);
    }, []);

    const login = async (email, password) => {
        const data = await loginAPI(email, password);
        localStorage.setItem('token', data.token);
        setUser(data.user);
        return data;
    };

    const register = async (fullName, email, password, extra = {}) => {
        return await registerAPI(fullName, email, password, extra);
    };

    const updateProfile = async (payload) => {
        const data = await updateProfileAPI(payload);
        if (data?.user) setUser(data.user);
        return data;
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
    };

    const isAdmin = user?.role === 'admin';
    const isLeader = user?.role === 'board_leader';
    const isOrganizer = isAdmin || isLeader;

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                register,
                logout,
                refreshUser,
                updateProfile,
                isAdmin,
                isLeader,
                isOrganizer,
                isMember: user?.role === 'member'
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
