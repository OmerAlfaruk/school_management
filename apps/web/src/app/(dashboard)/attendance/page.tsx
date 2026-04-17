'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export default function AttendancePage() {
  const today = new Date().toISOString().split('T')[0];
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);

  const { data, refetch } = useQuery({
    queryKey: ['attendance-report', fromDate, toDate],
    queryFn: () =>
      api.get(`/attendance/report?fromDate=${fromDate}&toDate=${toDate}`).then((r) => r.data.data ?? r.data),
    enabled: false,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Attendance</h1>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Attendance Report</h2>
        <div className="flex gap-4 items-end">
          <div>
            <label className="block text-sm text-gray-600 mb-1">From</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">To</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm" />
          </div>
          <button onClick={() => refetch()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
            Generate Report
          </button>
        </div>
      </div>

      {data && data.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Entity</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Total Days</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Present</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((row: { _id: string; total: number; presentCount: number; attendancePercentage: number }) => (
                <tr key={row._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-mono text-gray-600">{row._id}</td>
                  <td className="px-6 py-4 text-sm">{row.total}</td>
                  <td className="px-6 py-4 text-sm">{row.presentCount}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: `${row.attendancePercentage}%` }} />
                      </div>
                      <span className="text-sm font-medium">{Math.round(row.attendancePercentage)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
