import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { StudentAcademicCard } from '@/components/StudentAcademicCard';
import { StudentFinanceCard } from '@/components/StudentFinanceCard';
import { StudentLookupForm } from '@/components/StudentLookupForm';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStudentPortal } from '@/hooks/useStudentPortal';

export function StudentDetailPage() {
  const { studentId = 'SV001' } = useParams();
  const normalizedParam = studentId.trim().toUpperCase();
  const navigate = useNavigate();
  const { academic, finance, isRefreshing, refresh, payTuitionItem } =
    useStudentPortal(normalizedParam);

  const handleLookup = (id: string) => {
    const normalized = id.trim().toUpperCase();
    if (normalized === normalizedParam) {
      void refresh();
    } else {
      navigate(`/students/${normalized}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className={buttonVariants({
            variant: 'ghost',
            size: 'sm',
            className: 'gap-1.5',
          })}
        >
          <ArrowLeft className="h-4 w-4" />
          Về trang tra cứu chính
        </Link>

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
          Tải lại dữ liệu
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Chi tiết tổng hợp sinh viên: {normalizedParam}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <StudentLookupForm
            initialStudentId={normalizedParam}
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
