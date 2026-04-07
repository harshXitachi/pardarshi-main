'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth, googleProvider } from '@/lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';

interface User {
    id: string;
    name: string;
    email: string;
    avatar?: string;
}

interface AuthContextType {
    user: User | null;
    isLoggedIn: boolean;
    isDemo: boolean;
    login: (method: 'google' | 'email') => Promise<void>;
    loginAsDemo: () => void;
    logout: () => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isDemo, setIsDemo] = useState(false);
    const router = useRouter();

    // Listen for real Firebase Auth state changes
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                // Map Google User to our User Interface
                setUser({
                    id: firebaseUser.uid,
                    name: firebaseUser.displayName || 'Anonymous User',
                    email: firebaseUser.email || '',
                    avatar: firebaseUser.photoURL || `https://api.dicebear.com/7.x/notionists/svg?seed=${firebaseUser.uid}&backgroundColor=EBE8E2`,
                });
            } else {
                setUser(null);
            }
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const loginAsDemo = () => {
        setUser({
            id: 'DEMO-USER-001',
            name: 'Demo User',
            email: 'demo@pardarshi.app',
            avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=DemoUser&backgroundColor=EBE8E2',
        });
        setIsDemo(true);
        setIsLoading(false);
    };

    const login = async (method: 'google' | 'email') => {
        setIsLoading(true);
        try {
            if (method === 'google') {
                await signInWithPopup(auth, googleProvider);
                // State will automatically update via onAuthStateChanged
            } else {
                alert("Email authentication is not configured yet. Please use Google Sign In.");
            }
        } catch (error: any) {
            console.error("Firebase Auth Error:", error);
            throw error; // Re-throw to be caught by login page UI
        } finally {
            setIsLoading(false);
        }
    };

    const logout = async () => {
        try {
            if (isDemo) {
                setUser(null);
                setIsDemo(false);
            } else {
                await firebaseSignOut(auth);
            }
            router.push('/');
        } catch (error) {
            console.error("Error signing out:", error);
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            isLoggedIn: !!user,
            isDemo,
            login,
            loginAsDemo,
            logout,
            isLoading
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
