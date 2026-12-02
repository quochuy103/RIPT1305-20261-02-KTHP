import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { PaymentQrModal } from '@/components/PaymentQrModal';
import { StudentAcademicCard } from '@/components/StudentAcademicCard';
import { StudentFinanceCard } from '@/components/StudentFinanceCard';
import { StudentLearningCard } from '@/components/StudentLearningCard';
import { Button } from '@/components/ui/button';
import { useStudentPortal } from '@/hooks/useStudentPortal';
import { portalApi } from '@/lib/api';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PaymentInitResponse } from '@/types/portal';

type StudentTab = 'overview' | 'learning' | 'finance';

export function StudentPortalPage() {
  const user = useAuthStore((s) => s.user);
  const studentId = user?.studentId || 'SV001';
  const { academic, learning, finance, isRefreshing, refresh } =
    useStudentPortal(studentId);
  const [qrSession, setQrSession] = useState<PaymentInitResponse | null>(null);
  const [activeTab, setActiveTab] = useState<StudentTab>('overview');

  const handleStartPayment = async (feeId: string) => {
    const session = await portalApi.initOneTimePayment(
      studentId,
      feeId,
      'VIETQR',
    );
    setQrSession(session);
  };

  const tabs: Array<{ id: StudentTab; label: string }> = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'learning', label: 'Thông tin học tập' },
    { id: 'finance', label: 'Học phí cần đóng' },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting & Pill Tabs (UniConnect style) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              Xin chào, {user?.fullName}!
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Theo dõi hồ sơ cá nhân, tiến độ học tập và thanh toán học phí
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          className="w-full gap-1.5 rounded-xl bg-white sm:w-auto"
          onClick={() => void refresh()}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          Làm mới dữ liệu
        </Button>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <StudentAcademicCard state={academic} />
            <StudentFinanceCard
              state={finance}
              allowPayment
              onStartPayment={handleStartPayment}
            />
          </div>
          <StudentLearningCard state={learning} />
        </div>
      )}

      {activeTab === 'learning' && <StudentLearningCard state={learning} />}

      {activeTab === 'finance' && (
        <StudentFinanceCard
          state={finance}
          allowPayment
          onStartPayment={handleStartPayment}
        />
      )}

      <PaymentQrModal
        session={qrSession}
        onClose={() => setQrSession(null)}
        onPaymentSucceeded={() => {
          void refresh();
        }}
      />
    </div>
  );
}
