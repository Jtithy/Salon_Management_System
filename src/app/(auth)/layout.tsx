import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In - GD-03 Salon Management',
  description: 'Sign in to your salon management suite',
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      {children}
    </div>
  );
}