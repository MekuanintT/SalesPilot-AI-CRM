'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Building2,
  Kanban,
  Bot,
  CreditCard,
  Check,
  ChevronDown,
  ArrowRight,
  Menu,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

const features = [
  { icon: Building2, title: 'Full CRM core', description: 'Companies, contacts, and customers, all linked together so your team always has the full picture.' },
  { icon: Kanban, title: 'Visual pipelines', description: 'Drag-and-drop leads and deals through custom sales stages built around how your team actually sells.' },
  { icon: Bot, title: 'AI built in', description: 'Generate emails, proposals, meeting summaries, and get coaching, powered by AI, right inside your workflow.' },
  { icon: CreditCard, title: 'Simple billing', description: 'Plans that scale with your team, with subscription management built on Stripe from day one.' },
];

const plans = [
  { name: 'Free', price: '$0', period: 'forever', description: 'For getting started', features: ['1 pipeline', 'Up to 50 contacts', 'Basic reporting', 'Email support'], cta: 'Start for free', highlighted: false },
  { name: 'Starter', price: '$29', period: '/month', description: 'For small sales teams', features: ['Unlimited pipelines', 'Up to 1,000 contacts', 'AI email writer', 'Task and meeting tracking'], cta: 'Start free trial', highlighted: true },
  { name: 'Pro', price: '$79', period: '/month', description: 'For growing businesses', features: ['Unlimited contacts', 'All AI tools', 'Email campaigns', 'Team performance reports'], cta: 'Start free trial', highlighted: false },
  { name: 'Enterprise', price: 'Custom', period: '', description: 'For large organizations', features: ['Everything in Pro', 'Dedicated support', 'Custom integrations', 'Priority onboarding'], cta: 'Contact sales', highlighted: false },
];

const testimonials = [
  { quote: 'We moved off three different tools and into one pipeline. Our reps actually use it now.', name: 'Sarah Chen', role: 'Head of Sales, Northwind' },
  { quote: 'The AI proposal generator alone saves our team hours every week during busy quarters.', name: 'Marcus Webb', role: 'Founder, Webb and Co' },
  { quote: 'Simple to set up, and the pipeline views finally match how we actually sell.', name: 'Priya Nair', role: 'Sales Ops Lead, Fenwick' },
];

