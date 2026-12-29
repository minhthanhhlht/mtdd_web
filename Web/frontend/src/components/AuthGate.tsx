import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getMe, logout as apiLogout, type AuthUser } from '../api';
import ForceChangePassword from '../pages/ForceChangePassword';
import Login from '../pages/Login';
import { AuthContext } from './AuthContext';
import { Alert, useTheme } from './ui';
import { syncThemeFromServer } from './ui/ThemeToggle';

interface GateState {
  loading: boolean;
  error: string;
  user: AuthUser | null;
  needsSetup: boolean;
  canSetup: boolean;
}

export default function AuthGate({ children }: { children: ReactNode }) {
  useTheme();
  const [state, setState] = useState<GateState>({
    loading: true,
    error: '',
    user: null,
    needsSetup: false,
    canSetup: false,
  });

  const reload = useCallback(async () => {
    try {
      const data = await getMe();
      (window as unknown as { __mtddAuthed?: boolean }).__mtddAuthed = Boolean(data.user);
      const s = data.user?.settings;
      if (s?.theme) syncThemeFromServer(s.theme);
      if (s?.storageViewMode) {
        try { localStorage.setItem('storageViewMode', s.storageViewMode); } catch { /* ignore */ }
      }
      if (s?.pageSize) {
        try { localStorage.setItem('pageSize', String(s.pageSize)); } catch { /* ignore */ }
      }
      setState({
        loading: false,
        error: '',
        user: data.user,
        needsSetup: data.needs_setup,
        canSetup: data.can_setup,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Có lỗi xảy ra';
      setState((s) => ({ ...s, loading: false, error: message }));
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    window.addEventListener('auth-expired', reload);
    window.addEventListener('password-required', reload);
    return () => {
      window.removeEventListener('auth-expired', reload);
      window.removeEventListener('password-required', reload);
    };
  }, [reload]);

  const logout = useCallback(async () => {
    await apiLogout().catch(() => null);
    await reload();
  }, [reload]);

  const value = useMemo(() => ({ user: state.user, reload, logout }), [state.user, reload, logout]);

  if (state.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-fg-muted">
        <div className="flex items-center gap-2 text-sm">
          <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span>Đang tải...</span>
        </div>
      </div>
    );
  }
  if (state.error && !state.user) {
    return (
      <div className="m-6">
        <Alert tone="danger" title="Lỗi kết nối">
          {state.error}
        </Alert>
      </div>
    );
  }
  if (!state.user) {
    return <Login needsSetup={state.needsSetup} canSetup={state.canSetup} onDone={reload} />;
  }
  if (state.user.bat_buoc_doi_mat_khau) {
    return (
      <AuthContext.Provider value={value}>
        <ForceChangePassword />
      </AuthContext.Provider>
    );
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
