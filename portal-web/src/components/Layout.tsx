import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookMarked,
  CreditCard,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import { Button } from '@/components/ui/button';
import { setAppLanguage } from '@/i18n';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePortalStore } from '@/stores/usePortalStore';

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return (parts[0] || 'U').slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Layout() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [changePwOpen, setChangePwOpen] = useState(false);

  const currentLang = i18n.language === 'en' ? 'en' : 'vi';

  const handleLogout = () => {
    logout('manual');
    navigate('/login');
  };

  const isStaff = user?.role === 'STAFF';
  const studentAvatarUrl = usePortalStore((s) =>
    user?.studentId
      ? (s.studentCache[user.studentId]?.student?.avatarUrl ?? null)
      : null,
  );
  const activeStudentTab =
    new URLSearchParams(location.search).get('tab') || 'overview';

  const navItems = isStaff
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

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 px-2 py-1"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-zinc-900">
            UniPortal
          </span>
        </Link>

        {/* Menu */}
        <div className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            {t('nav.menu')}
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = isStaff
                ? location.pathname === item.to
                : location.pathname === '/' && activeStudentTab === item.tab;
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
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
          <div className="flex items-center justify-between gap-2 border-b border-zinc-200/70 pb-2">
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
              <Globe className="h-3.5 w-3.5 text-zinc-400" />
              {currentLang === 'vi' ? 'Tiếng Việt' : 'English'}
            </span>
            <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setAppLanguage('vi')}
                className={`rounded-md px-2 py-0.5 transition-colors ${
                  currentLang === 'vi'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setAppLanguage('en')}
                className={`rounded-md px-2 py-0.5 transition-colors ${
                  currentLang === 'en'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                EN
              </button>
            </div>
          </div>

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
              onClick={() => {
                setMobileMenuOpen(false);
                setChangePwOpen(true);
              }}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {t('auth.changePassword')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-center gap-1.5 rounded-xl bg-white text-xs text-zinc-600 hover:text-zinc-900"
              onClick={handleLogout}
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('auth.logout')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-zinc-900">
      <div className="mx-auto flex min-h-screen max-w-[1400px]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-zinc-200/80 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
          <SidebarContent />
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-zinc-900/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 h-full w-72 bg-white shadow-xl">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent />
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
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-xl"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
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
