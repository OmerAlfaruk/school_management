'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

interface SummaryData {
  totalStudents: number;
  totalTeachers: number;
  revenueThisMonth: number;
  attendanceRateToday: number;
}

function StatCard({ title, value, subtitle }: { title: string; value: string | number; subtitle?: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
      {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery<{ data: SummaryData }>({
    queryKey: ['dashboard-summary'],
    queryFn: () => api.get('/dashboard/summary').then((r) => r.data),
  });

  const summary = data?.data;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
            <div className="h-8 bg-gray-200 rounded w-1/3" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Students" value={summary?.totalStudents ?? 0} subtitle="Active enrollments" />
        <StatCard title="Total Teachers" value={summary?.totalTeachers ?? 0} subtitle="Active staff" />
        <StatCard
          title="Revenue This Month"
          value={`$${(summary?.revenueThisMonth ?? 0).toLocaleString()}`}
          subtitle="Collected fees"
        />
        <StatCard
          title="Attendance Today"
          value={`${summary?.attendanceRateToday ?? 0}%`}
          subtitle="Present rate"
        />
      </div>
    </div>
  );
}
