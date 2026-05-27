import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AuthState } from '../types';

interface AuthStore extends AuthState {
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setLoading: (isLoading: boolean) => void;
  setDeviceVerified: (verified: boolean) => void;
  login: (user: User, token: string) => void;
  logout: () => void;
  restoreAuth: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      token: null,
      deviceVerified: false,

      setUser: (user) => {
        // Normalize role to lowercase for consistent comparison
        const normalizedUser = user ? {
          ...user,
          role: (user.role?.toLowerCase() || 'employee') as User['role'],
          // Build name from first_name/last_name if name field is missing
          name: user.name || (`${user.first_name || ''} ${user.last_name || ''}`.trim()) || user.email,
          // Map backend snake_case employee_id → camelCase employeeId
          employeeId: user.employeeId || (user as any).employee_id || '',
        } : null;
        set({ user: normalizedUser, isAuthenticated: !!user });
      },
      setToken: (token) => {
        if (token) {
          localStorage.setItem('auth_token', token);
        } else {
          localStorage.removeItem('auth_token');
        }
        set({ token });
      },
      setLoading: (isLoading) => set({ isLoading }),
      setDeviceVerified: (deviceVerified) => set({ deviceVerified }),

      login: (user, token) => {
        localStorage.setItem('auth_token', token);
        // Normalize role to lowercase for consistent comparison
        const normalizedUser = {
          ...user,
          role: (user.role?.toLowerCase() || 'employee') as User['role'],
          // Build name from first_name/last_name if name field is missing
          name: user.name || (`${user.first_name || ''} ${user.last_name || ''}`.trim()) || user.email,
          // Map backend snake_case employee_id → camelCase employeeId
          employeeId: user.employeeId || (user as any).employee_id || '',
        };
        set({
          user: normalizedUser,
          token,
          isAuthenticated: true,
          deviceVerified: true,
        });
      },

      logout: () => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth-storage');
        sessionStorage.removeItem('auth_email');
        sessionStorage.removeItem('auth_temp_token');
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          deviceVerified: false,
        });
      },

      restoreAuth: () => {
        // This is called during hydration
        const token = localStorage.getItem('auth_token');
        if (!token) {
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            deviceVerified: false,
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // Validate token exists after hydration
        if (state) {
          const token = localStorage.getItem('auth_token');
          if (!token && state.isAuthenticated) {
            state.isAuthenticated = false;
            state.user = null;
            state.token = null;
          }
        }
      },
    }
  )
);
