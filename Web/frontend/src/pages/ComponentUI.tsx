import { useState } from 'react';
import {
  Activity,
  Command,
  Download,
  FileText,
  FolderOpen,
  HardDrive,
  Layers,
  PanelRight,
  Sparkles,
  Terminal,
  Type,
  Users,
} from 'lucide-react';
import ServerKitShowcase from '../components/ServerKitShowcase';
import {
  Accordion,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  CalendarView,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChatComposer,
  ChatMessage,
  ChatTypingIndicator,
  Checkbox,
  CommandPalette,
  ConfirmDialog,
  CopyButton,
  DatePicker,
  Dialog,
  Drawer,
  EmptyState,
  Field,
  FileUpload,
  FilterBar,
  Input,
  KanbanBoard,
  Kbd,
  NavTree,
  PageHeader,
  Pagination,
  Progress,
  RadioGroup,
  SearchInput,
  Select,
  SkeletonCard,
  SkeletonText,
  StatCard,
  Switch,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  Tabs,
  Textarea,
  Tooltip,
  useToast,
  type CalendarEvent,
  type KanbanColumn,
} from '../components/ui';

const INITIAL_KANBAN: KanbanColumn[] = [
  {
    id: 'todo',
    title: 'Cần làm',
    tone: 'slate',
    items: [
      { id: 'k1', title: 'Thiết kế trang Dashboard', subtitle: 'Dùng StatCard & Table', tag: { label: 'UI', tone: 'violet' } },
      { id: 'k2', title: 'Tích hợp tìm kiếm nhanh', subtitle: 'CommandPalette Ctrl+K', tag: { label: 'Feature', tone: 'sky' } },
    ],
  },
  {
    id: 'doing',
    title: 'Đang thực hiện',
    tone: 'amber',
    items: [
      { id: 'k3', title: 'Đồng bộ Google Drive NAS', subtitle: 'Drag & Drop + Quota', tag: { label: 'Storage', tone: 'emerald' } },
    ],
  },
  {
    id: 'done',
    title: 'Hoàn thành',
    tone: 'emerald',
    items: [
      { id: 'k4', title: 'Nạp Clean SaaS Design System', subtitle: '47 module UI tự chủ', tag: { label: 'Done', tone: 'success' } },
    ],
  },
];

const DEMO_EVENTS: CalendarEvent[] = [
  { id: 'e1', date: '2026-12-28', title: 'Ra mắt UI Kit mới', time: '09:00', tone: 'primary' },
  { id: 'e2', date: '2026-12-29', title: 'Review API Drive', time: '14:30', tone: 'emerald' },
  { id: 'e3', date: '2026-12-30', title: 'Tối ưu Mobile Sheet', time: '10:00', tone: 'amber' },
];

