'use client';

import { useState, useEffect, useMemo } from 'react';
import { formatCurrency, formatNumber, cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table, Badge } from '@/components/ui/Table';
import { useApi, useMutation } from '@/hooks/useApi';
import { useToast } from '@/components/ui/Toast';
import { t, formatDate } from '@/i18n';
import { Plus, Search, UserPlus, RotateCcw, User } from 'lucide-react';
import { Column } from '@/components/ui/Table';

interface StaffMember {
  id: number;
  name: string;
  phone: string | null;
  role: string;
  commission: number;
  status: 'active' | 'inactive';
  created_at: string;
}

export default function StaffPage() {
  const { toasts, addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', role: '', commission: 12, phone: '' });

  const { data: staffData, refetch: refetchStaff } = useApi<StaffMember[]>('/api/staff');
  const [staff, setStaff] = useState<StaffMember[]>([]);

  useEffect(() => { if (staffData) setStaff(staffData); }, [staffData]);

  const addStaffMutation = useMutation<StaffMember, { name: string; role: string; commission: number; phone: string }>('/api/staff', 'POST');

  const onDutyCount = staff.filter(s => s.status === 'active').length;

  const staffColumns = useMemo<Column<StaffMember>[]>(() => [
    { key: 'member', header: t('staff.colMember'), render: (row: StaffMember) => (
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-medium">
          <User className="h-6 w-6" />
        </div>
        <div>
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="text-sm text-gray-500">{row.role}</p>
        </div>
      </div>
    ) },
    { key: 'role', header: t('staff.colRole'), render: (row: StaffMember) => row.role },
    { key: 'status', header: t('staff.colStatus'), render: (row: StaffMember) => (
      <Badge variant={row.status === 'active' ? 'success' : 'gray'}>
        {t('status.' + row.status)}
      </Badge>
    ) },
    { key: 'rate', header: t('staff.colRate'), render: (row: StaffMember) => `${row.commission}%` },
    { key: 'earnings', header: t('staff.colEarnings'), render: (row: StaffMember) => (
      <strong>৳0</strong>
    ) },
    { key: 'actions', header: t('common.actions'), render: (row: StaffMember) => (
      <button
        onClick={() => handleToggleDuty(row.id, row.status)}
        className={cn(
          'p-1.5 rounded-lg transition-colors',
          row.status === 'active'
            ? 'text-amber-600 hover:bg-amber-50'
            : 'text-green-600 hover:bg-green-50'
        )}
        title={t(row.status === 'active' ? 'staff.markOff' : 'staff.markOn')}
      >
        <RotateCcw className="h-4 w-4" />
      </button>
    ) },
  ], [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addStaffMutation.mutate(formData);
      addToast(t('common.added'));
      setModalOpen(false);
      setFormData({ name: '', role: '', commission: 12, phone: '' });
      refetchStaff();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleToggleDuty = async (id: number, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
      const res = await fetch(`/api/staff/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      addToast(t(`staff.mark${newStatus === 'active' ? 'On' : 'Off'}`));
      refetchStaff();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('staff.eyebrow')}</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('nav.staff')}</h1>
          <p className="text-gray-500 mt-1">{t('staff.subheading')}</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          {t('staff.add')}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('staff.members')}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{staff.length}</p>
          <p className="text-sm text-gray-500">{t('staff.registered')}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('staff.onDuty')}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{onDutyCount}</p>
          <p className="text-sm text-gray-500">{t('staff.attendance')}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('staff.commissionEst')}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">৳0</p>
          <p className="text-sm text-gray-500">{t('staff.illustrative')}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{t('staff.directory')}</h2>
            <p className="text-sm text-gray-500">{t('staff.directorySub')}</p>
          </div>
        </div>

        <Table
          columns={staffColumns}
          data={staff}
          keyExtractor={row => row.id.toString()}
          emptyMessage={'No staff members'}
        />
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={t('staff.add')} size="md">
        <form onSubmit={e => { e.preventDefault(); }} className="space-y-4">
          <Input label={t('common.name')} placeholder={t('staff.namePh')} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
          <Input label={t('staff.colRole')} placeholder={t('staff.rolePh')} value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} required />
          <Input label={t('staff.fRate')} type="number" min="0" max="100" value={formData.commission} onChange={e => setFormData({...formData, commission: parseFloat(e.target.value) || 12})} required />
          <Input label={t('common.phone')} type="tel" placeholder={t('common.phonePh')} value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit" onClick={() => { /* submit logic */ setModalOpen(false); }}>{t('common.save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}