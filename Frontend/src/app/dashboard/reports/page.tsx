'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useOrgStore } from '@/lib/store/org-store';
import { getRevenue, getConversion, getTeamRanking, exportCsv } from '@/lib/api/reports';

export default function ReportsPage() {
  const orgId = useOrgStore((s) => s.currentOrgId);
  const [exporting, setExporting] = useState<string | null>(null);

  const { data: revenue, isLoading: revenueLoading } = useQuery({
    queryKey: ['reports-revenue', orgId],
    queryFn: () => getRevenue(orgId!),
    enabled: !!orgId,
  });

  const { data: conversion, isLoading: conversionLoading } = useQuery({
    queryKey: ['reports-conversion', orgId],
    queryFn: () => getConversion(orgId!),
    enabled: !!orgId,
  });

  const { data: ranking, isLoading: rankingLoading } = useQuery({
    queryKey: ['reports-ranking', orgId],
    queryFn: () => getTeamRanking(orgId!),
    enabled: !!orgId,
  });

  const handleExport = async (type: 'deals' | 'leads' | 'customers') => {
    if (!orgId) return;
    setExporting(type);
    try {
      await exportCsv(orgId, type);
    } catch {
      alert('Export failed. Try again.');
    } finally {
      setExporting(null);
    }
  };

  const totalRevenue = revenue?.reduce((sum, r) => sum + r.revenue, 0) ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Reports</h1>
        <div className="flex gap-2">
          {(['deals', 'leads', 'customers'] as const).map((type) => (
            <button
              key={type}
              onClick={() => handleExport(type)}
              disabled={exporting === type}
              className="flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting === type ? 'Exporting...' : `Export ${type}`}
            </button>
          ))}
        </div>
      </div>

      {/* Revenue chart */}
      <div className="rounded-md border bg-white p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-gray-700">Monthly Revenue (Won Deals)</h2>
          <span className="text-lg font-bold">${totalRevenue.toLocaleString()}</span>
        </div>
        {revenueLoading && <p className="text-sm text-gray-400">Loading...</p>}
        {revenue && revenue.length === 0 && (
          <p className="text-sm text-gray-400">No won deals yet in this period.</p>
        )}
        {revenue && revenue.length > 0 && (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={revenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
              <Bar dataKey="revenue" fill="#000000" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Conversion funnel */}
      <div className="rounded-md border bg-white p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-gray-700">Lead Conversion Funnel</h2>
          {conversion && (
            <span className="text-lg font-bold">{conversion.overallConversionRate}% converted</span>
          )}
        </div>
        {conversionLoading && <p className="text-sm text-gray-400">Loading...</p>}
        {conversion && (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={conversion.funnel} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" fontSize={12} />
              <YAxis dataKey="stage" type="category" fontSize={12} width={100} />
              <Tooltip />
              <Bar dataKey="count" fill="#000000" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
        {conversion && (
          <p className="mt-2 text-xs text-gray-400">
            {conversion.totalLeads} total leads · {conversion.lostCount} lost
          </p>
        )}
      </div>

      {/* Team ranking */}
      <div className="rounded-md border bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-gray-700">Team Ranking</h2>
        {rankingLoading && <p className="text-sm text-gray-400">Loading...</p>}
        {ranking && ranking.length === 0 && (
          <p className="text-sm text-gray-400">No performance data yet.</p>
        )}
        {ranking && ranking.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-gray-500">
                <th className="py-2 pr-4 font-medium">#</th>
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Role</th>
                <th className="py-2 pr-4 font-medium">Revenue Won</th>
                <th className="py-2 pr-4 font-medium">Deals Won</th>
                <th className="py-2 font-medium">Tasks Done</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((r) => (
                <tr key={r.userId} className="border-b last:border-0">
                  <td className="py-2 pr-4 font-medium">{r.rank}</td>
                  <td className="py-2 pr-4">{r.name}</td>
                  <td className="py-2 pr-4 text-gray-500">{r.role}</td>
                  <td className="py-2 pr-4">${r.revenueWon.toLocaleString()}</td>
                  <td className="py-2 pr-4">{r.dealsWon}</td>
                  <td className="py-2">{r.tasksCompleted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}