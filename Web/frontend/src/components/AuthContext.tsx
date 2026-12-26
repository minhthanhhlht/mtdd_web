import { createContext, useContext } from 'react';
import type { AuthUser } from '../api';

export interface AuthContextValue {
  user: AuthUser | null;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  reload: async () => {},
  logout: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
