import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Spinner } from '@astryxdesign/core/Spinner';
import { getMe, logout as apiLogout, type AuthUser } from '../api';
import ForceChangePassword from '../pages/ForceChangePassword';
import Login from '../pages/Login';
import { AuthContext } from './AuthContext';

interface GateState {
  loading: boolean;
  error: string;
  user: AuthUser | null;
  needsSetup: boolean;
  canSetup: boolean;
}

export default function AuthGate({ children }: { children: ReactNode }) {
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
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="md" label="Đang tải..." />
      </div>
    );
  }
  if (state.error && !state.user) {
    return (
      <div className="m-6">
        <Banner status="error" title={state.error} />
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
