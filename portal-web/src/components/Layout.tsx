import { Link, Outlet, useLocation } from 'react-router-dom';
import { GraduationCap, Users } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';

export function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
            >
              <GraduationCap className="h-6 w-6 text-blue-600" />
              <span>Student Portal</span>
            </Link>

            <nav className="flex items-center gap-2">
              <Link
                to="/"
                className={buttonVariants({
                  variant: location.pathname === '/' ? 'default' : 'ghost',
                  size: 'sm',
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
                  className: 'gap-1.5',
                })}
              >
                <Users className="h-4 w-4" />
                Danh sách sinh viên
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