const FONT_URLS = import.meta.glob('../assets/fonts/Be_Vietnam_Pro/*.ttf', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const FONT_WEIGHT_META: Array<{ match: string; weight: number; label: string; italic: boolean }> = [
  { match: 'Thin.ttf', weight: 100, label: 'Thin (100)', italic: false },
  { match: 'ThinItalic.ttf', weight: 100, label: 'Thin Italic (100)', italic: true },
  { match: 'ExtraLight.ttf', weight: 200, label: 'ExtraLight (200)', italic: false },
  { match: 'ExtraLightItalic.ttf', weight: 200, label: 'ExtraLight Italic (200)', italic: true },
  { match: 'Light.ttf', weight: 300, label: 'Light (300)', italic: false },
  { match: 'LightItalic.ttf', weight: 300, label: 'Light Italic (300)', italic: true },
  { match: 'Regular.ttf', weight: 400, label: 'Regular (400)', italic: false },
  { match: 'Italic.ttf', weight: 400, label: 'Italic (400)', italic: true },
  { match: 'Medium.ttf', weight: 500, label: 'Medium (500)', italic: false },
  { match: 'MediumItalic.ttf', weight: 500, label: 'Medium Italic (500)', italic: true },
  { match: 'SemiBold.ttf', weight: 600, label: 'SemiBold (600)', italic: false },
  { match: 'SemiBoldItalic.ttf', weight: 600, label: 'SemiBold Italic (600)', italic: true },
  { match: 'Bold.ttf', weight: 700, label: 'Bold (700)', italic: false },
  { match: 'BoldItalic.ttf', weight: 700, label: 'Bold Italic (700)', italic: true },
  { match: 'ExtraBold.ttf', weight: 800, label: 'ExtraBold (800)', italic: false },
  { match: 'ExtraBoldItalic.ttf', weight: 800, label: 'ExtraBold Italic (800)', italic: true },
  { match: 'Black.ttf', weight: 900, label: 'Black (900)', italic: false },
  { match: 'BlackItalic.ttf', weight: 900, label: 'Black Italic (900)', italic: true },
];

const FONT_FILES = Object.entries(FONT_URLS)
  .map(([path, url]) => {
    const fileName = path.split('/').pop() ?? path;
    const meta = FONT_WEIGHT_META.find((m) => fileName.endsWith(`-${m.match}`));
    return {
      fileName,
      url,
      weight: meta?.weight ?? 400,
      label: meta?.label ?? fileName,
      italic: meta?.italic ?? fileName.includes('Italic'),
    };
  })
  .sort((a, b) => a.weight - b.weight || Number(a.italic) - Number(b.italic));

const FONT_TOKEN_SNIPPET = `--font-sans: "Be Vietnam Pro", "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
--font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;`;

export default function ComponentUI() {
  const toast = useToast();
  const [tab, setTab] = useState('basic');

  // Form states
  const [textVal, setTextVal] = useState('');
  const [searchVal, setSearchVal] = useState('');
  const [selectVal, setSelectVal] = useState('react');
  const [dateVal, setDateVal] = useState('2026-12-28');
  const [switchVal, setSwitchVal] = useState(true);
  const [checkVal, setCheckVal] = useState(true);
  const [radioVal, setRadioVal] = useState('pro');
  const [filterVals, setFilterVals] = useState<string[]>(['ui']);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  // Data states
  const [page, setPage] = useState(1);
  const [fontPreview, setFontPreview] = useState('Quản lý công việc & hạ tầng MTDD — 0123456789 (12:30:45)');

  // Overlay & widget states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [kanbanCols, setKanbanCols] = useState<KanbanColumn[]>(INITIAL_KANBAN);
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<Array<{ id: string; role: 'user' | 'assistant'; text: string }>>([
    { id: 'm1', role: 'assistant', text: 'Xin chào! Đây là widget ChatUI nằm trong bộ MTDD Design System.' },
    { id: 'm2', role: 'user', text: 'Thử gửi một tin nhắn mẫu nhé!' },
  ]);

  const handleMoveCard = (cardId: string, fromColId: string, toColId: string) => {
    if (fromColId === toColId) return;
    setKanbanCols((prev) => {
      let moved: KanbanColumn['items'][number] | undefined;
      const removed = prev.map((col) => {
        if (col.id !== fromColId) return col;
        moved = col.items.find((i) => i.id === cardId);
        return { ...col, items: col.items.filter((i) => i.id !== cardId) };
      });
      if (!moved) return prev;
      return removed.map((col) => (col.id === toColId ? { ...col, items: [...col.items, moved!] } : col));
    });
  };

  const sendChat = () => {
    if (!chatInput.trim()) return;
    const nextText = chatInput.trim();
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: 'user', text: nextText },
      { id: `${Date.now()}-a`, role: 'assistant', text: `Đã nhận: "${nextText}"` },
    ]);
    setChatInput('');
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Component UI"
        description="Thư viện toàn bộ component trong MTDD Design System (src/components/ui) để xem trước và kiểm thử."
        actions={
          <Button variant="secondary" onClick={() => setPaletteOpen(true)}>
            <Command className="size-4" />
            <span>Mở bảng lệnh</span>
            <Kbd>Ctrl+K</Kbd>
          </Button>
        }
      />

      <Tabs
        variant="underline"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'basic', label: 'Cơ bản & Nhãn' },
          { value: 'forms', label: 'Form & Nhập liệu' },
          { value: 'data', label: 'Dữ liệu & Phản hồi' },
          { value: 'widgets', label: 'Overlay & Widget' },
          { value: 'fonts', label: 'Typography & Bộ Font' },
          { value: 'serverkit', label: 'ServerKit Blue' },
        ]}
      />

      {tab === 'basic' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Button (5 Variants & 4 Sizes)</CardTitle>
              <CardDescription>Hỗ trợ loading, icon và focus-ring chuẩn WCAG.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="soft">Soft</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="primary" loading>
                  Đang tải
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
                <Tooltip content="Nút icon có Tooltip">
                  <Button size="icon" variant="secondary" aria-label="Tiện ích">
                    <Sparkles className="size-4" />
                  </Button>
                </Tooltip>
                <CopyButton value="npm run build" label="Copy lệnh" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Badge, Avatar & Kbd</CardTitle>
              <CardDescription>7 màu tag danh mục, 5 màu trạng thái và avatar chữ viết tắt.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="primary" dot>Primary</Badge>
                <Badge tone="success" dot>Success</Badge>
                <Badge tone="warning" dot>Warning</Badge>
                <Badge tone="danger" dot>Danger</Badge>
                <Badge tone="info" dot>Info</Badge>
                <Badge tone="violet">Violet</Badge>
                <Badge tone="amber">Amber</Badge>
                <Badge tone="emerald">Emerald</Badge>
                <Badge tone="sky">Sky</Badge>
                <Badge tone="rose">Rose</Badge>
                <Badge tone="slate">Slate</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name="Minh Thành" size="md" status="online" />
                <Avatar name="Admin MTDD" size="lg" status="busy" />
                <AvatarGroup
                  items={[
                    { name: 'Nguyễn Văn A' },
                    { name: 'Trần Thị B' },
                    { name: 'Lê Văn C' },
                    { name: 'Phạm D' },
                    { name: 'Hoàng E' },
                  ]}
                  max={3}
                />
                <div className="flex items-center gap-1">
                  <Kbd>Ctrl</Kbd>
                  <span className="text-xs text-fg-muted">+</span>
                  <Kbd>K</Kbd>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Alert (4 Semantic Tones)</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Alert tone="info" title="Thông tin">Hệ thống đang dùng MTDD Design System.</Alert>
              <Alert tone="success" title="Thành công">Đã đồng bộ toàn bộ 47 module UI.</Alert>
              <Alert tone="warning" title="Cảnh báo">Kiểm tra dung lượng trước khi tải tệp lớn.</Alert>
              <Alert tone="danger" title="Lỗi">Không kết nối được tới máy chủ từ xa.</Alert>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'forms' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Input, SearchInput, Select & DatePicker</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Field label="Ô nhập văn bản" hint="Có hỗ trợ trạng thái lỗi và disabled">
                <Input
                  placeholder="Nhập nội dung mẫu..."
                  value={textVal}
                  onChange={(e) => setTextVal(e.target.value)}
                />
              </Field>
              <Field label="Tìm kiếm">
                <SearchInput
                  value={searchVal}
                  onChange={setSearchVal}
                  placeholder="Tìm kiếm nhanh..."
                  shortcut="/"
                />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Select (Portal + Search)">
                  <Select
                    searchable
                    value={selectVal}
                    onChange={setSelectVal}
                    options={[
                      { value: 'react', label: 'React 19' },
                      { value: 'ts', label: 'TypeScript' },
                      { value: 'tailwind', label: 'Tailwind CSS v4' },
                      { value: 'express', label: 'Express 5' },
                    ]}
                  />
                </Field>
                <Field label="DatePicker (Tiếng Việt)">
                  <DatePicker value={dateVal} onChange={setDateVal} />
                </Field>
              </div>
              <Field label="Textarea">
                <Textarea placeholder="Nhập mô tả chi tiết..." rows={2} />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Switch, Checkbox, RadioGroup & FileUpload</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-6">
                <Switch
                  checked={switchVal}
                  onChange={setSwitchVal}
                  label="Tự động đồng bộ"
                  description="Bật/tắt chế độ nền"
                />
                <Checkbox
                  checked={checkVal}
                  onChange={setCheckVal}
                  label="Xác nhận điều khoản"
                />
              </div>

              <RadioGroup
                variant="card"
                orientation="horizontal"
                value={radioVal}
                onChange={setRadioVal}
                options={[
                  { value: 'free', label: 'Cơ bản', description: 'Miễn phí' },
                  { value: 'pro', label: 'Chuyên nghiệp', description: 'Đầy đủ tính năng' },
                ]}
              />

              <FilterBar
                options={[
                  { value: 'ui', label: 'Giao diện', count: 47 },
                  { value: 'api', label: 'Backend API', count: 12 },
                  { value: 'drive', label: 'Google Drive', count: 8 },
                ]}
                selected={filterVals}
                onChange={setFilterVals}
              />

              <FileUpload
                multiple
                files={uploadedFiles}
                onChange={setUploadedFiles}
                hint="Kéo thả tệp vào đây để thử nghiệm FileUpload UI"
              />
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'data' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Tổng Module UI"
              value="47"
              delta="+100% tự chủ"
              deltaTone="positive"
              icon={<Layers className="size-4" />}
            />
            <StatCard
              label="Người dùng hệ thống"
              value="12"
              delta="+2 tuần này"
              deltaTone="positive"
              icon={<Users className="size-4" />}
            />
            <StatCard
              label="Dung lượng Drive"
              value="5.0 TB"
              delta="Sẵn sàng"
              deltaTone="neutral"
              icon={<HardDrive className="size-4" />}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Progress & Pagination</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Progress label="Tiến độ đồng bộ" value={72} showValue tone="primary" />
                <Progress label="Hoàn thành tác vụ" value={100} showValue tone="success" size="sm" />
                <Pagination page={page} totalPages={8} onChange={setPage} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Skeleton & EmptyState</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <SkeletonText lines={2} />
                <SkeletonCard />
              </CardContent>
            </Card>
          </div>

          <Accordion
            items={[
              {
                id: 'a1',
                title: 'Thiết kế Token tập trung',
                badge: <Badge tone="primary">CSS Variables</Badge>,
                content: 'Mọi màu sắc, shadow, border và z-index đều nằm trong src/styles/tokens.css.',
              },
              {
                id: 'a2',
                title: 'Hỗ trợ Dark Mode tự động',
                badge: <Badge tone="emerald">Dark/Light</Badge>,
                content: 'Chuyển đổi tức thì qua class .dark trên thẻ <html> bằng useTheme().',
              },
            ]}
          />

          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Component</TableTh>
                <TableTh>Nhóm</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh numeric>Z-Index</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableTd className="font-medium">AppShell</TableTd>
                <TableTd>Layout</TableTd>
                <TableTd><Badge tone="success">Sẵn sàng</Badge></TableTd>
                <TableTd numeric className="tabular-nums">30</TableTd>
              </TableRow>
              <TableRow>
                <TableTd className="font-medium">Dialog / ConfirmDialog</TableTd>
                <TableTd>Overlay</TableTd>
                <TableTd><Badge tone="success">Sẵn sàng</Badge></TableTd>
                <TableTd numeric className="tabular-nums">60</TableTd>
              </TableRow>
              <TableRow>
                <TableTd className="font-medium">CommandPalette</TableTd>
                <TableTd>Navigation</TableTd>
                <TableTd><Badge tone="primary">Ctrl+K</Badge></TableTd>
                <TableTd numeric className="tabular-nums">90</TableTd>
              </TableRow>
            </TableBody>
          </Table>

          <EmptyState
            icon={<FolderOpen className="size-6" />}
            title="Mẫu EmptyState"
            description="Hiển thị khi danh sách chưa có dữ liệu hoặc bộ lọc không khớp kết quả nào."
            action={<Button variant="primary" size="sm">Tạo mới</Button>}
          />
        </div>
      )}

      {tab === 'widgets' && (
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Overlay: Dialog, ConfirmDialog, Drawer & Toast</CardTitle>
              <CardDescription>Tự động chuyển thành Bottom Sheet trên màn hình di động.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => setDialogOpen(true)}>
                Mở Dialog
              </Button>
              <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                Mở ConfirmDialog
              </Button>
              <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                <PanelRight className="size-4" />
                <span>Mở Drawer</span>
              </Button>
              <Button variant="soft" onClick={() => toast.success('Thông báo thành công!')}>
                Toast Success
              </Button>
              <Button variant="ghost" onClick={() => toast.warning('Thông báo cảnh báo!')}>
                Toast Warning
              </Button>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>ChatUI Widget</CardTitle>
                <CardDescription>Sẵn sàng cho trang Trợ lý AI.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex max-h-64 flex-col gap-2.5 overflow-y-auto rounded-xl bg-bg p-3">
                  {messages.map((m) => (
                    <ChatMessage key={m.id} role={m.role} content={m.text} />
                  ))}
                  <ChatTypingIndicator label="AI đang sẵn sàng..." />
                </div>
                <ChatComposer value={chatInput} onChange={setChatInput} onSend={sendChat} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>CalendarView (T2–CN)</CardTitle>
                <CardDescription>Lịch nội dung tiếng Việt.</CardDescription>
              </CardHeader>
              <CardContent>
                <CalendarView
                  year={calYear}
                  month={calMonth}
                  events={DEMO_EVENTS}
                  onMonthChange={(y, m) => {
                    setCalYear(y);
                    setCalMonth(m);
                  }}
                  onEventClick={(ev) => toast.info(`${ev.title} (${ev.date})`)}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>NavTree (Sidebar dạng cây)</CardTitle>
              <CardDescription>Component cây điều hướng đa cấp dùng trong AppShell và Drawer.</CardDescription>
            </CardHeader>
            <CardContent className="max-w-xs">
              <NavTree
                items={[
                  { id: 'nt-1', label: 'Tổng quan', icon: <Activity className="size-4" />, active: true },
                  {
                    id: 'nt-2',
                    label: 'Quản lý Task',
                    icon: <FolderOpen className="size-4" />,
                    defaultExpanded: true,
                    badge: 3,
                    children: [
                      { id: 'nt-2a', label: 'Đang xử lý' },
                      { id: 'nt-2b', label: 'Chấm công' },
                    ],
                  },
                  {
                    id: 'nt-3',
                    label: 'Hạ tầng & WiFi',
                    icon: <HardDrive className="size-4" />,
                    children: [
                      { id: 'nt-3a', label: 'Proxmox VE' },
                      { id: 'nt-3b', label: 'IPAM' },
                    ],
                  },
                ]}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>KanbanBoard (Kéo-thả HTML5)</CardTitle>
              <CardDescription>Thử kéo thẻ giữa các cột Cần làm / Đang thực hiện / Hoàn thành.</CardDescription>
            </CardHeader>
            <CardContent>
              <KanbanBoard columns={kanbanCols} onMoveCard={handleMoveCard} />
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'fonts' && (
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Type className="size-4 text-primary" />
                    <span>Bộ Font Be Vietnam Pro ({FONT_FILES.length} files .ttf)</span>
                  </CardTitle>
                  <CardDescription>
                    Font chính thức của MTDD Design System, tối ưu hiển thị tiếng Việt và số tabular-nums.
                  </CardDescription>
                </div>
                <a
                  href="/fonts/Be_Vietnam_Pro.zip"
                  download="Be_Vietnam_Pro.zip"
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
                >
                  <Download className="size-4" />
                  <span>Tải trọn bộ (.zip)</span>
                </a>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-2/60 p-3">
                <pre className="overflow-x-auto text-xs font-mono text-fg leading-relaxed">{FONT_TOKEN_SNIPPET}</pre>
                <CopyButton value={FONT_TOKEN_SNIPPET} />
              </div>
              <Field label="Thử gõ nội dung xem trước">
                <Input
                  value={fontPreview}
                  onChange={(e) => setFontPreview(e.target.value)}
                  placeholder="Nhập câu tiếng Việt hoặc số để xem trước..."
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Xem trước các độ đậm (Weights)</CardTitle>
              <CardDescription>Hiển thị trực tiếp từ font Be Vietnam Pro đang nạp trên hệ thống.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {[
                { label: 'Light (300)', style: { fontWeight: 300 } },
                { label: 'Regular (400)', style: { fontWeight: 400 } },
                { label: 'Medium (500)', style: { fontWeight: 500 } },
                { label: 'SemiBold (600)', style: { fontWeight: 600 } },
                { label: 'Bold (700)', style: { fontWeight: 700 } },
                { label: 'ExtraBold (800)', style: { fontWeight: 800 } },
                { label: 'Italic (400)', style: { fontWeight: 400, fontStyle: 'italic' as const } },
              ].map((sample) => (
                <div key={sample.label} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-6">
                  <span className="w-36 shrink-0 text-xs font-medium text-fg-muted">{sample.label}</span>
                  <p className="text-base text-fg tabular-nums" style={sample.style}>
                    {fontPreview || 'Be Vietnam Pro — Tiếng Việt rõ nét'}
                  </p>
                </div>
              ))}
              <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-6">
                <span className="w-36 shrink-0 text-xs font-medium text-fg-muted">Monospace (--font-mono)</span>
                <p className="font-mono text-sm text-fg tabular-nums">
                  {fontPreview || '192.168.20.28:2410 — 0123456789'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tải lẻ từng file font (.ttf)</CardTitle>
              <CardDescription>Tải riêng đúng weight bạn cần cho dự án khác.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Tên file</TableTh>
                    <TableTh>Độ đậm</TableTh>
                    <TableTh>Kiểu</TableTh>
                    <TableTh className="text-right">Tải về</TableTh>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {FONT_FILES.map((font) => (
                    <TableRow key={font.fileName}>
                      <TableTd className="font-mono text-xs">{font.fileName}</TableTd>
                      <TableTd>{font.label}</TableTd>
                      <TableTd>
                        <Badge tone={font.italic ? 'violet' : 'slate'}>
                          {font.italic ? 'Italic' : 'Normal'}
                        </Badge>
                      </TableTd>
                      <TableTd className="text-right">
                        <a
                          href={font.url}
                          download={font.fileName}
                          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-fg hover:bg-surface-2"
                        >
                          <Download className="size-3.5" />
                          <span>Tải .ttf</span>
                        </a>
                      </TableTd>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'serverkit' && <ServerKitShowcase />}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Hộp thoại Dialog"
        description="Trên desktop hiển thị modal ở giữa, trên mobile tự trượt thành bottom sheet."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setDialogOpen(false)}>
              Đóng
            </Button>
            <Button variant="primary" size="sm" onClick={() => setDialogOpen(false)}>
              Xong
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-muted">Nội dung bên trong Dialog sử dụng Portal và khóa cuộn nền.</p>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => toast.success('Đã xác nhận hành động!')}
        title="Xác nhận thao tác"
        description="Bạn có chắc chắn muốn thực hiện thao tác mẫu này?"
        tone="danger"
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Ngăn kéo Drawer"
        description="Slide-over panel từ cạnh phải trên desktop."
      >
        <div className="flex flex-col gap-3 text-sm text-fg-muted">
          <p>Phù hợp để hiển thị chi tiết tệp, lịch sử thay đổi hoặc cấu hình nâng cao.</p>
          <div className="flex items-center gap-2 rounded-lg border border-border p-3">
            <FileText className="size-4 text-primary" />
            <span className="text-fg font-medium">DESIGN.md</span>
          </div>
        </div>
      </Drawer>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        items={[
          {
            id: 'c1',
            label: 'Chuyển tab Cơ bản',
            group: 'Component UI',
            icon: <Layers className="size-4" />,
            onSelect: () => setTab('basic'),
          },
          {
            id: 'c2',
            label: 'Chuyển tab Form & Nhập liệu',
            group: 'Component UI',
            icon: <Activity className="size-4" />,
            onSelect: () => setTab('forms'),
          },
          {
            id: 'c3',
            label: 'Mở Drawer mẫu',
            group: 'Hành động',
            icon: <PanelRight className="size-4" />,
            onSelect: () => setDrawerOpen(true),
          },
          {
            id: 'c4',
            label: 'Chuyển tab Typography & Bộ Font',
            group: 'Component UI',
            icon: <Type className="size-4" />,
            onSelect: () => setTab('fonts'),
          },
          {
            id: 'c5',
            label: 'Chuyển tab ServerKit Blue',
            group: 'Component UI',
            icon: <Terminal className="size-4" />,
            onSelect: () => setTab('serverkit'),
          },
        ]}
      />
    </div>
  );
}
