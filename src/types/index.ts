export interface Customer {
  id: number;
  customer_code: string | null;
  full_name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  visit_count: number;
  created_at: string;
  updated_at: string;
}

export interface Staff {
  id: number;
  full_name: string;
  phone: string | null;
  role: string;
  commission_rate: number;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface Service {
  id: number;
  name: string;
  description: string | null;
  category: string;
  duration_minutes: number;
  price: number;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface Inventory {
  id: number;
  product_name: string;
  sku: string | null;
  quantity: number;
  unit: string;
  low_stock_threshold: number;
  cost_price: number;
  updated_at: string;
}

export interface Queue {
  id: number;
  token: number;
  customer_id: number;
  service_id: number;
  staff_id: number | null;
  arrival: string;
  status: 'waiting' | 'in_service' | 'completed' | 'cancelled';
  created_at: string;
}

export interface Booking {
  id: number;
  customer_id: number;
  service_id: number;
  staff_id: number | null;
  appointment_at: string;
  status: 'booked' | 'checked_in' | 'cancelled' | 'completed';
  notes: string | null;
  created_at: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  customer_id: number | null;
  staff_id: number | null;
  subtotal: number;
  discount: number;
  total: number;
  paid_amount: number;
  payment_method: 'cash' | 'bkash' | 'nagad' | 'card';
  status: 'paid' | 'partial' | 'due' | 'void';
  created_at: string;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  service_id: number | null;
  item_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Appointment {
  id: number;
  customer_id: number;
  staff_id: number | null;
  appointment_at: string;
  status: 'waiting' | 'in_service' | 'completed' | 'cancelled';
  notes: string | null;
  created_at: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'staff';
  status: 'active' | 'inactive';
  created_at: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}