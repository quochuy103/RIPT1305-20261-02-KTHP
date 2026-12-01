import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StudentAcademicCard } from '@/components/StudentAcademicCard';
import { StudentFinanceCard } from '@/components/StudentFinanceCard';
import { StudentLookupForm } from '@/components/StudentLookupForm';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useStudentPortal } from '@/hooks/useStudentPortal';
import { usePortalStore } from '@/stores/usePortalStore';

export function HomePage() {
  const storedId = usePortalStore((s) => s.selectedStudentId);
  const [activeId, setActiveId] = useState(storedId || 'SV001');
  const { academic, finance, isRefreshing, refresh, payTuitionItem } =
    useStudentPortal(activeId);

  const handleLookup = (id: string) => {
    const normalized = id.trim().toUpperCase();
    if (normalized === activeId) {
      void refresh();
    } else {
      setActiveId(normalized);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-xl">
              Cổng thông tin tra cứu tổng hợp sinh viên
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRefreshing}
              className="gap-1.5"
              onClick={() => void refresh()}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              Làm mới
            </Button>
            <Link
              to={`/students/${activeId}`}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              Mở trang chi tiết
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <StudentLookupForm
            initialStudentId={activeId}
            onSubmitStudentId={handleLookup}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <StudentAcademicCard state={academic} />
        <StudentFinanceCard state={finance} onPayFullItem={payTuitionItem} />
      </div>
    </div>
  );
}
