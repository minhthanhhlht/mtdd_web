import { Card, CardContent, PageHeader, useToast } from '../../components/ui';
import { createTask } from '../../api';
import { notifyReportChanged } from '../../task/useReportSummary';
import TaskForm from '../../task/components/TaskForm';

export default function TaskNewPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const toast = useToast();

  const handleSubmit = async (payload: Record<string, unknown>) => {
    const created = await createTask(payload);
    toast.success(`Đã tạo task ${created.ma_task}`);
    notifyReportChanged();
    onNavigate(`/task/${created.id}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Thêm task mới"
        description="Checklist mẫu sẽ được tự động tạo kèm theo task."
      />
      <Card>
        <CardContent className="p-5">
          <TaskForm
            submitLabel="Tạo task"
            onSubmit={handleSubmit}
            onCancel={() => onNavigate('/task')}
          />
        </CardContent>
      </Card>
    </div>
  );
}
