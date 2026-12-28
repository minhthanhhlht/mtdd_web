// API client cho phân hệ Hạ tầng & WiFi (mount tại /api/wifi/* trên MTDD server).

async function request<T = unknown>(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/wifi${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Không kết nối được server');
  }

  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    data = { error: text };
  }

  if (res.status === 401) {
    window.dispatchEvent(new Event('auth-expired'));
  }
  if (!res.ok) {
    throw new Error(String(data?.error || data?.message || `HTTP ${res.status}`));
  }
  return data as T;
}

export const wifiApi = {
  health: () => request<{ ok: boolean; connected: boolean; latencyMs?: number | null; error?: string | null; identity?: string; version?: string }>('/health'),

  // Thống kê / realtime
  stats: () => request<Record<string, any>>('/stats'),
  systemPerformance: () => request<Record<string, any>>('/system/performance'),

  // Hotspot Users
  users: () => request<any[]>('/users'),
  profiles: () => request<any[]>('/profiles'),
  createUser: (payload: Record<string, unknown>) => request('/users', { method: 'POST', body: payload }),
  updateUser: (id: string, payload: Record<string, unknown>) =>
    request(`/users/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteUser: (id: string) => request(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  extendUser: (id: string, time: string) =>
    request(`/users/${encodeURIComponent(id)}/extend`, { method: 'POST', body: { time } }),
  resetUser: (id: string) => request(`/users/${encodeURIComponent(id)}/reset`, { method: 'POST' }),

  // Profiles
  createProfile: (payload: Record<string, unknown>) => request('/profiles', { method: 'POST', body: payload }),
  updateProfile: (id: string, payload: Record<string, unknown>) =>
    request(`/profiles/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteProfile: (id: string) => request(`/profiles/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => request<Record<string, any>>('/settings'),
  updateSettings: (payload: Record<string, unknown>) => request('/settings', { method: 'PUT', body: payload }),

  // Sessions & Hosts
  active: () => request<any[]>('/active'),
  disconnect: (id: string) => request(`/active/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  hosts: () => request<any[]>('/hosts'),
  deleteHost: (id: string) => request(`/hosts/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // DHCP
  dhcpServers: () => request<any[]>('/dhcp/servers'),
  dhcpLeases: () => request<any[]>('/dhcp/leases'),
  createDhcpLease: (payload: Record<string, unknown>) => request('/dhcp/leases', { method: 'POST', body: payload }),
  updateDhcpLease: (id: string, payload: Record<string, unknown>) =>
    request(`/dhcp/leases/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  makeDhcpLeaseStatic: (id: string, payload?: Record<string, unknown>) =>
    request(`/dhcp/leases/${encodeURIComponent(id)}/make-static`, { method: 'POST', body: payload }),
  makeDhcpLeaseDynamic: (id: string) =>
    request(`/dhcp/leases/${encodeURIComponent(id)}/make-dynamic`, { method: 'POST' }),
  deleteDhcpLease: (id: string) => request(`/dhcp/leases/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Router Backups & Actions
  getRouterBackups: () => request<any[]>('/router/backups'),
  createRouterBackup: (payload: Record<string, unknown>) =>
    request('/router/backup/create', { method: 'POST', body: payload }),
  deleteRouterBackup: (id: string) => request(`/router/backups/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  rebootRouter: () => request('/router/reboot', { method: 'POST' }),
  shutdownRouter: () => request('/router/shutdown', { method: 'POST' }),
  downloadRouterBackup: async (filename: string) => {
    const res = await fetch(`/api/wifi/router/backups/download/${encodeURIComponent(filename)}`);
    if (!res.ok) {
      const err = (await res.json().catch(() => ({ error: 'Lỗi tải file' }))) as { error?: string };
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  // Proxmox VE
  proxmoxSummary: () => request<Record<string, any>>('/proxmox/summary'),
  proxmoxNodeAction: (command: string) => request('/proxmox/node/action', { method: 'POST', body: { command } }),
  proxmoxNextId: () => request<{ nextid: number }>('/proxmox/nextid'),
  proxmoxTemplates: () => request<any>('/proxmox/templates'),
  proxmoxTasks: (limit = 50) => request<any[]>(`/proxmox/tasks?limit=${encodeURIComponent(limit)}`),
  proxmoxGuestAction: (type: string, vmid: string | number, action: string) =>
    request(`/proxmox/guests/${encodeURIComponent(type)}/${encodeURIComponent(vmid)}/action`, {
      method: 'POST',
      body: { action },
    }),

  // Proxmox VMs
  proxmoxVms: () => request<any[]>('/proxmox/vms'),
  proxmoxVmConfig: (vmid: string | number) => request<Record<string, any>>(`/proxmox/vms/${encodeURIComponent(vmid)}/config`),
  createProxmoxVm: (payload: Record<string, unknown>) => request('/proxmox/vms', { method: 'POST', body: payload }),
  updateProxmoxVm: (vmid: string | number, payload: Record<string, unknown>) =>
    request(`/proxmox/vms/${encodeURIComponent(vmid)}`, { method: 'PUT', body: payload }),
  deleteProxmoxVm: (vmid: string | number, purge = 1) =>
    request(`/proxmox/vms/${encodeURIComponent(vmid)}?purge=${purge ? 1 : 0}`, { method: 'DELETE' }),

  // Proxmox LXCs
  proxmoxLxcs: () => request<any[]>('/proxmox/lxcs'),
  proxmoxLxcConfig: (vmid: string | number) => request<Record<string, any>>(`/proxmox/lxcs/${encodeURIComponent(vmid)}/config`),
  createProxmoxLxc: (payload: Record<string, unknown>) => request('/proxmox/lxcs', { method: 'POST', body: payload }),
  updateProxmoxLxc: (vmid: string | number, payload: Record<string, unknown>) =>
    request(`/proxmox/lxcs/${encodeURIComponent(vmid)}`, { method: 'PUT', body: payload }),
  deleteProxmoxLxc: (vmid: string | number, purge = 1) =>
    request(`/proxmox/lxcs/${encodeURIComponent(vmid)}?purge=${purge ? 1 : 0}`, { method: 'DELETE' }),

  proxmoxConfig: () => request<Record<string, any>>('/proxmox/config'),
  setProxmoxMode: (mode: string) => request('/proxmox/mode', { method: 'POST', body: { mode } }),

  // Home Assistant
  hassSummary: () => request<Record<string, any>>('/hass/summary'),
  hassConfig: () => request<Record<string, any>>('/hass/config'),
  setHassMode: (mode: string) => request('/hass/mode', { method: 'POST', body: { mode } }),
  hassStates: () => request<any[]>('/hass/states'),
  callHassService: (domain: string, service: string, serviceData: Record<string, unknown>) =>
    request(`/hass/services/${encodeURIComponent(domain)}/${encodeURIComponent(service)}`, {
      method: 'POST',
      body: serviceData,
    }),
  hassAddonAction: (slug: string, action: string) =>
    request(`/hass/addons/${encodeURIComponent(slug)}/action`, { method: 'POST', body: { action } }),
  hassCoreAction: (action: string) => request('/hass/core/action', { method: 'POST', body: { action } }),

  // IPAM
  getIpam: () => request<any[]>('/ipam'),
  createIpam: (payload: Record<string, unknown>) => request('/ipam', { method: 'POST', body: payload }),
  updateIpam: (id: string, payload: Record<string, unknown>) =>
    request(`/ipam/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteIpam: (id: string) => request(`/ipam/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  resetIpamDefault: () => request<{ ok: boolean; data: any[] }>('/ipam/reset-default', { method: 'POST' }),
};
