'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export default function PaymentsPage() {
  const { data: report } = useQuery({
    queryKey: ['fees-report'],
    queryFn: () => api.get('/fees/report').then((r) => r.data.data ?? r.data),
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Payments & Fees</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-3xl font-bold text-green-600 mt-1">
            ${(report?.revenue?.totalRevenue ?? 0).toLocaleString()}
          </p>
          <p className="text-xs text-gray-400 mt-1">{report?.revenue?.count ?? 0} payments</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <p className="text-sm text-gray-500">Unpaid Students</p>
          <p className="text-3xl font-bold text-red-600 mt-1">{report?.unpaidStudents ?? 0}</p>
          <p className="text-xs text-gray-400 mt-1">Pending or overdue</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <p className="text-sm text-gray-500">Payment Status</p>
          <div className="mt-2 space-y-1">
            {(report?.paymentHistory ?? []).map((item: { _id: string; count: number }) => (
              <div key={item._id} className="flex justify-between text-sm">
                <span className="capitalize text-gray-600">{item._id}</span>
                <span className="font-medium">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Fee Structures</h2>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          + Create Fee Structure
        </button>
      </div>
    </div>
  );
}
