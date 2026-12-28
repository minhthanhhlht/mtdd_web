import { useCallback, useEffect, useMemo, useState } from 'react';
import { Power, RefreshCw } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  SearchInput,
  Select,
  Switch,
  useToast,
} from '../../components/ui';
import { wifiApi } from '../../wifi/api';

const CONTROLLABLE_DOMAINS = new Set(['light', 'switch', 'fan', 'input_boolean', 'automation']);

export default function WifiSmartHomePage() {
  const toast = useToast();
  const [states, setStates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await wifiApi.hassStates();
      setStates(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được trạng thái thiết bị Smart Home');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const domains = useMemo(() => {
    const set = new Set(states.map((s) => String(s.entity_id || '').split('.')[0]).filter(Boolean));
    return Array.from(set).sort();
  }, [states]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return states.filter((s) => {
      const domain = String(s.entity_id || '').split('.')[0];
      if (domainFilter && domain !== domainFilter) return false;
      if (!q) return true;
      return `${s.entity_id} ${s.attributes?.friendly_name || ''}`.toLowerCase().includes(q);
    });
  }, [states, search, domainFilter]);

  const handleToggle = async (entity: any) => {
    const domain = String(entity.entity_id).split('.')[0];
    const nextService = entity.state === 'on' ? 'turn_off' : 'turn_on';
    try {
      await wifiApi.callHassService(domain, nextService, { entity_id: entity.entity_id });
      toast.success(`${entity.attributes?.friendly_name || entity.entity_id}: ${nextService === 'turn_on' ? 'Bật' : 'Tắt'}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Điều khiển thất bại');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Smart Home Dashboard"
        description="Điều khiển nhanh thiết bị và xem trạng thái cảm biến Home Assistant."
        actions={
          <Button type="button" variant="secondary" onClick={load} loading={loading}>
            <RefreshCw className="size-4" />
            Làm mới
          </Button>
        }
      />

      {error && <Alert tone="warning" title="Lỗi kết nối Home Assistant">{error}</Alert>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-72">
          <SearchInput value={search} onChange={setSearch} placeholder="Tìm tên thiết bị hoặc entity_id..." />
        </div>
        <div className="w-48">
          <Select
            value={domainFilter}
            onChange={setDomainFilter}
            options={[{ value: '', label: 'Tất cả nhóm' }, ...domains.map((d) => ({ value: d, label: d }))]}
            searchable
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.slice(0, 60).map((entity) => {
          const domain = String(entity.entity_id || '').split('.')[0];
          const controllable = CONTROLLABLE_DOMAINS.has(domain);
          const isOn = entity.state === 'on';
          return (
            <Card key={entity.entity_id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-sm truncate">
                    {entity.attributes?.friendly_name || entity.entity_id}
                  </CardTitle>
                  <Badge tone={isOn ? 'success' : 'slate'}>{entity.state}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-2 text-xs text-fg-muted">
                <span className="font-mono truncate">{entity.entity_id}</span>
                {controllable ? (
                  <Switch checked={isOn} onChange={() => handleToggle(entity)} />
                ) : (
                  <Power className="size-3.5 opacity-40 shrink-0" />
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      {!loading && filtered.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-fg-muted">
            Không tìm thấy thiết bị Smart Home nào.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
