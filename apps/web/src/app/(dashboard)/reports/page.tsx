'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export default function ReportsPage() {
  const { data } = useQuery({
    queryKey: ['dashboard-analytics'],
    queryFn: () => api.get('/dashboard/analytics').then((r) => r.data.data ?? r.data),
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Reports & Analytics</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Students by Branch</h2>
          <div className="space-y-3">
            {(data?.studentsByBranch ?? []).map((item: { _id: string; branchName: string; count: number }) => (
              <div key={item._id} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">{item.branchName ?? 'Unknown Branch'}</span>
                <span className="font-semibold text-gray-900">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Unpaid Fees</h2>
          <div className="space-y-3">
            {(data?.unpaidFees ?? []).map((item: { _id: string; count: number; totalAmount: number }) => (
              <div key={item._id} className="flex items-center justify-between">
                <span className={`text-sm capitalize px-2 py-0.5 rounded-full ${item._id === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                  {item._id}
                </span>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">{item.count} students</p>
                  <p className="text-xs text-gray-400">${item.totalAmount?.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
