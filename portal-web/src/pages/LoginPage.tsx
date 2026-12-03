import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, LogIn, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { setAppLanguage } from '@/i18n';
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
import { portalApi } from '@/lib/api';
import { loginSchema, type LoginFormValues } from '@/lib/schemas';
import { useAuthStore } from '@/stores/useAuthStore';

export function LoginPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const currentLang = i18n.language === 'en' ? 'en' : 'vi';
  const [searchParams, setSearchParams] = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const sessionNotice = useAuthStore((s) => s.sessionNotice);
  const clearNotice = useAuthStore((s) => s.clearNotice);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const hasExpiredFlag =
    searchParams.get('reason') === 'expired' || Boolean(sessionNotice);
  const [showExpiredNotice, setShowExpiredNotice] = useState(hasExpiredFlag);
  const redirectPath = searchParams.get('redirect') || '/';

  useEffect(() => {
    if (hasExpiredFlag) {
      setShowExpiredNotice(true);
    }
  }, [hasExpiredFlag]);

  useEffect(() => {
    if (!showExpiredNotice) return;
    const timer = window.setTimeout(() => {
      setShowExpiredNotice(false);
      clearNotice();
      if (searchParams.get('reason') === 'expired') {
        const next = new URLSearchParams(searchParams);
        next.delete('reason');
        setSearchParams(next, { replace: true });
      }
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [showExpiredNotice, clearNotice, searchParams, setSearchParams]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const performLogin = async (values: LoginFormValues) => {
    setLoginError(null);
    clearNotice();
    try {
      const res = await portalApi.login(values);
      setSession(res);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Đăng nhập thất bại.',
      );
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 py-8">
      <Card className="relative w-full max-w-md rounded-2xl border-zinc-200/80 bg-white shadow-sm">
        <div className="absolute top-4 right-4 inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-[11px] font-semibold">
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
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-xs">
            <Sparkles className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-semibold tracking-tight text-zinc-900">
            {t('auth.loginTitle')}
          </CardTitle>
          <CardDescription className="text-sm text-zinc-500">
            {t('auth.loginSubtitle')}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {showExpiredNotice && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription>{t('auth.sessionExpired')}</AlertDescription>
            </Alert>
          )}

          {loginError && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription>{loginError}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit(performLogin)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-xs font-medium text-zinc-700">
                {t('auth.emailLabel')}
              </Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                className="h-10 rounded-xl"
                placeholder={t('auth.emailPlaceholder')}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password" className="text-xs font-medium text-zinc-700">
                {t('auth.passwordLabel')}
              </Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="h-10 rounded-xl pr-10"
                  placeholder={t('auth.passwordPlaceholder')}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? t('auth.hidePassword') : t('auth.showPassword')
                  }
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 transition-colors hover:text-zinc-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="h-10 w-full gap-2 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
              disabled={isSubmitting}
            >
              <LogIn className="h-4 w-4" />
              {isSubmitting ? t('auth.loggingIn') : t('auth.loginBtn')}
            </Button>
          </form>

          <p className="border-t border-zinc-100 pt-4 text-center text-xs text-zinc-500">
            {t('auth.supportNote')}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
