import { z } from 'zod';

export const STUDENT_ID_REGEX = /^SV\d{3,6}$/;
export const PTIT_EMAIL_REGEX = /^[^@\s]+@ptit\.stu\.edu\.vn$/i;

export function formatStudentPtitEmail(
  fullName: string,
  studentId?: string,
): string {
  const parts = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const normalizedId = studentId?.trim().toLowerCase();
  if (parts.length === 0) {
    return normalizedId ? `${normalizedId}@ptit.stu.edu.vn` : '';
  }
  const givenName = parts[parts.length - 1];
  const initials = parts.slice(0, -1).map((p) => p[0]);
  const localParts = [givenName, ...initials];
  if (normalizedId) {
    localParts.push(normalizedId);
  }
  return `${localParts.join('.')}@ptit.stu.edu.vn`;
}

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập email đăng nhập')
    .refine((val) => PTIT_EMAIL_REGEX.test(val), {
      message: 'Email phải đúng chuẩn ...@ptit.stu.edu.vn',
    }),
  password: z.string().trim().min(1, 'Vui lòng nhập mật khẩu'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    oldPassword: z.string().trim().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z.string().trim().min(6, 'Mật khẩu mới tối thiểu 6 ký tự'),
    confirmPassword: z.string().trim().min(1, 'Vui lòng xác nhận mật khẩu mới'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const studentLookupSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mã sinh viên')
    .transform((val) => val.toUpperCase())
    .refine((val) => STUDENT_ID_REGEX.test(val), {
      message: 'Mã sinh viên phải theo định dạng SVxxx (ví dụ: SV001)',
    }),
});

export type StudentLookupFormValues = z.infer<typeof studentLookupSchema>;

export const createStudentSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(1, 'Mã sinh viên không được để trống')
    .transform((val) => val.toUpperCase())
    .refine((val) => STUDENT_ID_REGEX.test(val), {
      message: 'Mã sinh viên phải theo định dạng SVxxx (ví dụ: SV006)',
    }),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự'),
  email: z
    .string()
    .trim()
    .email('Email không đúng định dạng')
    .refine((val) => PTIT_EMAIL_REGEX.test(val), {
      message:
        'Email sinh viên phải đúng chuẩn <tên>.<họ-đệm>.<mã-sv>@ptit.stu.edu.vn (VD: an.n.v.sv001@ptit.stu.edu.vn)',
    }),
  major: z.string().trim().min(2, 'Ngành học không được để trống'),
  className: z
    .string()
    .trim()
    .min(2, 'Lớp không được để trống (VD: D23CQCN01-B)')
    .transform((val) => val.toUpperCase()),
  cohort: z.string().trim().min(2, 'Khóa học không được để trống (VD: K19)'),
  gpa: z
    .number({ error: 'GPA phải là số' })
    .min(0, 'GPA tối thiểu là 0.0')
    .max(4, 'GPA tối đa là 4.0'),
});

export type CreateStudentFormValues = z.infer<typeof createStudentSchema>;

export const updateStudentSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự'),
  email: z
    .string()
    .trim()
    .email('Email không đúng định dạng')
    .refine((val) => PTIT_EMAIL_REGEX.test(val), {
      message:
        'Email sinh viên phải đúng chuẩn <tên>.<họ-đệm>.<mã-sv>@ptit.stu.edu.vn (VD: an.n.v.sv001@ptit.stu.edu.vn)',
    }),
  major: z.string().trim().min(2, 'Ngành học không được để trống'),
  className: z
    .string()
    .trim()
    .min(2, 'Lớp không được để trống')
    .transform((val) => val.toUpperCase()),
  cohort: z.string().trim().min(2, 'Khóa học không được để trống'),
  gpa: z
    .number({ error: 'GPA phải là số' })
    .min(0, 'GPA tối thiểu là 0.0')
    .max(4, 'GPA tối đa là 4.0'),
  academicStatus: z.enum(['ACTIVE', 'RESERVED', 'GRADUATED']),
});

export type UpdateStudentFormValues = z.infer<typeof updateStudentSchema>;

export const createTuitionSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mã sinh viên')
    .transform((val) => val.toUpperCase())
    .refine((val) => STUDENT_ID_REGEX.test(val), {
      message: 'Mã sinh viên phải theo định dạng SVxxx (ví dụ: SV001)',
    }),
  semester: z
    .string()
    .trim()
    .min(2, 'Học kỳ không được để trống')
    .max(50, 'Học kỳ tối đa 50 ký tự'),
  title: z
    .string()
    .trim()
    .min(3, 'Tên khoản thu tối thiểu 3 ký tự')
    .max(200, 'Tên khoản thu tối đa 200 ký tự'),
  amount: z
    .number({ error: 'Số tiền phải là số nguyên' })
    .int('Số tiền phải là số nguyên (VND)')
    .min(1000, 'Số tiền tối thiểu là 1.000 VND')
    .max(2000000000, 'Số tiền tối đa là 2.000.000.000 VND'),
  dueDate: z
    .string()
    .trim()
    .min(4, 'Vui lòng chọn hạn đóng (YYYY-MM-DD)')
    .max(20, 'Hạn đóng tối đa 20 ký tự'),
});

export type CreateTuitionFormValues = z.infer<typeof createTuitionSchema>;

export const createSemesterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Tên học kỳ tối thiểu 2 ký tự (VD: HK3 2025-2026)')
    .max(50, 'Tên học kỳ tối đa 50 ký tự'),
  academicYear: z
    .string()
    .trim()
    .min(4, 'Năm học tối thiểu 4 ký tự (VD: 2025-2026)')
    .max(20, 'Năm học tối đa 20 ký tự'),
});

export type CreateSemesterFormValues = z.infer<typeof createSemesterSchema>;
