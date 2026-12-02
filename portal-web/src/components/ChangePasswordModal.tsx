import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { portalApi } from '@/lib/api';
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/lib/schemas';

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({
  open,
  onClose,
}: ChangePasswordModalProps) {
  const { t } = useTranslation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  if (!open) return null;

  const handleClose = () => {
    setServerError(null);
    setSuccessMsg(null);
    reset();
    onClose();
  };

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setServerError(null);
    setSuccessMsg(null);
    try {
      const res = await portalApi.changePassword({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      setSuccessMsg(res.message);
      reset();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Không thể đổi mật khẩu.',
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/45 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              {t('auth.changePassword')}
            </h2>
            <p className="text-xs text-zinc-500">
              {t('auth.changePasswordDesc')}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          {serverError && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}
          {successMsg && (
            <Alert className="rounded-xl border-emerald-200 bg-emerald-50 text-emerald-800">
              <AlertDescription>{successMsg}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="old-password" className="text-xs font-medium">
              {t('auth.oldPassword')}
            </Label>
            <Input
              id="old-password"
              type="password"
              className="rounded-xl"
              {...register('oldPassword')}
            />
            {errors.oldPassword && (
              <p className="text-xs text-red-600">
                {errors.oldPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-password" className="text-xs font-medium">
              {t('auth.newPassword')}
            </Label>
            <Input
              id="new-password"
              type="password"
              className="rounded-xl"
              {...register('newPassword')}
            />
            {errors.newPassword && (
              <p className="text-xs text-red-600">
                {errors.newPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-password" className="text-xs font-medium">
              {t('auth.confirmPassword')}
            </Label>
            <Input
              id="confirm-password"
              type="password"
              className="rounded-xl"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-red-600">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={handleClose}
            >
              {t('common.close')}
            </Button>
            <Button
              type="submit"
              className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
              disabled={isSubmitting}
            >
              {isSubmitting ? t('common.saving') : t('auth.savePassword')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
