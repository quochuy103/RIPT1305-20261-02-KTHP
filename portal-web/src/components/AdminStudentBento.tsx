import {
  AlertCircle,
  Award,
  BookMarked,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  GraduationCap,
  Layers,
  Mail,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type {
  LearningRecordsResponse,
  SliceResult,
  Student,
  TuitionResponse,
} from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const academicStatusMap = {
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

const tuitionBadgeMap = {
  PAID: { text: 'Đã đóng đủ', className: 'bg-emerald-50 text-emerald-700' },
  PARTIAL: { text: 'Đóng 1 phần', className: 'bg-amber-50 text-amber-700' },
  UNPAID: { text: 'Chưa đóng', className: 'bg-rose-50 text-rose-700' },
};

function getGpaClassification(gpa: number) {
  if (gpa >= 3.6) return 'Xuất sắc';
  if (gpa >= 3.2) return 'Giỏi';
  if (gpa >= 2.5) return 'Khá';
  if (gpa >= 2.0) return 'Trung bình';
  return 'Cần cải thiện';
}

function getInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return (parts[0] || 'SV').slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const cardClass =
  'rounded-2xl border border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]';

const TUITION_PAGE_SIZE = 3;

interface AdminStudentBentoProps {
  academic: SliceResult<Student>;
  learning: SliceResult<LearningRecordsResponse>;
  finance: SliceResult<TuitionResponse>;
}

export function AdminStudentBento({
  academic,
  learning,
  finance,
}: AdminStudentBentoProps) {
  const [selectedSemester, setSelectedSemester] = useState<string>('ALL');
  const [tuitionPage, setTuitionPage] = useState<number>(1);

  const semesters = useMemo(() => {
    if (!finance.data) return [];
    if (finance.data.semesters && finance.data.semesters.length > 0) {
      return finance.data.semesters;
    }
    return Array.from(
      new Set(finance.data.items.map((item) => item.semester).filter(Boolean)),
    ).sort();
  }, [finance.data]);

  const activeSemester =
    selectedSemester !== 'ALL' && semesters.includes(selectedSemester)
      ? selectedSemester
      : 'ALL';

  const displayedItems = useMemo(() => {
    if (!finance.data) return [];
    if (activeSemester === 'ALL') return finance.data.items;
    return finance.data.items.filter((item) => item.semester === activeSemester);
  }, [finance.data, activeSemester]);

  const totalTuitionPages = Math.max(
    1,
    Math.ceil(displayedItems.length / TUITION_PAGE_SIZE),
  );
  const safeTuitionPage = Math.min(tuitionPage, totalTuitionPages);
  const paginatedTuitionItems = useMemo(() => {
    const start = (safeTuitionPage - 1) * TUITION_PAGE_SIZE;
    return displayedItems.slice(start, start + TUITION_PAGE_SIZE);
  }, [displayedItems, safeTuitionPage]);

  const displayedSummary = useMemo(() => {
    if (!finance.data) {
      return { totalAmount: 0, paidAmount: 0, remainingDebt: 0 };
    }
    if (activeSemester === 'ALL') return finance.data.summary;
    return {
      totalAmount: displayedItems.reduce((s, i) => s + i.amount, 0),
      paidAmount: displayedItems.reduce((s, i) => s + i.paidAmount, 0),
      remainingDebt: displayedItems.reduce((s, i) => s + i.remainingAmount, 0),
    };
  }, [finance.data, activeSemester, displayedItems]);

  const paidPercent =
    displayedSummary.totalAmount > 0
      ? Math.round(
          (displayedSummary.paidAmount / displayedSummary.totalAmount) * 100,
        )
      : 0;

  const semesterSummaries = useMemo(() => {
    if (!finance.data) return [];
    if (
      finance.data.semesterSummaries &&
      finance.data.semesterSummaries.length > 0
    ) {
      return finance.data.semesterSummaries;
    }
    return semesters.map((sem) => {
      const rows = finance.data!.items.filter((r) => r.semester === sem);
      return {
        semester: sem,
        totalAmount: rows.reduce((s, r) => s + r.amount, 0),
        paidAmount: rows.reduce((s, r) => s + r.paidAmount, 0),
        remainingDebt: rows.reduce((s, r) => s + r.remainingAmount, 0),
        itemsCount: rows.length,
        paidCount: rows.filter((r) => r.status === 'PAID').length,
      };
    });
  }, [finance.data, semesters]);

  if (academic.error && !academic.loading) {
    return (
      <Alert variant="destructive" className="rounded-2xl">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>
          {academic.httpStatus === 404
            ? 'Không tìm thấy sinh viên'
            : 'Không thể tải hồ sơ sinh viên'}
        </AlertTitle>
        <AlertDescription>{academic.error}</AlertDescription>
      </Alert>
    );
  }

  const student = academic.data;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* ROW 1 LEFT (lg:col-span-5): Student Profile Hero Tile */}
      <div
        className={`${cardClass} flex flex-col justify-between p-5 lg:col-span-5`}
      >
        {academic.loading || !student ? (
          <div className="animate-pulse space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-zinc-200" />
              <div className="space-y-2">
                <div className="h-4 w-40 rounded bg-zinc-200" />
                <div className="h-3 w-48 rounded bg-zinc-100" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="h-14 rounded-xl bg-zinc-100" />
              <div className="h-14 rounded-xl bg-zinc-100" />
              <div className="h-14 rounded-xl bg-zinc-100" />
              <div className="h-14 rounded-xl bg-zinc-100" />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-sm font-bold text-white shadow-xs">
                  {getInitials(student.fullName)}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    Hồ sơ sinh viên · {student.studentId}
                  </p>
                  <h2 className="truncate text-lg font-bold tracking-tight text-zinc-900">
                    {student.fullName}
                  </h2>
                  <p className="truncate text-xs text-zinc-500">
                    {student.email}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${academicStatusMap[student.academicStatus].className}`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {academicStatusMap[student.academicStatus].text}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3">
                <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <GraduationCap className="h-3.5 w-3.5 text-zinc-400" />
                  Chuyên ngành
                </p>
                <p className="mt-1 text-sm font-semibold text-zinc-900">
                  {student.major}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3">
                <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <BookMarked className="h-3.5 w-3.5 text-zinc-400" />
                  Lớp hành chính
                </p>
                <p className="mt-1 text-sm font-semibold text-zinc-900">
                  {student.className || 'Chưa phân lớp'}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3">
                <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <Layers className="h-3.5 w-3.5 text-zinc-400" />
                  Khóa đào tạo
                </p>
                <p className="mt-1 text-sm font-semibold text-zinc-900">
                  {student.cohort}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3">
                <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <Mail className="h-3.5 w-3.5 text-zinc-400" />
                  Tài khoản cổng
                </p>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-zinc-800">
                  {`${student.studentId.toLowerCase()}@ptit.stu.edu.vn`}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ROW 1 RIGHT (lg:col-span-7): 2x2 Bento KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
        {/* KPI 1: GPA */}
        <div className={`${cardClass} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              GPA Tích lũy
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
              <Award className="h-4 w-4" />
            </div>
          </div>
          {student ? (
            <div className="mt-3 space-y-2.5">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums text-indigo-600">
                  {student.gpa.toFixed(2)}
                </span>
                <span className="text-xs text-zinc-400">/ 4.00</span>
                <span className="ml-auto rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                  {getGpaClassification(student.gpa)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-indigo-500"
                  style={{
                    width: `${Math.min(100, Math.round((student.gpa / 4) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="mt-3 h-12 animate-pulse rounded-xl bg-zinc-100" />
          )}
        </div>

        {/* KPI 2: Credit Progress */}
        <div className={`${cardClass} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Tiến độ tín chỉ
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
              <BookMarked className="h-4 w-4" />
            </div>
          </div>
          {learning.data ? (
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-2 py-2">
                <p className="text-lg font-bold tabular-nums text-indigo-600">
                  {learning.data.summary.completedCredits}
                </p>
                <p className="text-[11px] text-zinc-500">Đã đạt</p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-2 py-2">
                <p className="text-lg font-bold tabular-nums text-zinc-900">
                  {learning.data.summary.inProgressCredits}
                </p>
                <p className="text-[11px] text-zinc-500">Đang học</p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-2 py-2">
                <p className="text-lg font-bold tabular-nums text-zinc-900">
                  {learning.data.summary.totalCourses}
                </p>
                <p className="text-[11px] text-zinc-500">Học phần</p>
              </div>
            </div>
          ) : (
            <div className="mt-3 h-12 animate-pulse rounded-xl bg-zinc-100" />
          )}
        </div>

        {/* KPI 3: Tuition Debt Summary */}
        <div className={`${cardClass} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              {activeSemester === 'ALL'
                ? 'Công nợ tổng thể'
                : `Công nợ · ${activeSemester}`}
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          {finance.loading ? (
            <div className="mt-3 h-14 animate-pulse rounded-xl bg-zinc-100" />
          ) : finance.error ? (
            <p className="mt-2 text-xs text-rose-600">{finance.error}</p>
          ) : (
            <div className="mt-3 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`text-xl font-bold tabular-nums ${
                    displayedSummary.remainingDebt > 0
                      ? 'text-rose-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {formatVnd(displayedSummary.remainingDebt)}
                </span>
                <span className="text-xs font-semibold tabular-nums text-zinc-600">
                  {paidPercent}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                  style={{ width: `${paidPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Đã đóng {formatVnd(displayedSummary.paidAmount)} /{' '}
                {formatVnd(displayedSummary.totalAmount)}
              </p>
            </div>
          )}
        </div>

        {/* KPI 4: Debt Breakdown by Semester */}
        <div className={`${cardClass} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Công nợ theo học kỳ
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          {semesterSummaries.length === 0 ? (
            <p className="mt-3 text-xs text-zinc-500">
              Chưa có dữ liệu học kỳ.
            </p>
          ) : (
            <div className="mt-3 max-h-24 space-y-1.5 overflow-y-auto pr-0.5">
              {semesterSummaries.map((s) => (
                <button
                  key={s.semester}
                  type="button"
                  onClick={() => {
                    setSelectedSemester((prev) =>
                      prev === s.semester ? 'ALL' : s.semester,
                    );
                    setTuitionPage(1);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-xs transition-colors ${
                    activeSemester === s.semester
                      ? 'border-zinc-900 bg-zinc-100'
                      : 'border-zinc-200/70 bg-zinc-50/50 hover:bg-zinc-100/70'
                  }`}
                >
                  <span className="font-medium text-zinc-800">
                    {s.semester} ({s.paidCount}/{s.itemsCount})
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      s.remainingDebt > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {s.remainingDebt > 0
                      ? `Nợ ${formatVnd(s.remainingDebt)}`
                      : 'Hoàn tất'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ROW 2 LEFT (lg:col-span-7): Detailed Courses Matrix */}
      <div className={`${cardClass} self-start p-5 lg:col-span-7`}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-zinc-900">
              Bảng học phần &amp; Kết quả học tập
            </h3>
            <p className="text-xs text-zinc-500">
              Chi tiết từng môn học, số tín chỉ và điểm tổng kết
            </p>
          </div>
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
            {learning.data?.courses.length ?? 0} môn học
          </span>
        </div>

        {learning.loading && (
          <div className="animate-pulse grid gap-2.5 sm:grid-cols-2">
            <div className="h-24 rounded-xl bg-zinc-100" />
            <div className="h-24 rounded-xl bg-zinc-100" />
            <div className="h-24 rounded-xl bg-zinc-100" />
            <div className="h-24 rounded-xl bg-zinc-100" />
          </div>
        )}

        {!learning.loading && learning.error && (
          <Alert variant="destructive" className="rounded-xl">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{learning.error}</AlertDescription>
          </Alert>
        )}

        {!learning.loading && learning.data && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {learning.data.courses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200/70 bg-white p-3.5 transition-colors hover:border-zinc-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700">
                    {course.courseCode}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      course.status === 'PASSED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {course.status === 'PASSED' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {course.status === 'PASSED' ? 'Đạt' : 'Đang học'}
                  </span>
                </div>

                <p className="mt-2 text-sm font-semibold text-zinc-900">
                  {course.courseName}
                </p>

                <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2 text-xs text-zinc-500">
                  <span>
                    {course.credits} tín chỉ · {course.semester}
                  </span>
                  <span className="font-bold tabular-nums text-zinc-900">
                    {course.score !== null
                      ? `${course.score.toFixed(1)}đ`
                      : 'Chưa có điểm'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ROW 2 RIGHT (lg:col-span-5): Tuition Items by Semester (Paginated) */}
      <div className={`${cardClass} flex flex-col self-start p-5 lg:col-span-5`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-zinc-900">
              Chi tiết khoản thu học phí
            </h3>
            <p className="text-xs text-zinc-500">
              Danh sách các khoản thu và hạn thanh toán
            </p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
            <CreditCard className="h-4 w-4" />
          </div>
        </div>

        {semesters.length > 0 && (
          <select
            aria-label="Lọc khoản thu theo học kỳ"
            value={activeSemester}
            onChange={(e) => {
              setSelectedSemester(e.target.value);
              setTuitionPage(1);
            }}
            className="mt-3 h-8 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 outline-none focus:border-indigo-500"
          >
            <option value="ALL">Tất cả học kỳ ({semesters.length})</option>
            {semesters.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
              </option>
            ))}
          </select>
        )}

        <div className="mt-3 space-y-2.5">
          {finance.loading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-zinc-100" />
            </div>
          ) : paginatedTuitionItems.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              Chưa có khoản thu nào.
            </p>
          ) : (
            paginatedTuitionItems.map((item) => (
              <div
                key={item.feeId}
                className="rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-zinc-900">{item.title}</p>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tuitionBadgeMap[item.status].className}`}
                  >
                    {tuitionBadgeMap[item.status].text}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {item.feeId} · {item.semester} · Hạn: {item.dueDate}
                </p>
                <div className="mt-2 flex items-center justify-between border-t border-zinc-200/60 pt-2">
                  <span className="text-zinc-500">
                    Tổng: {formatVnd(item.amount)}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      item.remainingAmount > 0
                        ? 'text-rose-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {item.remainingAmount > 0
                      ? `Còn nợ ${formatVnd(item.remainingAmount)}`
                      : 'Đã đóng đủ'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {totalTuitionPages > 1 && (
          <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 text-xs text-zinc-500">
            <span>
              Trang {safeTuitionPage} / {totalTuitionPages} (
              {displayedItems.length} khoản)
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeTuitionPage <= 1}
                onClick={() => setTuitionPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-45"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Trước
              </button>
              <button
                type="button"
                disabled={safeTuitionPage >= totalTuitionPages}
                onClick={() =>
                  setTuitionPage((p) => Math.min(totalTuitionPages, p + 1))
                }
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-45"
              >
                Sau
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
