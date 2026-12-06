import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Award,
  BookMarked,
  Check,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  KeyRound,
  Layers,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { NoticePopup } from '@/components/NoticePopup';
import { StudentLookupForm } from '@/components/StudentLookupForm';
import { compareSemester } from '@/lib/semester';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { useStudentPortal } from '@/hooks/useStudentPortal';
import { portalApi } from '@/lib/api';
import {
  formatStudentPtitEmail,
  updateStudentSchema,
  type UpdateStudentFormValues,
} from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';
import type { AcademicStatus, CourseRecord } from '@/types/portal';

const academicStatusMap: Record<
  AcademicStatus,
  { text: string; className: string }
> = {
  ACTIVE: {
    text: 'Đang theo học',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  },
  RESERVED: {
    text: 'Bảo lưu',
    className: 'bg-amber-50 text-amber-700 border-amber-200/70',
  },
  GRADUATED: {
    text: 'Đã tốt nghiệp',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  },
};

function getInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return (parts[0] || 'SV').slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function HomePage() {
  const { t } = useTranslation();
  const storedId = usePortalStore((s) => s.selectedStudentId);
  const invalidateStudentsList = usePortalStore(
    (s) => s.invalidateStudentsList,
  );
  const invalidateFinanceList = usePortalStore(
    (s) => s.invalidateFinanceList,
  );
  const invalidateAllPayments = usePortalStore(
    (s) => s.invalidateAllPayments,
  );
  const [activeId, setActiveId] = useState(storedId || 'SV001');

  const { academic, learning, isRefreshing, refresh } =
    useStudentPortal(activeId);

  const [editing, setEditing] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [updateErr, setUpdateErr] = useState<string | null>(null);
  const [resettingPwd, setResettingPwd] = useState(false);

  const [courseSemesterFilter, setCourseSemesterFilter] = useState('ALL');
  const [courseStatusFilter, setCourseStatusFilter] = useState<
    'ALL' | 'PASSED' | 'IN_PROGRESS' | 'FAILED'
  >('ALL');

  const [addCourseOpen, setAddCourseOpen] = useState(false);
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseCredits, setNewCourseCredits] = useState(3);
  const [newCourseSemester, setNewCourseSemester] = useState('HK1 2025-2026');
  const [newCourseScore, setNewCourseScore] = useState('');
  const [addingCourse, setAddingCourse] = useState(false);
  const [courseErr, setCourseErr] = useState<string | null>(null);

  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
  const [editScore, setEditScore] = useState('');
  const [editStatus, setEditStatus] = useState<
    'PASSED' | 'IN_PROGRESS' | 'FAILED'
  >('IN_PROGRESS');
  const [savingCourse, setSavingCourse] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateStudentFormValues>({
    resolver: zodResolver(updateStudentSchema),
  });

  useEffect(() => {
    if (academic.data) {
      reset({
        fullName: academic.data.fullName,
        email: academic.data.email,
        major: academic.data.major,
        className: academic.data.className || '',
        cohort: academic.data.cohort,
        gpa: academic.data.gpa,
        academicStatus: academic.data.academicStatus,
      });
    }
  }, [academic.data, reset]);

  const handleLookup = (id: string) => {
    setEditing(false);
    setUpdateMsg(null);
    setUpdateErr(null);
    setCourseErr(null);
    setAddCourseOpen(false);
    setNewCourseCode('');
    setNewCourseName('');
    setNewCourseCredits(3);
    setNewCourseSemester('HK1 2025-2026');
    setNewCourseScore('');
    setEditingCourseId(null);
    setCourseSemesterFilter('ALL');
    setCourseStatusFilter('ALL');
    const normalized = id.trim().toUpperCase();
    if (normalized === activeId) {
      void refresh();
    } else {
      setActiveId(normalized);
    }
  };

  const courseSemesters = useMemo(() => {
    if (!learning.data) return [];
    return Array.from(
      new Set(learning.data.courses.map((c) => c.semester).filter(Boolean)),
    ).sort(compareSemester);
  }, [learning.data]);

  const effectiveCourseSemester =
    courseSemesterFilter !== 'ALL' &&
    courseSemesters.includes(courseSemesterFilter)
      ? courseSemesterFilter
      : 'ALL';

  const filteredCourses = useMemo(() => {
    if (!learning.data) return [];
    return learning.data.courses.filter((c) => {
      if (
        effectiveCourseSemester !== 'ALL' &&
        c.semester !== effectiveCourseSemester
      ) {
        return false;
      }
      if (courseStatusFilter !== 'ALL' && c.status !== courseStatusFilter) {
        return false;
      }
      return true;
    });
  }, [learning.data, effectiveCourseSemester, courseStatusFilter]);

  const handleResetPassword = async () => {
    if (!student) return;
    setResettingPwd(true);
    setUpdateMsg(null);
    setUpdateErr(null);
    try {
      const res = await portalApi.resetStudentPassword(student.studentId);
      setUpdateMsg(res.message);
    } catch (err) {
      setUpdateErr(
        err instanceof Error ? err.message : t('home.resetPwdError'),
      );
    } finally {
      setResettingPwd(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setCourseErr(null);
    const courseCode = newCourseCode.trim().toUpperCase();
    const courseName = newCourseName.trim();
    const semester = newCourseSemester.trim();
    const credits = Number(newCourseCredits);
    if (!courseCode || !courseName || !semester) {
      setCourseErr('Vui lòng nhập đầy đủ mã học phần, tên môn và học kỳ.');
      return;
    }
    if (!Number.isInteger(credits) || credits < 1 || credits > 15) {
      setCourseErr('Số tín chỉ phải là số nguyên từ 1 đến 15.');
      return;
    }
    const parsedScore =
      newCourseScore.trim() === '' ? null : Number(newCourseScore);
    if (
      parsedScore !== null &&
      (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 10)
    ) {
      setCourseErr(t('home.invalidScore'));
      return;
    }
    setAddingCourse(true);
    try {
      await portalApi.addLearningRecord(student.studentId, {
        courseCode,
        courseName,
        credits,
        semester,
        score: parsedScore,
      });
      setNewCourseCode('');
      setNewCourseName('');
      setNewCourseScore('');
      setAddCourseOpen(false);
      invalidateStudentsList();
      setUpdateMsg(t('home.courseAdded'));
      await refresh();
    } catch (err) {
      setCourseErr(
        err instanceof Error ? err.message : t('home.courseActionError'),
      );
    } finally {
      setAddingCourse(false);
    }
  };

  const startEditCourse = (course: CourseRecord) => {
    setCourseErr(null);
    setEditingCourseId(course.id);
    setEditScore(course.score !== null ? String(course.score) : '');
    setEditStatus(course.status);
  };

  const handleSaveCourseEdit = async (course: CourseRecord) => {
    if (!student) return;
    setCourseErr(null);
    const parsedScore = editScore.trim() === '' ? null : Number(editScore);
    if (
      parsedScore !== null &&
      (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 10)
    ) {
      setCourseErr(t('home.invalidScore'));
      return;
    }
    setSavingCourse(true);
    try {
      await portalApi.updateLearningRecord(student.studentId, course.id, {
        score: parsedScore,
        status: editStatus,
      });
      setEditingCourseId(null);
      invalidateStudentsList();
      setUpdateMsg(t('home.courseUpdated'));
      await refresh();
    } catch (err) {
      setCourseErr(
        err instanceof Error ? err.message : t('home.courseActionError'),
      );
    } finally {
      setSavingCourse(false);
    }
  };

  const handleDeleteCourse = async (recordId: number) => {
    if (!student) return;
    setCourseErr(null);
    try {
      await portalApi.deleteLearningRecord(student.studentId, recordId);
      invalidateStudentsList();
      setUpdateMsg(t('home.courseDeleted'));
      await refresh();
    } catch (err) {
      setCourseErr(
        err instanceof Error ? err.message : t('home.courseActionError'),
      );
    }
  };

  const handleExportTranscript = () => {
    if (!student || !learning.data) return;
    const esc = (v: string | number | null | undefined) => {
      const s = String(v ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [
      [
        t('fields.studentId'),
        t('fields.fullName'),
        t('fields.className'),
        t('fields.major'),
        t('fields.cohort'),
        t('fields.gpa'),
      ]
        .map(esc)
        .join(','),
      [
        student.studentId,
        student.fullName,
        student.className || '',
        student.major,
        student.cohort,
        student.gpa.toFixed(2),
      ]
        .map(esc)
        .join(','),
      '',
      [
        t('home.courseCode'),
        t('home.courseName'),
        t('home.credits'),
        t('fields.semester'),
        t('home.score'),
        t('fields.status'),
      ]
        .map(esc)
        .join(','),
      ...learning.data.courses.map((c) =>
        [
          c.courseCode,
          c.courseName,
          c.credits,
          c.semester,
          c.score !== null ? c.score.toFixed(1) : '',
          t(`courseStatus.${c.status}`),
        ]
          .map(esc)
          .join(','),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${student.studentId}-transcript.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onSubmitUpdate = async (values: UpdateStudentFormValues) => {
    setUpdateMsg(null);
    setUpdateErr(null);
    try {
      await portalApi.updateStudent(activeId, values);
      invalidateStudentsList();
      invalidateFinanceList();
      invalidateAllPayments();
      setUpdateMsg(`Đã cập nhật thông tin đào tạo cho ${activeId}.`);
      setEditing(false);
      await refresh();
    } catch (err) {
      setUpdateErr(
        err instanceof Error ? err.message : 'Cập nhật thất bại.',
      );
    }
  };

  const student = academic.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {t('home.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{t('home.subtitle')}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          className="w-full gap-1.5 rounded-xl bg-white sm:w-auto"
          onClick={() => void refresh()}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          {t('common.refresh')}
        </Button>
      </div>

      {/* Lookup Bar */}
      <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <CardContent className="pt-5">
          <StudentLookupForm
            initialStudentId={activeId}
            onSubmitStudentId={handleLookup}
          />
        </CardContent>
      </Card>

      <NoticePopup message={updateMsg} onClose={() => setUpdateMsg(null)} />

      {/* Layout 3: Sticky Profile Sidebar (300px) + Vertical Tables (1fr) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* LEFT STICKY PROFILE SIDEBAR */}
        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:sticky lg:top-6">
          <CardContent className="space-y-4 pt-5">
            {academic.loading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-14 w-14 rounded-full bg-zinc-200" />
                <div className="h-5 w-3/4 rounded bg-zinc-200" />
                <div className="h-4 w-1/2 rounded bg-zinc-100" />
                <div className="h-24 rounded-xl bg-zinc-100" />
              </div>
            ) : academic.error || !student ? (
              <Alert variant="destructive" className="rounded-xl">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {academic.error || t('common.notFound', 'Không tìm thấy sinh viên.')}
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  {student.avatarUrl ? (
                    <img
                      src={student.avatarUrl}
                      alt={student.fullName}
                      className="h-14 w-14 rounded-full border border-zinc-200 object-cover shadow-xs"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500 text-base font-bold text-white shadow-xs">
                      {getInitials(student.fullName)}
                    </div>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${academicStatusMap[student.academicStatus].className}`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {t(`status.${student.academicStatus}`)}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    {student.studentId} · {student.cohort}
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold tracking-tight text-zinc-900">
                    {student.fullName}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    <span className="truncate">{student.email}</span>
                  </p>
                </div>

                {/* Quick Highlight Metrics */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-2.5">
                    <p className="flex items-center gap-1 text-[11px] text-zinc-500">
                      <Award className="h-3.5 w-3.5 text-indigo-500" />
                      GPA
                    </p>
                    <p className="mt-1 text-base font-bold tabular-nums text-indigo-600">
                      {student.gpa.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-2.5">
                    <p className="flex items-center gap-1 text-[11px] text-zinc-500">
                      <BookMarked className="h-3.5 w-3.5 text-zinc-400" />
                      {t('home.completedCredits')}
                    </p>
                    <p className="mt-1 truncate text-base font-bold tabular-nums text-zinc-900">
                      {learning.data
                        ? `${learning.data.summary.completedCredits} ${t('home.creditsUnit')}`
                        : '—'}
                    </p>
                  </div>
                </div>

                {/* Profile Metadata */}
                <div className="space-y-2 border-t border-zinc-100 pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <GraduationCap className="h-3.5 w-3.5 text-zinc-400" />
                      {t('fields.major')}
                    </span>
                    <span className="text-right font-medium text-zinc-900">
                      {student.major}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <BookMarked className="h-3.5 w-3.5 text-zinc-400" />
                      {t('fields.className')}
                    </span>
                    <span className="font-medium text-zinc-900">
                      {student.className || t('common.unassigned')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <Layers className="h-3.5 w-3.5 text-zinc-400" />
                      {t('fields.portalAccount')}
                    </span>
                    <span className="truncate font-mono text-[11px] text-zinc-700">
                      {student.portalAccount ||
                        formatStudentPtitEmail(
                          student.fullName,
                          student.studentId,
                        )}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={resettingPwd}
                    className="w-full gap-1.5 rounded-xl bg-white text-xs"
                    onClick={() => void handleResetPassword()}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    {resettingPwd ? t('common.saving') : t('home.resetPwd')}
                  </Button>
                  <Button
                    type="button"
                    variant={editing ? 'secondary' : 'outline'}
                    size="sm"
                    className="w-full gap-1.5 rounded-xl bg-white"
                    onClick={() => {
                      if (editing && academic.data) {
                        reset({
                          fullName: academic.data.fullName,
                          email: academic.data.email,
                          major: academic.data.major,
                          className: academic.data.className || '',
                          cohort: academic.data.cohort,
                          gpa: academic.data.gpa,
                          academicStatus: academic.data.academicStatus,
                        });
                      }
                      setEditing((v) => !v);
                      setUpdateMsg(null);
                      setUpdateErr(null);
                    }}
                  >
                    {editing ? (
                      <>
                        <X className="h-3.5 w-3.5" />
                        {t('home.closeEdit')}
                      </>
                    ) : (
                      <>
                        <Pencil className="h-3.5 w-3.5" />
                        {t('home.editTraining')}
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* RIGHT SCROLLABLE TABLES */}
        <div className="min-w-0 space-y-5">
          {editing && student && (
            <Card className="rounded-2xl border-indigo-200 bg-indigo-50/30 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {t('home.editTitle', { studentId: student.studentId })}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {updateErr && (
                  <Alert variant="destructive" className="mb-4 rounded-xl">
                    <AlertDescription>{updateErr}</AlertDescription>
                  </Alert>
                )}
                <form
                  onSubmit={handleSubmit(onSubmitUpdate)}
                  className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.fullName')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      {...register('fullName')}
                    />
                    {errors.fullName && (
                      <p className="text-xs text-red-600">
                        {errors.fullName.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.email')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="text-xs text-red-600">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.major')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      {...register('major')}
                    />
                    {errors.major && (
                      <p className="text-xs text-red-600">
                        {errors.major.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.className')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      placeholder="D22CQCN01-B"
                      {...register('className')}
                    />
                    {errors.className && (
                      <p className="text-xs text-red-600">
                        {errors.className.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.cohort')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      {...register('cohort')}
                    />
                    {errors.cohort && (
                      <p className="text-xs text-red-600">
                        {errors.cohort.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.gpa')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      type="number"
                      step="0.01"
                      {...register('gpa', { valueAsNumber: true })}
                    />
                    {errors.gpa && (
                      <p className="text-xs text-red-600">
                        {errors.gpa.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.academicStatus')}</Label>
                    <select
                      {...register('academicStatus')}
                      className="h-9 w-full rounded-xl border border-input bg-white px-3 text-xs"
                    >
                      <option value="ACTIVE">{t('status.ACTIVE')} (ACTIVE)</option>
                      <option value="RESERVED">{t('status.RESERVED')} (RESERVED)</option>
                      <option value="GRADUATED">
                        {t('status.GRADUATED')} (GRADUATED)
                      </option>
                    </select>
                  </div>
                  <div className="flex items-end justify-end gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-xl bg-white"
                      onClick={() => {
                        if (academic.data) {
                          reset({
                            fullName: academic.data.fullName,
                            email: academic.data.email,
                            major: academic.data.major,
                            className: academic.data.className || '',
                            cohort: academic.data.cohort,
                            gpa: academic.data.gpa,
                            academicStatus: academic.data.academicStatus,
                          });
                        }
                        setEditing(false);
                      }}
                    >
                      {t('common.cancel')}
                    </Button>
                    <Button
                      type="submit"
                      className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? t('common.saving') : t('common.saveChanges')}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* 1. Learning Records Table */}
          <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <CardHeader className="space-y-3 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                    {t('home.learningTitle')}
                  </CardTitle>
                  <CardDescription className="text-xs text-zinc-500">
                    {t('home.completedCredits')}:{' '}
                    <strong className="text-zinc-800">
                      {learning.data?.summary.completedCredits ?? 0} {t('home.creditsUnit')}
                    </strong>{' '}
                    · {t('home.inProgressCredits')}:{' '}
                    <strong className="text-zinc-800">
                      {learning.data?.summary.inProgressCredits ?? 0} {t('home.creditsUnit')}
                    </strong>
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
                    {t('home.coursesCount', { count: filteredCourses.length })}
                  </span>
                  {student && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 rounded-xl bg-white text-xs"
                        disabled={!learning.data || filteredCourses.length === 0}
                        onClick={handleExportTranscript}
                      >
                        <Download className="h-3.5 w-3.5" />
                        {t('home.exportTranscript')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 gap-1.5 rounded-xl bg-zinc-900 text-xs text-white hover:bg-zinc-800"
                        onClick={() => {
                          setCourseErr(null);
                          setAddCourseOpen((v) => !v);
                        }}
                      >
                        {addCourseOpen ? (
                          <X className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        {addCourseOpen ? t('common.close') : t('home.addCourse')}
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {learning.data && learning.data.courses.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(['ALL', 'PASSED', 'IN_PROGRESS', 'FAILED'] as const).map(
                      (st) => {
                        const active = courseStatusFilter === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setCourseStatusFilter(st)}
                            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                              active
                                ? 'bg-zinc-900 text-white'
                                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                            }`}
                          >
                            {st === 'ALL'
                              ? t('common.all')
                              : t(`courseStatus.${st}`)}
                          </button>
                        );
                      },
                    )}
                  </div>

                  {courseSemesters.length > 0 && (
                    <select
                      aria-label={t('fields.semester')}
                      value={effectiveCourseSemester}
                      onChange={(e) => setCourseSemesterFilter(e.target.value)}
                      className="h-8 rounded-full border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none focus:border-indigo-500"
                    >
                      <option value="ALL">
                        {t('common.allSemesters')} ({courseSemesters.length})
                      </option>
                      {courseSemesters.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              {courseErr && (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{courseErr}</AlertDescription>
                </Alert>
              )}

              {addCourseOpen && student && (
                <form
                  onSubmit={(e) => void handleAddCourse(e)}
                  className="grid gap-3 rounded-xl border border-indigo-200 bg-indigo-50/30 p-3.5 sm:grid-cols-2 lg:grid-cols-6"
                >
                  <div className="space-y-1">
                    <Label className="text-[11px]">{t('home.courseCode')}</Label>
                    <Input
                      required
                      className="h-8 rounded-lg bg-white text-xs"
                      placeholder="INT1340"
                      value={newCourseCode}
                      onChange={(e) => setNewCourseCode(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1 lg:col-span-2">
                    <Label className="text-[11px]">{t('home.courseName')}</Label>
                    <Input
                      required
                      className="h-8 rounded-lg bg-white text-xs"
                      value={newCourseName}
                      onChange={(e) => setNewCourseName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">{t('home.credits')}</Label>
                    <Input
                      required
                      type="number"
                      min={1}
                      max={15}
                      className="h-8 rounded-lg bg-white text-xs"
                      value={newCourseCredits}
                      onChange={(e) =>
                        setNewCourseCredits(Number(e.target.value))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">{t('fields.semester')}</Label>
                    <Input
                      required
                      className="h-8 rounded-lg bg-white text-xs"
                      placeholder="HK1 2025-2026"
                      value={newCourseSemester}
                      onChange={(e) => setNewCourseSemester(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">{t('home.score')}</Label>
                    <div className="flex gap-1.5">
                      <Input
                        type="number"
                        step="0.1"
                        min={0}
                        max={10}
                        placeholder="0-10"
                        className="h-8 rounded-lg bg-white text-xs"
                        value={newCourseScore}
                        onChange={(e) => setNewCourseScore(e.target.value)}
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={addingCourse}
                        className="h-8 shrink-0 rounded-lg bg-zinc-900 px-3 text-xs text-white hover:bg-zinc-800"
                      >
                        {addingCourse ? t('common.saving') : t('common.save')}
                      </Button>
                    </div>
                  </div>
                </form>
              )}

              {learning.loading ? (
                <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />
              ) : learning.error ? (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{learning.error}</AlertDescription>
                </Alert>
              ) : !learning.data || filteredCourses.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">
                  {t('home.noLearning')}
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200/70">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/70">
                        <TableHead className="w-24">{t('home.courseCode')}</TableHead>
                        <TableHead>{t('home.courseName')}</TableHead>
                        <TableHead className="text-center">{t('home.credits')}</TableHead>
                        <TableHead>{t('fields.semester')}</TableHead>
                        <TableHead className="text-right">{t('home.score')}</TableHead>
                        <TableHead className="text-center">
                          {t('fields.status')}
                        </TableHead>
                        <TableHead className="w-24 text-center">
                          {t('common.actions')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCourses.map((course) => {
                        const isEditingRow = editingCourseId === course.id;
                        return (
                          <TableRow
                            key={course.id}
                            className="text-xs hover:bg-zinc-50/50"
                          >
                            <TableCell>
                              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-700">
                                {course.courseCode}
                              </span>
                            </TableCell>
                            <TableCell className="font-medium text-zinc-900">
                              {course.courseName}
                            </TableCell>
                            <TableCell className="text-center tabular-nums text-zinc-600">
                              {course.credits}
                            </TableCell>
                            <TableCell className="text-zinc-500">
                              {course.semester}
                            </TableCell>
                            <TableCell className="text-right font-bold tabular-nums text-zinc-900">
                              {isEditingRow ? (
                                <Input
                                  type="number"
                                  step="0.1"
                                  min={0}
                                  max={10}
                                  className="ml-auto h-7 w-16 rounded-lg bg-white text-right text-xs"
                                  value={editScore}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setEditScore(val);
                                    if (val.trim() === '') {
                                      setEditStatus('IN_PROGRESS');
                                    } else {
                                      const n = Number(val);
                                      if (!Number.isNaN(n) && n >= 0 && n <= 10) {
                                        setEditStatus(n >= 4 ? 'PASSED' : 'FAILED');
                                      }
                                    }
                                  }}
                                />
                              ) : course.score !== null ? (
                                course.score.toFixed(1)
                              ) : (
                                '—'
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              {isEditingRow ? (
                                <select
                                  aria-label={t('fields.status')}
                                  value={editStatus}
                                  onChange={(e) =>
                                    setEditStatus(
                                      e.target.value as
                                        | 'PASSED'
                                        | 'IN_PROGRESS'
                                        | 'FAILED',
                                    )
                                  }
                                  className="h-7 rounded-lg border border-zinc-200 bg-white px-2 text-[11px]"
                                >
                                  <option value="IN_PROGRESS">
                                    {t('courseStatus.IN_PROGRESS')}
                                  </option>
                                  <option value="PASSED">
                                    {t('courseStatus.PASSED')}
                                  </option>
                                  <option value="FAILED">
                                    {t('courseStatus.FAILED')}
                                  </option>
                                </select>
                              ) : (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                    course.status === 'PASSED'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : course.status === 'FAILED'
                                        ? 'bg-rose-50 text-rose-700'
                                        : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {course.status === 'PASSED' ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : course.status === 'FAILED' ? (
                                    <AlertCircle className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                  {t(`courseStatus.${course.status}`)}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              {isEditingRow ? (
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    disabled={savingCourse}
                                    onClick={() =>
                                      void handleSaveCourseEdit(course)
                                    }
                                    className="rounded-lg bg-emerald-600 p-1 text-white hover:bg-emerald-700"
                                    title={t('common.save')}
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingCourseId(null)}
                                    className="rounded-lg border border-zinc-200 bg-white p-1 text-zinc-600 hover:bg-zinc-100"
                                    title={t('common.cancel')}
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => startEditCourse(course)}
                                    className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                                    title={t('home.editCourseScore')}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeleteCourse(course.id)
                                    }
                                    className="rounded-lg p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                                    title={t('home.deleteCourse')}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
