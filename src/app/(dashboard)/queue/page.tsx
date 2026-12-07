'use client';

import { useState, useEffect, useMemo } from 'react';
import { formatNumber, formatTime, formatCurrency, cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Table, Badge } from '@/components/ui/Table';
import { useApi, useMutation } from '@/hooks/useApi';
import { useToast } from '@/components/ui/Toast';
import { t } from '@/i18n';
import {
  Plus,
  Search,
  Filter,
  Play,
  Check,
  X,
  Clock,
  UserPlus,
  Calendar,
  ChevronDown,
} from 'lucide-react';
import { Column } from '@/components/ui/Table';

interface Customer {
  id: number;
  name: string;
  phone: string;
  visits: number;
  spend: number;
  lastTs: string | null;
}

interface Service {
  id: number;
  name: string;
  category: string;
  duration: number;
  price: number;
  status: string;
}

interface Staff {
  id: number;
  name: string;
  role: string;
  commission: number;
  status: string;
}

interface QueueItem {
  id: number;
  token: number;
  customerId: number;
  serviceId: number;
  staffId: number | null;
  arrival: string;
  status: string;
}

interface Booking {
  id: number;
  customerId: number;
  serviceId: number;
  staffId: number | null;
  appointmentAt: string;
  status: string;
}

export default function QueuePage() {
  const { toasts, addToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [walkinOpen, setWalkinOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [walkinForm, setWalkinForm] = useState({ name: '', phone: '', serviceId: '', staffId: '' });
  const [bookingForm, setBookingForm] = useState({ customerId: '', serviceId: '', staffId: '', time: '20:30' });

  const { data: customersData, refetch: refetchCustomers } = useApi<Customer[]>('/api/customers');
  const { data: servicesData } = useApi<Service[]>('/api/services');
  const { data: staffData } = useApi<Staff[]>('/api/staff');
  const { data: queueData, refetch: refetchQueue } = useApi<QueueItem[]>('/api/queue');
  const { data: bookingsData, refetch: refetchBookings } = useApi<Booking[]>('/api/bookings');

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => { if (queueData) setQueue(queueData); }, [queueData]);
  useEffect(() => { if (bookingsData) setBookings(bookingsData); }, [bookingsData]);

  const addWalkinMutation = useMutation<QueueItem, { name: string; phone: string; serviceId: number; staffId: number | null }>('/api/queue', 'POST');
  const addBookingMutation = useMutation<Booking, { customerId: number; serviceId: number; staffId: number | null; time: string }>('/api/bookings', 'POST');

  const waitingCount = queue.filter(q => q.status === 'waiting').length;
  const servingCount = queue.filter(q => q.status === 'in_service').length;
  const completedCount = queue.filter(q => q.status === 'completed').length;

  const filteredQueue = useMemo(() => queue.filter(q => {
    const customer = customersData?.find(c => c.id === q.customerId);
    const service = servicesData?.find(s => s.id === q.serviceId);
    const staff = staffData?.find(s => s.id === q.staffId);
    const hay = `${customer?.name || ''} ${customer?.phone || ''} ${service?.name || ''} ${staff?.name || ''}`.toLowerCase();
    return hay.includes(search.toLowerCase()) && (statusFilter === 'all' || q.status === statusFilter);
  }), [queue, search, statusFilter, customersData, servicesData, staffData]);

  const filteredBookings = useMemo(() => bookings.filter(b => {
    const customer = customersData?.find(c => c.id === b.customerId);
    const service = servicesData?.find(s => s.id === b.serviceId);
    const staff = staffData?.find(s => s.id === b.staffId);
    const hay = `${customer?.name || ''} ${customer?.phone || ''} ${service?.name || ''} ${staff?.name || ''}`.toLowerCase();
    return hay.includes(search.toLowerCase());
  }), [bookings, search, customersData, servicesData, staffData]);

  const onDutyStaff = staffData?.filter(s => s.status === 'active') || [];

  const queueColumns = useMemo<Column<QueueItem>[]>(() => [
    { key: 'token', header: t('queue.token'), render: (row: QueueItem) => `#${formatNumber(row.token)}` },
    { key: 'client', header: t('queue.client'), render: (row: QueueItem) => {
      const customer = customersData?.find(c => c.id === row.customerId);
      return (
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-medium text-sm">
            {customer?.name?.charAt(0) || '?'}
          </div>
          <div>
            <p className="font-medium">{customer?.name || `Client ${row.customerId}`}</p>
            <p className="text-sm text-gray-500">{customer?.phone || t('queue.noPhone')}</p>
          </div>
        </div>
      );
    } },
    { key: 'service', header: t('queue.service'), render: (row: QueueItem) => {
      const service = servicesData?.find(s => s.id === row.serviceId);
      return service?.name || `Service ${row.serviceId}`;
    } },
    { key: 'stylist', header: t('queue.stylist'), render: (row: QueueItem) => {
      const staff = staffData?.find(s => s.id === row.staffId);
      return staff?.name || t('common.anyBarber');
    } },
    { key: 'arrival', header: t('queue.arrival'), render: (row: QueueItem) => formatTime(row.arrival) },
    { key: 'status', header: t('queue.status'), render: (row: QueueItem) => (
      <Badge variant={
        row.status === 'waiting' ? 'warning' :
        row.status === 'in_service' ? 'success' :
        row.status === 'completed' ? 'success' : 'gray'
      }>
        {t('status.' + row.status)}
      </Badge>
    ) },
    { key: 'actions', header: t('common.actions'), render: (row: QueueItem) => (
      <div className="flex items-center gap-1">
        {row.status === 'waiting' && (
          <>
            <button onClick={() => handleStatusChange(row.id, 'in_service')} className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 transition-colors" title={t('queue.start')}>
              <Play className="h-4 w-4" />
            </button>
            <button onClick={() => handleStatusChange(row.id, 'cancelled')} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors" title={t('common.cancel')}>
              <X className="h-4 w-4" />
            </button>
          </>
        )}
        {row.status === 'in_service' && (
          <button onClick={() => handleStatusChange(row.id, 'completed')} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors" title={t('queue.complete')}>
            <Check className="h-4 w-4" />
          </button>
        )}
      </div>
    ) },
  ], [t, customersData, servicesData, staffData]);

  const bookingColumns = useMemo<Column<Booking>[]>(() => [
    { key: 'time', header: t('queue.time'), render: (row: Booking) => formatTime(row.appointmentAt) },
    { key: 'client', header: t('queue.client'), render: (row: Booking) => {
      const customer = customersData?.find(c => c.id === row.customerId);
      return (
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-medium text-sm">
            {customer?.name?.charAt(0) || '?'}
          </div>
          <div>
            <p className="font-medium">{customer?.name || `Client ${row.customerId}`}</p>
          </div>
        </div>
      );
    } },
    { key: 'service', header: t('queue.service'), render: (row: Booking) => {
      const service = servicesData?.find(s => s.id === row.serviceId);
      return service?.name || `Service ${row.serviceId}`;
    } },
    { key: 'stylist', header: t('queue.stylist'), render: (row: Booking) => {
      const staff = staffData?.find(s => s.id === row.staffId);
      return staff?.name || t('common.anyBarber');
    } },
    { key: 'status', header: t('queue.status'), render: row => (
      <Badge variant={
        row.status === 'booked' ? 'info' :
        row.status === 'checked_in' ? 'success' :
        row.status === 'cancelled' ? 'gray' : 'gray'
      }>
        {t('status.' + row.status)}
      </Badge>
    ) },
    { key: 'actions', header: t('common.actions'), render: row => (
      <div className="flex items-center gap-1">
        {row.status === 'booked' && (
          <>
            <button onClick={() => handleCheckIn(row.id)} className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors" title={t('queue.checkIn')}>
              <Check className="h-4 w-4" />
            </button>
            <button onClick={() => handleCancelBooking(row.id)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors" title={t('common.cancel')}>
              <X className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    ) },
  ], [t, customersData, servicesData, staffData]);

  const handleWalkinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addWalkinMutation.mutate({
        name: walkinForm.name,
        phone: walkinForm.phone,
        serviceId: parseInt(walkinForm.serviceId),
        staffId: walkinForm.staffId ? parseInt(walkinForm.staffId) : null,
      });
      addToast(t('queue.toastAdded', { name: walkinForm.name }));
      setWalkinOpen(false);
      setWalkinForm({ name: '', phone: '', serviceId: '', staffId: '' });
      refetchQueue();
      refetchCustomers();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addBookingMutation.mutate({
        customerId: parseInt(bookingForm.customerId),
        serviceId: parseInt(bookingForm.serviceId),
        staffId: bookingForm.staffId ? parseInt(bookingForm.staffId) : null,
        time: bookingForm.time,
      });
      addToast(t('queue.toastBooked'));
      setBookingOpen(false);
      setBookingForm({ customerId: '', serviceId: '', staffId: '', time: '20:30' });
      refetchBookings();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      const res = await fetch(`/api/queue/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      addToast(t('queue.toastStatus', { status: t('status.' + status) }));
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleCheckIn = async (id: number) => {
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'checked_in' }),
      });
      if (!res.ok) throw new Error('Failed to check in');
      addToast(t('queue.toastCheckedIn'));
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleCancelBooking = async (id: number) => {
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      if (!res.ok) throw new Error('Failed to cancel booking');
      addToast(t('common.cancel'));
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('queue.eyebrow')}</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('nav.queue')}</h1>
          <p className="text-gray-500 mt-1">{t('queue.subheading')}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => setBookingOpen(true)}>
            <Calendar className="h-4 w-4 mr-2" />
            {t('queue.newBooking')}
          </Button>
          <Button onClick={() => setWalkinOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t('queue.addWalkin')}
            <kbd className="ml-2 px-1.5 py-0.5 bg-gray-100 rounded text-xs">F1</kbd>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('queue.waitingNow')}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{waitingCount}</p>
          <p className="text-sm text-gray-500">{t('queue.clientsInQueue')}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('queue.serving')}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{servingCount}</p>
          <p className="text-sm text-gray-500">{t('queue.inProgress')}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('queue.completedToday')}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{completedCount}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{t('queue.todayQueue')}</h2>
            <p className="text-sm text-gray-500">{t('queue.todayQueueSub')}</p>
          </div>
          <div className="flex items-center gap-2">
            <Input
              placeholder={t('queue.searchPh')}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-64"
            />
            <Select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: t('queue.allStatuses') },
                { value: 'waiting', label: t('status.waiting') },
                { value: 'in_service', label: t('status.in_service') },
                { value: 'completed', label: t('status.completed') },
                { value: 'cancelled', label: t('status.cancelled') },
              ]}
              className="w-40"
            />
          </div>
        </div>

        <Table
          columns={queueColumns}
          data={filteredQueue}
          keyExtractor={row => row.id.toString()}
          emptyMessage={t('queue.empty')}
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mt-6">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">{t('queue.appointments')}</h2>
          <p className="text-sm text-gray-500">{t('queue.appointmentsSub')}</p>
        </div>
        <Table
          columns={bookingColumns}
          data={filteredBookings}
          keyExtractor={row => row.id.toString()}
          emptyMessage={t('queue.noBookings')}
        />
      </div>

      <Modal isOpen={walkinOpen} onClose={() => setWalkinOpen(false)} title={t('queue.addWalkin')} size="md">
        <form onSubmit={handleWalkinSubmit} className="space-y-4">
          <Input label={t('queue.clientName')} placeholder={t('queue.clientNamePh')} value={walkinForm.name} onChange={e => setWalkinForm({...walkinForm, name: e.target.value})} required />
          <Input label={t('common.phone')} type="tel" placeholder={t('common.phonePh')} value={walkinForm.phone} onChange={e => setWalkinForm({...walkinForm, phone: e.target.value})} />
          <Select label={t('queue.service')} options={servicesData?.map(s => ({ value: s.id.toString(), label: `${s.name} — ${formatCurrency(s.price)}` })) || []} value={walkinForm.serviceId} onChange={e => setWalkinForm({...walkinForm, serviceId: e.target.value})} required />
          <Select label={t('queue.preferredBarber')} options={[{ value: '', label: t('common.anyBarber') }, ...onDutyStaff.map(s => ({ value: s.id.toString(), label: s.name }))]} value={walkinForm.staffId} onChange={e => setWalkinForm({...walkinForm, staffId: e.target.value})} />
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={() => setWalkinOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit">{t('queue.addToQueue')}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={bookingOpen} onClose={() => setBookingOpen(false)} title={t('queue.newBooking')} size="md">
        <form onSubmit={handleBookingSubmit} className="space-y-4">
          <Select label={t('queue.clientName')} options={customersData?.map(c => ({ value: c.id.toString(), label: `${c.name} · ${c.phone}` })) || []} value={bookingForm.customerId} onChange={e => setBookingForm({...bookingForm, customerId: e.target.value})} required />
          <Select label={t('queue.service')} options={servicesData?.map(s => ({ value: s.id.toString(), label: `${s.name} — ${formatCurrency(s.price)}` })) || []} value={bookingForm.serviceId} onChange={e => setBookingForm({...bookingForm, serviceId: e.target.value})} required />
          <Select label={t('queue.preferredBarber')} options={[{ value: '', label: t('common.anyBarber') }, ...onDutyStaff.map(s => ({ value: s.id.toString(), label: s.name }))]} value={bookingForm.staffId} onChange={e => setBookingForm({...bookingForm, staffId: e.target.value})} />
          <Input label={t('queue.time')} type="time" value={bookingForm.time} onChange={e => setBookingForm({...bookingForm, time: e.target.value})} required />
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={() => setBookingOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit">{t('queue.saveBooking')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}