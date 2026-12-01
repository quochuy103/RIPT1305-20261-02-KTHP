import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useStudentsList } from '@/hooks/useStudentsList';
import { useDebounce } from '@/hooks/useDebounce';
import {
  createStudentSchema,
  type CreateStudentFormValues,
} from '@/lib/schemas';

export function StudentsManagePage() {
  const [majorFilter, setMajorFilter] = useState('');
  const debouncedMajor = useDebounce(majorFilter, 350);
  const { students, loading, error, refresh, createStudent } =
    useStudentsList(debouncedMajor);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateStudentFormValues>({
    resolver: zodResolver(createStudentSchema),
    defaultValues: {
      studentId: '',
      fullName: '',
      email: '',
      major: 'Kỹ thuật phần mềm',
      cohort: 'K19',
      gpa: 3.5,
    },
  });

  const onSubmit = async (values: CreateStudentFormValues) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      const created = await createStudent(values);
      setSubmitSuccess(`Đã thêm sinh viên ${created.studentId} thành công!`);
      reset();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Không thể tạo sinh viên mới.',
      );
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Danh sách sinh viên</CardTitle>
            <CardDescription>
              Quản lý hồ sơ sinh viên trong hệ thống
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            className="gap-1.5"
            onClick={() => void refresh()}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        </CardHeader>
        <CardContent>
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pr-9 pl-9"
              placeholder="Lọc nhanh theo ngành học (VD: Kỹ thuật phần mềm)..."
              value={majorFilter}
              onChange={(e) => setMajorFilter(e.target.value)}
            />
            {majorFilter && (
              <button
                type="button"
                onClick={() => setMajorFilter('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="Xóa bộ lọc"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Lỗi tải danh sách</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {loading ? (
            <div className="animate-pulse space-y-2 py-2">
              <div className="h-10 rounded-lg bg-slate-100" />
              <div className="h-12 rounded-lg bg-slate-100" />
              <div className="h-12 rounded-lg bg-slate-100" />
              <div className="h-12 rounded-lg bg-slate-100" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã SV</TableHead>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Ngành</TableHead>
                  <TableHead>GPA</TableHead>
                  <TableHead className="text-right">Chi tiết</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-8 text-center text-sm text-slate-500"
                    >
                      Không tìm thấy sinh viên phù hợp.
                    </TableCell>
                  </TableRow>
                ) : (
                  students.map((sv) => (
                    <TableRow key={sv.studentId}>
                      <TableCell className="font-semibold">
                        {sv.studentId}
                      </TableCell>
                      <TableCell>
                        <div>{sv.fullName}</div>
                        <div className="text-xs text-slate-500">{sv.email}</div>
                      </TableCell>
                      <TableCell>
                        <div>{sv.major}</div>
                        <Badge variant="outline" className="mt-1 text-xs">
                          {sv.cohort}
                        </Badge>
                      </TableCell>
                      <TableCell>{sv.gpa.toFixed(2)}</TableCell>
                      <TableCell className="text-right">
                        <Link
                          to={`/students/${sv.studentId}`}
                          className={buttonVariants({
                            size: 'sm',
                            variant: 'secondary',
                          })}
                        >
                          Xem Portal
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="h-5 w-5 text-blue-600" />
            Thêm sinh viên mới
          </CardTitle>
          <CardDescription>
            Nhập thông tin để thêm hồ sơ sinh viên mới
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            {submitError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            )}
            {submitSuccess && (
              <Alert>
                <AlertDescription className="text-emerald-700">
                  {submitSuccess}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-1">
              <Label htmlFor="create-studentId">Mã sinh viên</Label>
              <Input
                id="create-studentId"
                placeholder="VD: SV006"
                {...register('studentId')}
              />
              {errors.studentId && (
                <p className="text-xs text-red-600">
                  {errors.studentId.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="create-fullName">Họ và tên</Label>
              <Input
                id="create-fullName"
                placeholder="Nguyễn Văn B"
                {...register('fullName')}
              />
              {errors.fullName && (
                <p className="text-xs text-red-600">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="create-email">Email</Label>
              <Input
                id="create-email"
                placeholder="b.nv@university.edu.vn"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="create-major">Chuyên ngành</Label>
              <Input id="create-major" {...register('major')} />
              {errors.major && (
                <p className="text-xs text-red-600">{errors.major.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="create-cohort">Khóa</Label>
                <Input id="create-cohort" {...register('cohort')} />
                {errors.cohort && (
                  <p className="text-xs text-red-600">
                    {errors.cohort.message}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="create-gpa">GPA</Label>
                <Input
                  id="create-gpa"
                  type="number"
                  step="0.01"
                  {...register('gpa', { valueAsNumber: true })}
                />
                {errors.gpa && (
                  <p className="text-xs text-red-600">{errors.gpa.message}</p>
                )}
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Đang lưu...' : 'Tạo sinh viên'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
