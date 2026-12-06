import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookMarked,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import {
  NotificationBell,
  useNotificationSocket,
} from '@/components/NotificationBell';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePortalStore } from '@/stores/usePortalStore';
import type { AuthUser } from '@/types/portal';

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return (parts[0] || 'U').slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  tab: string;
}

interface SidebarContentProps {
  navItems: NavItem[];
  isStaff: boolean;
  pathname: string;
  activeStudentTab: string;
  user: AuthUser | null;
  studentAvatarUrl: string | null;
  onCloseMobile: () => void;
  onOpenChangePw: () => void;
  onLogout: () => void;
}

function SidebarContent({
  navItems,
  isStaff,
  pathname,
  activeStudentTab,
  user,
  studentAvatarUrl,
  onCloseMobile,
  onOpenChangePw,
  onLogout,
}: SidebarContentProps) {
  const { t } = useTranslation();
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 px-2 py-1">
          <Link
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-zinc-900">
              UniPortal
            </span>
          </Link>
          <NotificationBell align="left" />
        </div>

        {/* Menu */}
        <div className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            {t('nav.menu')}
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = isStaff
                ? pathname === item.to
                : pathname === '/' && activeStudentTab === item.tab;
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-zinc-100/90 text-zinc-900'
                      : 'text-zinc-500 hover:bg-zinc-100/60 hover:text-zinc-900'
                  }`}
                >
                  {active && (
                    <span className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-zinc-900" />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-zinc-900' : 'text-zinc-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom User Card */}
      {user && (
        <div className="space-y-2 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-3">
          <div className="flex items-center gap-2.5">
            {studentAvatarUrl ? (
              <img
                src={studentAvatarUrl}
                alt={user.fullName}
                className="h-9 w-9 shrink-0 rounded-full border border-zinc-200 object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                {getInitials(user.fullName)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-zinc-900">
                {user.fullName}
              </p>
              <p className="truncate text-xs text-zinc-500">
                {isStaff
                  ? t('nav.staffRole')
                  : `${t('nav.studentRole')} · ${user.studentId}`}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-center gap-1.5 rounded-xl bg-white text-xs text-zinc-600 hover:text-zinc-900"
              onClick={onOpenChangePw}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {t('auth.changePassword')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-center gap-1.5 rounded-xl bg-white text-xs text-zinc-600 hover:text-zinc-900"
              onClick={onLogout}
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('auth.logout')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Layout() {
  useNotificationSocket();
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [changePwOpen, setChangePwOpen] = useState(false);

  const handleLogout = () => {
    logout('manual');
    navigate('/login');
  };

  const isStaff = user?.role === 'STAFF';
  const normalizedStudentId = user?.studentId?.trim().toUpperCase();
  const studentAvatarUrl = usePortalStore((s) =>
    normalizedStudentId
      ? (s.studentCache[normalizedStudentId]?.student?.avatarUrl ?? null)
      : null,
  );
  const activeStudentTab =
    new URLSearchParams(location.search).get('tab') || 'overview';

  const navItems: NavItem[] = isStaff
    ? [
        {
          to: '/',
          label: t('nav.lookupAndTraining'),
          icon: LayoutDashboard,
          tab: 'overview',
        },
        {
          to: '/students',
          label: t('nav.studentsList'),
          icon: Users,
          tab: '',
        },
        {
          to: '/finance-manage',
          label: t('nav.financeAndDebt'),
          icon: CreditCard,
          tab: '',
        },
        {
          to: '/invoices',
          label: t('nav.paymentHistoryAndInvoices'),
          icon: ReceiptText,
          tab: '',
        },
        {
          to: '/analytics',
          label: 'Thống kê & Báo cáo',
          icon: BarChart3,
          tab: '',
        },
      ]
    : [
        {
          to: '/',
          label: t('studentPortal.tabOverview'),
          icon: LayoutDashboard,
          tab: 'overview',
        },
        {
          to: '/?tab=learning',
          label: t('studentPortal.tabLearning'),
          icon: BookMarked,
          tab: 'learning',
        },
        {
          to: '/?tab=finance',
          label: t('studentPortal.tabFinance'),
          icon: CreditCard,
          tab: 'finance',
        },
        {
          to: '/?tab=history',
          label: t('studentPortal.tabHistory'),
          icon: ReceiptText,
          tab: 'history',
        },
      ];

  const closeMobile = () => setMobileMenuOpen(false);
  const openChangePw = () => {
    setMobileMenuOpen(false);
    setChangePwOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-zinc-900">
      <div className="mx-auto flex min-h-screen max-w-[1400px]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-zinc-200/80 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
          <SidebarContent
            navItems={navItems}
            isStaff={isStaff}
            pathname={location.pathname}
            activeStudentTab={activeStudentTab}
            user={user}
            studentAvatarUrl={studentAvatarUrl}
            onCloseMobile={closeMobile}
            onOpenChangePw={openChangePw}
            onLogout={handleLogout}
          />
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-zinc-900/40 backdrop-blur-xs"
              onClick={closeMobile}
            />
            <aside className="relative z-10 h-full w-72 bg-white shadow-xl">
              <button
                type="button"
                onClick={closeMobile}
                className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent
                navItems={navItems}
                isStaff={isStaff}
                pathname={location.pathname}
                activeStudentTab={activeStudentTab}
                user={user}
                studentAvatarUrl={studentAvatarUrl}
                onCloseMobile={closeMobile}
                onOpenChangePw={openChangePw}
                onLogout={handleLogout}
              />
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Header */}
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-zinc-200/80 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <span className="text-base font-bold tracking-tight text-zinc-900">
                UniPortal
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <NotificationBell align="right" />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-xl"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <main className="flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
      <ChangePasswordModal
        open={changePwOpen}
        onClose={() => setChangePwOpen(false)}
      />
    </div>
  );
}
