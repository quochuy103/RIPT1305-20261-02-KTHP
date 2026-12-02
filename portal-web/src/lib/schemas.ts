import { z } from 'zod';

export const STUDENT_ID_REGEX = /^SV\d{3,6}$/;

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Vui lòng nhập tên đăng nhập'),
  password: z.string().trim().min(1, 'Vui lòng nhập mật khẩu'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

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
  email: z.string().trim().email('Email không đúng định dạng'),
  major: z.string().trim().min(2, 'Ngành học không được để trống'),
  cohort: z.string().trim().min(2, 'Khóa học không được để trống (VD: K19)'),
  gpa: z
    .number({ error: 'GPA phải là số' })
    .min(0, 'GPA tối thiểu là 0.0')
    .max(4, 'GPA tối đa là 4.0'),
});

export type CreateStudentFormValues = z.infer<typeof createStudentSchema>;

export const updateStudentSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự'),
  email: z.string().trim().email('Email không đúng định dạng'),
  major: z.string().trim().min(2, 'Ngành học không được để trống'),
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
  semester: z.string().trim().min(2, 'Học kỳ không được để trống'),
  title: z.string().trim().min(3, 'Tên khoản thu tối thiểu 3 ký tự'),
  amount: z
    .number({ error: 'Số tiền phải là số nguyên' })
    .int('Số tiền phải là số nguyên (VND)')
    .min(1000, 'Số tiền tối thiểu là 1.000 VND'),
  dueDate: z.string().trim().min(4, 'Vui lòng nhập hạn đóng (YYYY-MM-DD)'),
});

export type CreateTuitionFormValues = z.infer<typeof createTuitionSchema>;