const faqs = [
  { q: 'Can I switch plans later?', a: 'Yes, you can upgrade or downgrade at any time from your billing settings. Changes take effect on your next billing cycle.' },
  { q: 'Is there a free trial on paid plans?', a: 'Starter and Pro both include a 14-day free trial, no credit card required to start.' },
  { q: 'Do you support multiple organizations?', a: 'Yes, you can create and switch between multiple organizations from a single account.' },
  { q: 'How does the AI functionality work?', a: 'AI tools are built directly into your workflow, so you can generate emails, proposals, and meeting summaries without leaving the CRM.' },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border py-4">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left">
        <span className="font-medium text-foreground">{q}</span>
        <ChevronDown className={open ? 'h-4 w-4 flex-shrink-0 text-muted-foreground rotate-180 transition-transform' : 'h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform'} />
      </button>
      {open && <p className="mt-2 text-sm text-muted-foreground">{a}</p>}
    </div>
  );
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <span className="text-lg font-bold">SalesPilot</span>

          <nav className="hidden items-center gap-8 text-sm text-muted-foreground sm:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
            <ThemeToggle />
            <Link href="/login" className="text-sm font-medium text-muted-foreground hover:text-foreground">Log in</Link>
            <Link href="/register" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Get started</Link>
          </div>

          {/* Mobile menu toggle */}
          <div className="flex items-center gap-2 sm:hidden">
            <ThemeToggle />
            <button
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu panel */}
        {menuOpen && (
          <div className="border-t border-border/50 bg-background/90 px-4 py-4 backdrop-blur-md sm:hidden">
            <nav className="flex flex-col gap-4 text-sm text-muted-foreground">
              <a href="#features" onClick={() => setMenuOpen(false)} className="hover:text-foreground">Features</a>
              <a href="#pricing" onClick={() => setMenuOpen(false)} className="hover:text-foreground">Pricing</a>
              <a href="#faq" onClick={() => setMenuOpen(false)} className="hover:text-foreground">FAQ</a>
            </nav>
            <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
              <Link href="/login" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-muted-foreground hover:text-foreground">Log in</Link>
              <Link href="/register" onClick={() => setMenuOpen(false)} className="rounded-md bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground hover:opacity-90">Get started</Link>
            </div>
          </div>
        )}
      </header>

      <section className="relative isolate flex min-h-[85vh] items-center overflow-hidden sm:min-h-screen">
        <img
          src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1600&q=80"
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover dark:brightness-[0.3]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-background/40 via-background/50 to-background" />

        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-3xl font-bold tracking-tight text-foreground [text-shadow:0_1px_3px_hsl(var(--background)/0.8)] sm:text-4xl lg:text-6xl">
            The CRM built for how modern sales teams actually work
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground [text-shadow:0_1px_3px_hsl(var(--background)/0.9)] sm:text-lg lg:text-xl">
            Manage customers, run your pipeline, and close deals faster, with AI built in from the start, not bolted on.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link href="/register" className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90 sm:w-auto">
              Get started free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#features" className="w-full rounded-md border border-border bg-background/70 px-6 py-3 text-center text-sm font-medium text-foreground backdrop-blur-sm hover:bg-muted sm:w-auto">
              See features
            </a>
          </div>
          <p className="mt-4 text-xs text-muted-foreground [text-shadow:0_1px_2px_hsl(var(--background)/0.9)]">No credit card required</p>
        </div>
      </section>

      <section id="features" className="border-t border-border bg-muted">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mb-10 text-center sm:mb-12">
            <h2 className="text-2xl font-bold sm:text-3xl">Everything your sales team needs</h2>
            <p className="mt-3 text-muted-foreground">One platform, no duct tape.</p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="rounded-lg border border-border bg-card p-6 text-card-foreground">
                <f.icon className="h-6 w-6" />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mb-10 text-center sm:mb-12">
            <h2 className="text-2xl font-bold sm:text-3xl">Simple, transparent pricing</h2>
            <p className="mt-3 text-muted-foreground">Start free. Upgrade when you are ready.</p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={
                  plan.highlighted
                    ? 'rounded-lg border-2 border-primary bg-card p-6 text-card-foreground shadow-sm'
                    : 'rounded-lg border border-border bg-card p-6 text-card-foreground'
                }
              >
                {plan.highlighted && (
                  <span className="mb-3 inline-block rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                    Most popular
                  </span>
                )}
                <h3 className="font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                <p className="mt-4">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </p>
                <ul className="mt-6 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className={
                    plan.highlighted
                      ? 'mt-6 block rounded-md bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground hover:opacity-90'
                      : 'mt-6 block rounded-md border border-border px-4 py-2 text-center text-sm font-medium hover:bg-muted'
                  }
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-muted">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mb-10 text-center sm:mb-12">
            <h2 className="text-2xl font-bold sm:text-3xl">Trusted by sales teams</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.name} className="rounded-lg border border-border bg-card p-6 text-card-foreground">
                <p className="text-sm text-muted-foreground">{t.quote}</p>
                <p className="mt-4 text-sm font-medium">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="border-t border-border">
        <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="mb-8 text-center text-2xl font-bold sm:text-3xl">Frequently asked questions</h2>
          <div>
            {faqs.map((f) => (
              <FaqItem key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <h2 className="text-2xl font-bold sm:text-3xl">Ready to get started?</h2>
          <p className="mt-3 text-muted-foreground">Set up your pipeline in minutes. No credit card needed.</p>
          <Link href="/register" className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90">
            Get started free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-muted-foreground sm:px-6">
          {new Date().getFullYear()} SalesPilot. All rights reserved.
        </div>
      </footer>
    </main>
  );
}