import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Activity, GraduationCap, RefreshCw, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { portalApi } from '@/lib/api';
import { usePortalStore } from '@/stores/usePortalStore';
import type { ServiceStatus } from '@/types/portal';

function StatusBadge({
  label,
  status,
}: {
  label: string;
  status: ServiceStatus;
}) {
  const variant =
    status === 'UP'
      ? 'default'
      : status === 'DOWN'
        ? 'destructive'
        : 'secondary';

  const labelText =
    status === 'UP'
      ? 'Hoạt động'
      : status === 'DOWN'
        ? 'Tạm ngưng'
        : 'Đang kiểm tra';

  return (
    <Badge variant={variant} className="gap-1.5 font-medium">
      <span
        className={`h-2 w-2 rounded-full ${
          status === 'UP'
            ? 'bg-emerald-400'
            : status === 'DOWN'
              ? 'bg-white'
              : 'bg-slate-400'
        }`}
      />
      {label}: {labelText}
    </Badge>
  );
}

export function Layout() {
  const location = useLocation();
  const servicesHealth = usePortalStore((s) => s.servicesHealth);
  const setServicesHealth = usePortalStore((s) => s.setServicesHealth);

  const checkHealth = async () => {
    try {
      const res = await portalApi.getHealth();
      setServicesHealth(res.services);
    } catch {
      setServicesHealth({ academic: 'DOWN', finance: 'DOWN' });
    }
  };

  useEffect(() => {
    void checkHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
            >
              <GraduationCap className="h-6 w-6 text-blue-600" />
              <span>Student Portal</span>
            </Link>

            <nav className="flex items-center gap-2">
              <Link
                to="/"
                className={buttonVariants({
                  variant: location.pathname === '/' ? 'default' : 'ghost',
                  size: 'sm',
                })}
              >
                Tra cứu tổng hợp
              </Link>
              <Link
                to="/students"
                className={buttonVariants({
                  variant:
                    location.pathname === '/students' ? 'default' : 'ghost',
                  size: 'sm',
                  className: 'gap-1.5',
                })}
              >
                <Users className="h-4 w-4" />
                Danh sách sinh viên
              </Link>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Activity className="h-4 w-4 text-slate-500" />
            <StatusBadge label="Đào tạo" status={servicesHealth.academic} />
            <StatusBadge label="Tài chính" status={servicesHealth.finance} />
            <Button
              variant="outline"
              size="icon"
              onClick={() => void checkHealth()}
              title="Kiểm tra lại trạng thái dịch vụ"
              className="h-8 w-8"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
