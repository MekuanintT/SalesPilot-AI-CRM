'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Users, Kanban, DollarSign, CheckSquare, Calendar, TrendingUp,
  ArrowUpRight, Clock, Sparkles,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { useOrgStore } from '@/lib/store/org-store';
import { StatCard } from '@/components/dashboard/stat-card';
import { GlobalSearch } from '@/components/global-search';
import { listCustomers } from '@/lib/api/customers';
import { listDeals } from '@/lib/api/deals';
import { listTasks } from '@/lib/api/tasks';
import { listMeetings } from '@/lib/api/meetings';
import { getRevenue, getConversion, getTeamRanking } from '@/lib/api/reports';

const STAGE_COLORS = ['#000000', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#10b981'];

export default function DashboardHomePage() {
  const orgId = useOrgStore((s) => s.currentOrgId);

  const { data: customers } = useQuery({
    queryKey: ['customers', orgId, undefined],
    queryFn: () => listCustomers(orgId!),
    enabled: !!orgId,
  });

  const { data: deals } = useQuery({
    queryKey: ['deals-list', orgId],
    queryFn: () => listDeals(orgId!),
    enabled: !!orgId,
  });

  const { data: tasks } = useQuery({
    queryKey: ['tasks', orgId],
    queryFn: () => listTasks(orgId!),
    enabled: !!orgId,
  });

  const { data: meetings } = useQuery({
    queryKey: ['meetings', orgId],
    queryFn: () => listMeetings(orgId!),
    enabled: !!orgId,
  });

  const { data: revenue } = useQuery({
    queryKey: ['reports-revenue', orgId],
    queryFn: () => getRevenue(orgId!, 6),
    enabled: !!orgId,
  });

  const { data: conversion } = useQuery({
    queryKey: ['reports-conversion', orgId],
    queryFn: () => getConversion(orgId!),
    enabled: !!orgId,
  });

  const { data: ranking } = useQuery({
    queryKey: ['reports-ranking', orgId],
    queryFn: () => getTeamRanking(orgId!),
    enabled: !!orgId,
  });

  // ---- Derived stats ----
  const openDeals = deals?.filter((d) => d.status === 'OPEN') ?? [];
  const openPipelineValue = openDeals.reduce((sum, d) => sum + Number(d.value), 0);
  const totalWonRevenue = revenue?.reduce((sum, r) => sum + r.revenue, 0) ?? 0;

  const now = new Date();
  const sevenDaysOut = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const tasksDueSoon = (tasks ?? [])
    .filter((t) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate) <= sevenDaysOut)
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, 5);

  const upcomingMeetings = (meetings ?? [])
    .filter((m) => new Date(m.startTime) >= now)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 5);

  const dealsByStatus = [
    { name: 'Open', value: openDeals.length },
    { name: 'Won', value: deals?.filter((d) => d.status === 'WON').length ?? 0 },
    { name: 'Lost', value: deals?.filter((d) => d.status === 'LOST').length ?? 0 },
  ].filter((d) => d.value > 0);

  const topPerformer = ranking?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Here&apos;s what&apos;s happening across your pipeline.</p>
        </div>
        <div className="w-full sm:w-auto sm:min-w-[280px]">
          <GlobalSearch />
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Customers"
          value={(customers?.length ?? 0).toString()}
          icon={Users}
          accent="blue"
        />
        <StatCard
          label="Open Deals"
          value={openDeals.length.toString()}
          trend={`$${openPipelineValue.toLocaleString()} in pipeline`}
          icon={Kanban}
          accent="purple"
        />
        <StatCard
          label="Revenue (6mo)"
          value={`$${totalWonRevenue.toLocaleString()}`}
          icon={DollarSign}
          accent="green"
        />
        <StatCard
          label="Tasks Due (7 days)"
          value={tasksDueSoon.length.toString()}
          icon={CheckSquare}
          accent="orange"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Revenue Trend</h2>
            <Link href="/dashboard/reports" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
              Full report <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          {revenue && revenue.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(value: number) => `$${value.toLocaleString()}`}
                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6 }}
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-16 text-center text-sm text-muted-foreground">No revenue data yet.</p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-foreground">Deals by Status</h2>
          {dealsByStatus.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={dealsByStatus} dataKey="value" nameKey="name" innerRadius={40} outerRadius={65} paddingAngle={2}>
                    {dealsByStatus.map((_, i) => (
                      <Cell key={i} fill={STAGE_COLORS[i % STAGE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 space-y-1">
                {dealsByStatus.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STAGE_COLORS[i % STAGE_COLORS.length] }} />
                      {d.name}
                    </span>
                    <span className="font-medium text-foreground">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="py-16 text-center text-sm text-muted-foreground">No deals yet.</p>
          )}
        </div>
      </div>

      {/* Lists row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Tasks due soon */}
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Tasks Due Soon</h2>
            <Link href="/dashboard/tasks" className="text-xs text-muted-foreground hover:text-foreground">View all</Link>
          </div>
          {tasksDueSoon.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing due this week.</p>
          ) : (
            <div className="space-y-3">
              {tasksDueSoon.map((t) => (
                <div key={t.id} className="flex items-start gap-2">
                  <CheckSquare className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-foreground">{t.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Due {new Date(t.dueDate!).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming meetings */}
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Upcoming Meetings</h2>
            <Link href="/dashboard/meetings" className="text-xs text-muted-foreground hover:text-foreground">View all</Link>
          </div>
          {upcomingMeetings.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No meetings scheduled.</p>
          ) : (
            <div className="space-y-3">
              {upcomingMeetings.map((m) => (
                <div key={m.id} className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-foreground">{m.title}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(m.startTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      {' · '}
                      {new Date(m.startTime).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick actions + top performer */}
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Sparkles className="h-4 w-4" />
              AI Tools
            </h2>
            <p className="mb-3 text-xs text-muted-foreground">Generate an email, proposal, or get sales advice in seconds.</p>
            <Link
              href="/dashboard/ai"
              className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Open AI Tools
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {topPerformer && (
            <div className="rounded-lg border border-border bg-card p-5">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                <TrendingUp className="h-4 w-4" />
                Top Performer
              </h2>
              <p className="text-sm font-medium text-foreground">{topPerformer.name}</p>
              <p className="text-xs text-muted-foreground">
                ${topPerformer.revenueWon.toLocaleString()} won · {topPerformer.dealsWon} deals
              </p>
            </div>
          )}
        </div>
      </div>

      {conversion && (
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Lead Conversion</h2>
            <span className="text-lg font-bold text-foreground">{conversion.overallConversionRate}%</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {conversion.totalLeads} total leads across the funnel · {conversion.lostCount} lost
          </p>
        </div>
      )}
    </div>
  );
}