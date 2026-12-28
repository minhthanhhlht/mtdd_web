import { Badge } from '../../components/ui';
import { useStatuses } from './StatusContext';

export default function StatusBadge({ status }: { status: string }) {
  const { getTone } = useStatuses();
  return <Badge tone={getTone(status)}>{status}</Badge>;
}
