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
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">Reports</h1>
        <div className="flex flex-wrap gap-2">
          {(['deals', 'leads', 'customers'] as const).map((type) => (
            <button
              key={type}
              onClick={() => handleExport(type)}
              disabled={exporting === type}
              className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 sm:text-sm"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting === type ? 'Exporting...' : `Export ${type}`}
            </button>
          ))}
        </div>
      </div>

      {/* Revenue chart */}
      <div className="rounded-md border border-border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-sm font-semibold text-foreground">Monthly Revenue (Won Deals)</h2>
          <span className="text-lg font-bold text-foreground">${totalRevenue.toLocaleString()}</span>
        </div>
        {revenueLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
        {revenue && revenue.length === 0 && (
          <p className="text-sm text-muted-foreground">No won deals yet in this period.</p>
        )}
        {revenue && revenue.length > 0 && (
          <ResponsiveContainer width="100%" height={220} className="sm:!h-[260px]">
            <BarChart data={revenue} margin={{ left: -20, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                formatter={(value: number) => `$${value.toLocaleString()}`}
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  borderColor: 'hsl(var(--border))',
                  color: 'hsl(var(--foreground))',
                }}
              />
              <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Conversion funnel */}
      <div className="rounded-md border border-border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-sm font-semibold text-foreground">Lead Conversion Funnel</h2>
          {conversion && (
            <span className="text-lg font-bold text-foreground">{conversion.overallConversionRate}% converted</span>
          )}
        </div>
        {conversionLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
        {conversion && (
          <ResponsiveContainer width="100%" height={220} className="sm:!h-[260px]">
            <BarChart data={conversion.funnel} layout="vertical" margin={{ left: -10, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis dataKey="stage" type="category" fontSize={11} width={90} stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  borderColor: 'hsl(var(--border))',
                  color: 'hsl(var(--foreground))',
                }}
              />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
        {conversion && (
          <p className="mt-2 text-xs text-muted-foreground">
            {conversion.totalLeads} total leads · {conversion.lostCount} lost
          </p>
        )}
      </div>

      {/* Team ranking */}
      <div className="rounded-md border border-border bg-card p-4 sm:p-5">
        <h2 className="mb-4 text-sm font-semibold text-foreground">Team Ranking</h2>
        {rankingLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
        {ranking && ranking.length === 0 && (
          <p className="text-sm text-muted-foreground">No performance data yet.</p>
        )}
        {ranking && ranking.length > 0 && (
          <>
            {/* Mobile: stacked cards */}
            <div className="space-y-3 sm:hidden">
              {ranking.map((r) => (
                <div key={r.userId} className="rounded-md border border-border bg-card p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">#{r.rank} {r.name}</span>
                    <span className="text-xs text-muted-foreground">{r.role}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                    <div>
                      <div className="text-muted-foreground">Revenue</div>
                      <div className="font-medium text-foreground">${r.revenueWon.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Deals</div>
                      <div className="font-medium text-foreground">{r.dealsWon}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Tasks</div>
                      <div className="font-medium text-foreground">{r.tasksCompleted}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop: real table */}
            <table className="hidden w-full text-sm sm:table">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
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
                  <tr key={r.userId} className="border-b border-border text-foreground last:border-0">
                    <td className="py-2 pr-4 font-medium">{r.rank}</td>
                    <td className="py-2 pr-4">{r.name}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{r.role}</td>
                    <td className="py-2 pr-4">${r.revenueWon.toLocaleString()}</td>
                    <td className="py-2 pr-4">{r.dealsWon}</td>
                    <td className="py-2">{r.tasksCompleted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}