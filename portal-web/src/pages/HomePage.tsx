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
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useStudentPortal } from '@/hooks/useStudentPortal';
import { usePortalStore } from '@/stores/usePortalStore';

export function HomePage() {
  const storedId = usePortalStore((s) => s.selectedStudentId);
  const [activeId, setActiveId] = useState(storedId || 'SV001');
  const { academic, finance, refresh, payTuitionItem } =
    useStudentPortal(activeId);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-xl">
              Cổng thông tin tra cứu tổng hợp sinh viên
            </CardTitle>
            <CardDescription>
              Portal FE (:5173) chỉ gọi 1 cổng duy nhất Portal BFF (:3000) để
              điều hướng sang Academic API (:3001) và Finance API (:3002).
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={refresh}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Làm mới (bỏ cache)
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
            onSubmitStudentId={(id) => setActiveId(id)}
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
