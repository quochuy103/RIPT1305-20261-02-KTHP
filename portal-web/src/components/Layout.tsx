import { Link, Outlet, useLocation } from 'react-router-dom';
import { GraduationCap, Users } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';

export function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
          >
            <GraduationCap className="h-6 w-6 shrink-0 text-blue-600" />
            <span>Student Portal</span>
          </Link>

          <nav className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Link
              to="/"
              className={buttonVariants({
                variant: location.pathname === '/' ? 'default' : 'ghost',
                size: 'sm',
                className: 'w-full justify-center sm:w-auto',
              })}
            >
              Tra cứu tổng hợp
            </Link>
            <Link
              to="/students"
              className={buttonVariants({
                variant:
                  location.pathname === '/students' ? 'default' : 'ghost',
                size: 'sm',
                className: 'w-full justify-center gap-1.5 sm:w-auto',
              })}
            >
              <Users className="h-4 w-4 shrink-0" />
              <span>Danh sách SV</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-6">
        <Outlet />
      </main>
    </div>
  );
}
