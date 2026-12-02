import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, GraduationCap, LogIn, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const sessionNotice = useAuthStore((s) => s.sessionNotice);
  const clearNotice = useAuthStore((s) => s.clearNotice);
  const [loginError, setLoginError] = useState<string | null>(null);

  const isExpired =
    searchParams.get('reason') === 'expired' || Boolean(sessionNotice);
  const redirectPath = searchParams.get('redirect') || '/';

  const {
    register,
    handleSubmit,
    setValue,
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

  const quickLogin = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', '123456', { shouldValidate: true });
    void performLogin({ email, password: '123456' });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 py-8">
      <Card className="w-full max-w-md rounded-2xl border-zinc-200/80 bg-white shadow-sm">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-xs">
            <Sparkles className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-semibold tracking-tight text-zinc-900">
            UniPortal
          </CardTitle>
          <CardDescription className="text-sm text-zinc-500">
            Đăng nhập cổng thông tin Sinh viên &amp; Phòng Đào tạo
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {isExpired && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription>
                {sessionNotice ||
                  'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'}
              </AlertDescription>
            </Alert>
          )}

          {loginError && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription>{loginError}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit(performLogin)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-xs font-medium text-zinc-700">
                Email đăng nhập (@ptit.stu.edu.vn)
              </Label>
              <Input
                id="login-email"
                type="email"
                className="rounded-xl"
                placeholder="VD: sv1@ptit.stu.edu.vn hoặc daotao1@ptit.stu.edu.vn"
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
                Mật khẩu
              </Label>
              <Input
                id="login-password"
                type="password"
                className="rounded-xl"
                placeholder="Nhập mật khẩu..."
                {...register('password')}
              />
              {errors.password && (
                <p className="text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full gap-2 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
              disabled={isSubmitting}
            >
              <LogIn className="h-4 w-4" />
              {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </Button>
          </form>

          <div className="border-t border-zinc-100 pt-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-zinc-500">
              <GraduationCap className="h-3.5 w-3.5 text-indigo-500" />
              Đăng nhập nhanh tài khoản mẫu (mật khẩu: 123456)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => quickLogin('sv1@ptit.stu.edu.vn')}
              >
                SV001
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => quickLogin('sv2@ptit.stu.edu.vn')}
              >
                SV002
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="gap-1 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                onClick={() => quickLogin('daotao1@ptit.stu.edu.vn')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Phòng đào tạo
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
