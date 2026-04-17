'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { UserRole } from '@sms/shared';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', roles: Object.values(UserRole) },
  { href: '/dashboard/students', label: 'Students', roles: [UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER] },
  { href: '/dashboard/attendance', label: 'Attendance', roles: [UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER] },
  { href: '/dashboard/payments', label: 'Payments', roles: [UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.ACCOUNTANT] },
  { href: '/dashboard/reports', label: 'Reports', roles: [UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.ACCOUNTANT] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isAuthenticated, clearAuth } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated()) router.push('/login');
  }, [isAuthenticated, router]);

  const visibleNav = navItems.filter((item) =>
    user ? item.roles.includes(user.role as UserRole) : false,
  );

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-sm flex flex-col">
        <div className="p-6 border-b">
          <h1 className="text-lg font-bold text-gray-900">SMS</h1>
          <p className="text-xs text-gray-500 mt-1">{user?.profile?.firstName} {user?.profile?.lastName}</p>
          <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full capitalize">
            {user?.role?.replace('_', ' ')}
          </span>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {visibleNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center px-3 py-2 text-sm text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t">
          <button
            onClick={() => { clearAuth(); router.push('/login'); }}
            className="w-full text-sm text-gray-500 hover:text-red-600 transition-colors text-left px-3 py-2"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto p-8">{children}</main>
    </div>
  );
}
