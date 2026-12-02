import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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
import { useDebounce } from '@/hooks/useDebounce';
import { useStudentsList } from '@/hooks/useStudentsList';
import {
  createStudentSchema,
  type CreateStudentFormValues,
} from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';

export function StudentsManagePage() {
  const navigate = useNavigate();
  const setSelectedStudentId = usePortalStore((s) => s.setSelectedStudentId);
  const [majorFilter, setMajorFilter] = useState('');
  const debouncedMajor = useDebounce(majorFilter, 350);
  const { students, loading, error, refresh, createStudent } =
    useStudentsList(debouncedMajor);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!submitSuccess) return;
    const timer = setTimeout(() => setSubmitSuccess(null), 5000);
    return () => clearTimeout(timer);
  }, [submitSuccess]);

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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            Danh sách sinh viên
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Quản lý, tìm kiếm theo chuyên ngành và thêm mới hồ sơ sinh viên
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          className="w-full gap-1.5 rounded-xl bg-white sm:w-auto"
          onClick={() => void refresh()}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
          />
          Làm mới
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-2">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
              Hồ sơ sinh viên hiện có
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500">
              Tổng cộng {students.length} sinh viên phù hợp bộ lọc
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="relative mb-4">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                className="rounded-xl pr-9 pl-9"
                placeholder="Lọc nhanh theo ngành học (VD: Kỹ thuật phần mềm)..."
                value={majorFilter}
                onChange={(e) => setMajorFilter(e.target.value)}
              />
              {majorFilter && (
                <button
                  type="button"
                  onClick={() => setMajorFilter('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
                  title="Xóa bộ lọc"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {error && (
              <Alert variant="destructive" className="mb-4 rounded-xl">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Lỗi tải danh sách</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {loading ? (
              <div className="animate-pulse space-y-2.5 py-2">
                <div className="h-10 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
              </div>
            ) : (
              <>
                {/* Mobile card list */}
                <div className="space-y-3 md:hidden">
                  {students.length === 0 ? (
                    <p className="py-8 text-center text-sm text-zinc-500">
                      Không tìm thấy sinh viên phù hợp.
                    </p>
                  ) : (
                    students.map((sv) => (
                      <div
                        key={sv.studentId}
                        className="space-y-2.5 rounded-xl border border-zinc-200/70 bg-white p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-indigo-700">
                                {sv.studentId}
                              </span>
                              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                                {sv.cohort}
                              </span>
                            </div>
                            <p className="mt-1.5 font-semibold text-zinc-900">
                              {sv.fullName}
                            </p>
                            <p className="text-xs text-zinc-500">{sv.email}</p>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-emerald-700">
                            GPA {sv.gpa.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-zinc-100 pt-2.5">
                          <span className="text-xs text-zinc-600">
                            {sv.major}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="rounded-xl"
                            onClick={() => {
                              setSelectedStudentId(sv.studentId);
                              navigate('/');
                            }}
                          >
                            Xem chi tiết
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop table */}
                <div className="hidden overflow-x-auto rounded-xl border border-zinc-200/70 md:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/70">
                        <TableHead>Mã SV</TableHead>
                        <TableHead>Họ tên</TableHead>
                        <TableHead>Ngành</TableHead>
                        <TableHead>GPA</TableHead>
                        <TableHead className="text-right">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {students.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="py-8 text-center text-sm text-zinc-500"
                          >
                            Không tìm thấy sinh viên phù hợp.
                          </TableCell>
                        </TableRow>
                      ) : (
                        students.map((sv) => (
                          <TableRow key={sv.studentId} className="hover:bg-zinc-50/50">
                            <TableCell>
                              <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-indigo-700">
                                {sv.studentId}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-zinc-900">
                                {sv.fullName}
                              </div>
                              <div className="text-xs text-zinc-500">
                                {sv.email}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-zinc-800">{sv.major}</div>
                              <span className="mt-1 inline-block rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                                {sv.cohort}
                              </span>
                            </TableCell>
                            <TableCell className="font-semibold tabular-nums text-zinc-900">
                              {sv.gpa.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="rounded-xl"
                                onClick={() => {
                                  setSelectedStudentId(sv.studentId);
                                  navigate('/');
                                }}
                              >
                                Xem chi tiết
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                  Thêm sinh viên mới
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-zinc-500">
                  Nhập thông tin để tạo hồ sơ sinh viên mới
                </CardDescription>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <UserPlus className="h-4 w-4" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              {submitError && (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{submitError}</AlertDescription>
                </Alert>
              )}
              {submitSuccess && (
                <Alert className="flex items-center justify-between rounded-xl border-emerald-200 bg-emerald-50 text-emerald-800">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <AlertDescription>{submitSuccess}</AlertDescription>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubmitSuccess(null)}
                    className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </Alert>
              )}

              <div className="space-y-1">
                <Label
                  htmlFor="create-studentId"
                  className="text-xs font-medium text-zinc-700"
                >
                  Mã sinh viên
                </Label>
                <Input
                  id="create-studentId"
                  className="rounded-xl"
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
                <Label
                  htmlFor="create-fullName"
                  className="text-xs font-medium text-zinc-700"
                >
                  Họ và tên
                </Label>
                <Input
                  id="create-fullName"
                  className="rounded-xl"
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
                <Label
                  htmlFor="create-email"
                  className="text-xs font-medium text-zinc-700"
                >
                  Email
                </Label>
                <Input
                  id="create-email"
                  className="rounded-xl"
                  placeholder="b.nv@university.edu.vn"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="create-major"
                  className="text-xs font-medium text-zinc-700"
                >
                  Chuyên ngành
                </Label>
                <Input
                  id="create-major"
                  className="rounded-xl"
                  {...register('major')}
                />
                {errors.major && (
                  <p className="text-xs text-red-600">{errors.major.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="create-cohort"
                    className="text-xs font-medium text-zinc-700"
                  >
                    Khóa
                  </Label>
                  <Input
                    id="create-cohort"
                    className="rounded-xl"
                    {...register('cohort')}
                  />
                  {errors.cohort && (
                    <p className="text-xs text-red-600">
                      {errors.cohort.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="create-gpa"
                    className="text-xs font-medium text-zinc-700"
                  >
                    GPA
                  </Label>
                  <Input
                    id="create-gpa"
                    className="rounded-xl tabular-nums"
                    type="number"
                    step="0.01"
                    {...register('gpa', { valueAsNumber: true })}
                  />
                  {errors.gpa && (
                    <p className="text-xs text-red-600">{errors.gpa.message}</p>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full gap-1.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                disabled={isSubmitting}
              >
                <Plus className="h-4 w-4" />
                {isSubmitting ? 'Đang lưu...' : 'Tạo sinh viên'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
