-- =========================================================
-- Chủ đề 04: Schema & Seed Data cho MySQL 8.0
-- Database-per-Service: academic_db & finance_db
-- =========================================================

-- ---------------------------------------------------------
-- 1. ACADEMIC DATABASE (academic-api :3001)
-- ---------------------------------------------------------
CREATE DATABASE IF NOT EXISTS academic_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE academic_db;

CREATE TABLE IF NOT EXISTS students (
  studentId VARCHAR(16) NOT NULL,
  fullName VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL,
  major VARCHAR(120) NOT NULL,
  className VARCHAR(40) NOT NULL DEFAULT '',
  cohort VARCHAR(20) NOT NULL,
  gpa FLOAT NOT NULL,
  academicStatus VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  avatarUrl MEDIUMTEXT NULL,
  PRIMARY KEY (studentId),
  UNIQUE KEY uq_students_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS learning_records (
  id INT NOT NULL AUTO_INCREMENT,
  studentId VARCHAR(16) NOT NULL,
  courseCode VARCHAR(20) NOT NULL,
  courseName VARCHAR(150) NOT NULL,
  credits INT NOT NULL,
  semester VARCHAR(40) NOT NULL,
  score FLOAT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
  PRIMARY KEY (id),
  KEY idx_learning_studentId (studentId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO students (studentId, fullName, email, major, className, cohort, gpa, academicStatus) VALUES
  ('SV001', 'Nguyễn Văn An', 'an.n.v.sv001@ptit.stu.edu.vn', 'Kỹ thuật phần mềm', 'D22CQCN01-B', 'K18', 3.40, 'ACTIVE'),
  ('SV002', 'Trần Thị Bình', 'binh.t.t.sv002@ptit.stu.edu.vn', 'Hệ thống thông tin', 'D22CQHT01-B', 'K18', 3.55, 'ACTIVE'),
  ('SV003', 'Lê Hoàng Cường', 'cuong.l.h.sv003@ptit.stu.edu.vn', 'An toàn thông tin', 'D21CQAT01-B', 'K17', 2.70, 'ACTIVE'),
  ('SV004', 'Phạm Minh Dung', 'dung.p.m.sv004@ptit.stu.edu.vn', 'Kỹ thuật phần mềm', 'D23CQCN02-B', 'K19', 2.78, 'RESERVED'),
  ('SV005', 'Hoàng Gia Huy', 'huy.h.g.sv005@ptit.stu.edu.vn', 'Khoa học dữ liệu', 'D20CQKH01-B', 'K16', 3.45, 'GRADUATED'),
  ('SV006', 'Vũ Thị Lan', 'lan.v.t.sv006@ptit.stu.edu.vn', 'Công nghệ đa phương tiện', 'D22CQPT01-B', 'K18', 3.30, 'ACTIVE'),
  ('SV007', 'Đặng Quốc Bảo', 'bao.d.q.sv007@ptit.stu.edu.vn', 'Khoa học máy tính', 'D22CQKH02-B', 'K18', 3.10, 'ACTIVE'),
  ('SV008', 'Bùi Ngọc Mai', 'mai.b.n.sv008@ptit.stu.edu.vn', 'Hệ thống thông tin', 'D23CQHT02-B', 'K19', 3.60, 'ACTIVE'),
  ('SV009', 'Ngô Đức Thịnh', 'thinh.n.d.sv009@ptit.stu.edu.vn', 'An toàn thông tin', 'D21CQAT02-B', 'K17', 2.65, 'ACTIVE'),
  ('SV010', 'Đinh Thảo Vy', 'vy.d.t.sv010@ptit.stu.edu.vn', 'Kỹ thuật phần mềm', 'D23CQCN03-B', 'K19', 3.50, 'ACTIVE');

INSERT IGNORE INTO learning_records (id, studentId, courseCode, courseName, credits, semester, score, status) VALUES
  (1, 'SV001', 'RIPT1305', 'Tích hợp hệ thống', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS'),
  (2, 'SV001', 'INT1340', 'Nhập môn Công nghệ phần mềm', 3, 'HK2 2024-2025', 8.7, 'PASSED'),
  (3, 'SV001', 'INT1319', 'Cơ sở dữ liệu', 3, 'HK1 2024-2025', 8.4, 'PASSED'),
  (4, 'SV001', 'INT1306', 'Cấu trúc dữ liệu và giải thuật', 3, 'HK1 2024-2025', 8.1, 'PASSED'),
  (5, 'SV001', 'INT1332', 'Lập trình hướng đối tượng', 3, 'HK2 2024-2025', 8.8, 'PASSED'),

  (6, 'SV002', 'RIPT1305', 'Tích hợp hệ thống', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS'),
  (7, 'SV002', 'INT1414', 'Phân tích thiết kế hệ thống thông tin', 3, 'HK2 2024-2025', 9.1, 'PASSED'),
  (8, 'SV002', 'INT1319', 'Cơ sở dữ liệu', 3, 'HK1 2024-2025', 8.8, 'PASSED'),
  (9, 'SV002', 'INT1341', 'Nhập môn trí tuệ nhân tạo', 3, 'HK2 2024-2025', 8.6, 'PASSED'),
  (10, 'SV002', 'INT1336', 'Mạng máy tính', 3, 'HK1 2024-2025', 9.0, 'PASSED'),

  (11, 'SV003', 'SEC1301', 'An toàn mạng máy tính', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS'),
  (12, 'SV003', 'SEC1305', 'Mật mã học cơ sở', 3, 'HK2 2024-2025', 7.9, 'PASSED'),
  (13, 'SV003', 'INT1336', 'Mạng máy tính', 3, 'HK1 2024-2025', 8.2, 'PASSED'),
  (14, 'SV003', 'INT1319', 'Cơ sở dữ liệu', 3, 'HK1 2024-2025', 7.4, 'PASSED'),
  (15, 'SV003', 'INT1306', 'Cấu trúc dữ liệu và giải thuật', 3, 'HK2 2024-2025', 3.5, 'FAILED'),

  (16, 'SV004', 'INT1306', 'Cấu trúc dữ liệu và giải thuật', 3, 'HK2 2024-2025', 7.5, 'PASSED'),
  (17, 'SV004', 'INT1319', 'Cơ sở dữ liệu', 3, 'HK1 2024-2025', 7.1, 'PASSED'),
  (18, 'SV004', 'INT1332', 'Lập trình hướng đối tượng', 3, 'HK2 2024-2025', 6.8, 'PASSED'),
  (19, 'SV004', 'BAS1201', 'Toán rời rạc 1', 3, 'HK1 2024-2025', 6.4, 'PASSED'),
  (20, 'SV004', 'INT1340', 'Nhập môn Công nghệ phần mềm', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS'),

  (21, 'SV005', 'DAT1402', 'Học máy ứng dụng', 4, 'HK2 2024-2025', 8.9, 'PASSED'),
  (22, 'SV005', 'DAT1401', 'Khai phá dữ liệu', 3, 'HK1 2024-2025', 8.6, 'PASSED'),
  (23, 'SV005', 'INT1319', 'Cơ sở dữ liệu', 3, 'HK1 2024-2025', 8.4, 'PASSED'),
  (24, 'SV005', 'DAT1405', 'Xử lý dữ liệu lớn', 3, 'HK2 2024-2025', 8.7, 'PASSED'),
  (25, 'SV005', 'INT1341', 'Nhập môn trí tuệ nhân tạo', 3, 'HK1 2024-2025', 8.5, 'PASSED'),

  (26, 'SV006', 'MUL1301', 'Thiết kế đồ họa cơ bản', 3, 'HK1 2024-2025', 8.5, 'PASSED'),
  (27, 'SV006', 'MUL1305', 'Xử lý ảnh số', 3, 'HK2 2024-2025', 8.1, 'PASSED'),
  (28, 'SV006', 'INT1332', 'Lập trình hướng đối tượng', 3, 'HK1 2024-2025', 8.0, 'PASSED'),
  (29, 'SV006', 'MUL1310', 'Thiết kế tương tác người máy', 3, 'HK2 2024-2025', 8.4, 'PASSED'),
  (30, 'SV006', 'RIPT1305', 'Tích hợp hệ thống', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS'),

  (31, 'SV007', 'INT1306', 'Cấu trúc dữ liệu và giải thuật', 3, 'HK1 2024-2025', 8.3, 'PASSED'),
  (32, 'SV007', 'INT1341', 'Nhập môn trí tuệ nhân tạo', 3, 'HK2 2024-2025', 7.9, 'PASSED'),
  (33, 'SV007', 'INT1336', 'Mạng máy tính', 3, 'HK1 2024-2025', 7.5, 'PASSED'),
  (34, 'SV007', 'INT1319', 'Cơ sở dữ liệu', 3, 'HK2 2024-2025', 7.3, 'PASSED'),
  (35, 'SV007', 'RIPT1305', 'Tích hợp hệ thống', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS'),

  (36, 'SV008', 'INT1319', 'Cơ sở dữ liệu', 3, 'HK1 2024-2025', 9.2, 'PASSED'),
  (37, 'SV008', 'INT1414', 'Phân tích thiết kế hệ thống thông tin', 3, 'HK2 2024-2025', 8.9, 'PASSED'),
  (38, 'SV008', 'INT1332', 'Lập trình hướng đối tượng', 3, 'HK1 2024-2025', 8.8, 'PASSED'),
  (39, 'SV008', 'INT1340', 'Nhập môn Công nghệ phần mềm', 3, 'HK2 2024-2025', 9.1, 'PASSED'),
  (40, 'SV008', 'RIPT1305', 'Tích hợp hệ thống', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS'),

  (41, 'SV009', 'SEC1305', 'Mật mã học cơ sở', 3, 'HK1 2024-2025', 7.2, 'PASSED'),
  (42, 'SV009', 'INT1336', 'Mạng máy tính', 3, 'HK1 2024-2025', 7.8, 'PASSED'),
  (43, 'SV009', 'SEC1301', 'An toàn mạng máy tính', 3, 'HK2 2024-2025', 7.5, 'PASSED'),
  (44, 'SV009', 'INT1306', 'Cấu trúc dữ liệu và giải thuật', 3, 'HK2 2024-2025', 3.2, 'FAILED'),
  (45, 'SV009', 'RIPT1305', 'Tích hợp hệ thống', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS'),

  (46, 'SV010', 'INT1340', 'Nhập môn Công nghệ phần mềm', 3, 'HK1 2024-2025', 8.8, 'PASSED'),
  (47, 'SV010', 'INT1332', 'Lập trình hướng đối tượng', 3, 'HK1 2024-2025', 8.6, 'PASSED'),
  (48, 'SV010', 'INT1319', 'Cơ sở dữ liệu', 3, 'HK2 2024-2025', 8.9, 'PASSED'),
  (49, 'SV010', 'INT1306', 'Cấu trúc dữ liệu và giải thuật', 3, 'HK2 2024-2025', 8.7, 'PASSED'),
  (50, 'SV010', 'RIPT1305', 'Tích hợp hệ thống', 3, 'HK1 2025-2026', NULL, 'IN_PROGRESS');

CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(120) NOT NULL,
  passwordHash VARCHAR(255) NOT NULL,
  fullName VARCHAR(120) NOT NULL,
  role ENUM('STUDENT', 'STAFF') NOT NULL,
  studentId VARCHAR(16) NULL,
  isActive TINYINT(1) NOT NULL DEFAULT 1,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_studentId (studentId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO users (email, passwordHash, fullName, role, studentId, isActive) VALUES
  ('an.n.v.sv001@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Nguyễn Văn An', 'STUDENT', 'SV001', 1),
  ('binh.t.t.sv002@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Trần Thị Bình', 'STUDENT', 'SV002', 1),
  ('cuong.l.h.sv003@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Lê Hoàng Cường', 'STUDENT', 'SV003', 1),
  ('dung.p.m.sv004@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Phạm Minh Dung', 'STUDENT', 'SV004', 1),
  ('huy.h.g.sv005@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Hoàng Gia Huy', 'STUDENT', 'SV005', 1),
  ('lan.v.t.sv006@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Vũ Thị Lan', 'STUDENT', 'SV006', 1),
  ('bao.d.q.sv007@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Đặng Quốc Bảo', 'STUDENT', 'SV007', 1),
  ('mai.b.n.sv008@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Bùi Ngọc Mai', 'STUDENT', 'SV008', 1),
  ('thinh.n.d.sv009@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Ngô Đức Thịnh', 'STUDENT', 'SV009', 1),
  ('vy.d.t.sv010@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Đinh Thảo Vy', 'STUDENT', 'SV010', 1),
  ('daotao1@ptit.stu.edu.vn', 'scrypt$ptit_btl_seed_salt_2026$e5a1f499e1604f4cd9aa73f1bbd47824952adc7451635186744110e9a8cf07f3d7eae4fb867e025e41b25b7e7e966efe101ac1ceb6448afa40a24c8df1ddb1a7', 'Cán bộ Phòng Đào tạo', 'STAFF', NULL, 1);


-- ---------------------------------------------------------
-- 2. FINANCE DATABASE (finance-api :3002)
-- ---------------------------------------------------------
CREATE DATABASE IF NOT EXISTS finance_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE finance_db;

CREATE TABLE IF NOT EXISTS semesters (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  academicYear VARCHAR(20) NOT NULL,
  isActive TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_semesters_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO semesters (name, academicYear, isActive) VALUES
  ('HK1 2024-2025', '2024-2025', 1),
  ('HK2 2024-2025', '2024-2025', 1),
  ('HK1 2025-2026', '2025-2026', 1),
  ('HK2 2025-2026', '2025-2026', 1);

CREATE TABLE IF NOT EXISTS tuition_items (
  feeId VARCHAR(32) NOT NULL,
  studentId VARCHAR(16) NOT NULL,
  semester VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  amount INT NOT NULL,
  paidAmount INT NOT NULL DEFAULT 0,
  dueDate VARCHAR(20) NOT NULL,
  status VARCHAR(16) NOT NULL,
  PRIMARY KEY (feeId),
  KEY idx_tuitions_studentId (studentId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_transactions (
  transactionId VARCHAR(64) NOT NULL,
  studentId VARCHAR(16) NOT NULL,
  feeId VARCHAR(32) NOT NULL,
  amount INT NOT NULL,
  method VARCHAR(20) NOT NULL DEFAULT 'VIETQR',
  transferContent VARCHAR(150) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  expiresAt VARCHAR(40) NOT NULL,
  gatewayRef VARCHAR(64) NULL,
  createdAt VARCHAR(40) NOT NULL,
  completedAt VARCHAR(40) NULL,
  PRIMARY KEY (transactionId),
  KEY idx_payments_studentId (studentId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO tuition_items (feeId, studentId, semester, title, amount, paidAmount, dueDate, status) VALUES
  ('FEE-2026-1', 'SV001', 'HK1 2025-2026', 'Học phí chính quy (18 tín chỉ)', 15000000, 10000000, '2026-01-15', 'PARTIAL'),
  ('FEE-2026-2', 'SV001', 'HK1 2025-2026', 'Bảo hiểm y tế & Lệ phí cơ sở vật chất', 1500000, 0, '2026-01-30', 'UNPAID'),
  ('FEE-2026-3', 'SV002', 'HK1 2025-2026', 'Học phí chính quy (16 tín chỉ)', 13500000, 13500000, '2026-01-15', 'PAID'),
  ('FEE-2026-4', 'SV002', 'HK1 2025-2026', 'Bảo hiểm y tế', 850000, 850000, '2026-01-30', 'PAID'),
  ('FEE-2026-5', 'SV003', 'HK1 2025-2026', 'Học phí chính quy (20 tín chỉ)', 16800000, 0, '2026-01-15', 'UNPAID'),
  ('FEE-2026-6', 'SV004', 'HK1 2025-2026', 'Phí bảo lưu kết quả học tập', 1200000, 1200000, '2026-01-10', 'PAID'),
  ('FEE-2026-7', 'SV005', 'HK2 2024-2025', 'Lệ phí xét tốt nghiệp & cấp bằng', 2000000, 2000000, '2025-06-15', 'PAID');

INSERT IGNORE INTO payment_transactions (transactionId, studentId, feeId, amount, method, transferContent, status, expiresAt, gatewayRef, createdAt, completedAt) VALUES
  ('TXN-260110-A001', 'SV001', 'FEE-2026-1', 10000000, 'VIETQR', 'TXN-260110-A001 SV001 FEE-2026-1', 'SUCCESS', '2026-01-10T10:05:00.000Z', 'GW-8A91B2C3', '2026-01-10T10:00:00.000Z', '2026-01-10T10:01:12.000Z'),
  ('TXN-260112-B002', 'SV002', 'FEE-2026-3', 13500000, 'VNPAY', 'TXN-260112-B002 SV002 FEE-2026-3', 'SUCCESS', '2026-01-12T08:05:00.000Z', 'GW-4F77E110', '2026-01-12T08:00:00.000Z', '2026-01-12T08:00:45.000Z');
