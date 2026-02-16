import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useRouter, useSegments } from 'expo-router';
import api, { setAccessToken } from '@/lib/api/client';

type UserRole = 'CLIENT' | 'SHOP' | 'PARTS_STORE';

interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  avatarUrl?: string;
  shopProfile?: { id: string; companyName: string };
  partsStoreProfile?: { id: string; companyName: string };
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role: UserRole;
  companyName?: string;
  cnpj?: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    (async () => {
      try {
        const refreshToken = await SecureStore.getItemAsync('refreshToken');
        if (!refreshToken) { setIsLoading(false); return; }
        const { data } = await api.post('/api/auth/refresh', { refreshToken });
        setAccessToken(data.data.accessToken);
        await SecureStore.setItemAsync('refreshToken', data.data.refreshToken);
        const meRes = await api.get('/api/auth/me');
        setUser(meRes.data.data);
      } catch {
        await SecureStore.deleteItemAsync('refreshToken');
        setAccessToken(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const inAuth = segments[0] === '(auth)';
    if (!user && !inAuth) router.replace('/login');
    else if (user && inAuth) {
      router.replace(user.role === 'SHOP' ? '/(shop)/' : '/(client)/');
    }
  }, [user, isLoading, segments]);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    setAccessToken(data.data.accessToken);
    await SecureStore.setItemAsync('refreshToken', data.data.refreshToken);
    setUser(data.data.user);
  }, []);

  const register = useCallback(async (registerData: RegisterData) => {
    const { data } = await api.post('/api/auth/register', registerData);
    setAccessToken(data.data.accessToken);
    await SecureStore.setItemAsync('refreshToken', data.data.refreshToken);
    setUser(data.data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      const refreshToken = await SecureStore.getItemAsync('refreshToken');
      if (refreshToken) await api.post('/api/auth/logout', { refreshToken });
    } catch {} finally {
      setAccessToken(null);
      await SecureStore.deleteItemAsync('refreshToken');
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
