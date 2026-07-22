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
} from 'lucide-react';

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
    <div className="border-b py-4">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left">
        <span className="font-medium">{q}</span>
        <ChevronDown className={open ? 'h-4 w-4 flex-shrink-0 text-gray-400 rotate-180 transition-transform' : 'h-4 w-4 flex-shrink-0 text-gray-400 transition-transform'} />
      </button>
      {open && <p className="mt-2 text-sm text-gray-500">{a}</p>}
    </div>
  );
}

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
   <header className="fixed top-0 left-0 right-0 z-50 border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-lg font-bold">SalesPilot</span>
          <nav className="hidden items-center gap-8 text-sm text-gray-600 sm:flex">
            <a href="#features" className="hover:text-gray-900">Features</a>
            <a href="#pricing" className="hover:text-gray-900">Pricing</a>
            <a href="#faq" className="hover:text-gray-900">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900">Log in</Link>
            <Link href="/register" className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800">Get started</Link>
          </div>
        </div>
      </header>
<section className="relative isolate overflow-hidden">
  <div className="mx-auto max-w-4xl px-6 pt-32 pb-24 text-center">
  <img
    src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1600&q=80"
    alt=""
    className="absolute inset-0 h-full w-full object-cover -z-10"
  />
  <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/40 via-white/50 to-white" />
  <div className="mx-auto max-w-4xl px-6 py-24 text-center">
    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">The CRM built for how modern sales teams actually work</h1>
    <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-500">Manage customers, run your pipeline, and close deals faster, with AI built in from the start, not bolted on.</p>
    <div className="mt-8 flex items-center justify-center gap-4">
      <Link href="/register" className="flex items-center gap-2 rounded-md bg-black px-6 py-3 text-sm font-medium text-white hover:bg-gray-800">
        Get started free
        <ArrowRight className="h-4 w-4" />
      </Link>
      <a href="#features" className="rounded-md border px-6 py-3 text-sm font-medium hover:bg-gray-50 bg-white/70 backdrop-blur-sm">See features</a>
    </div>
    <p className="mt-4 text-xs text-gray-400">No credit card required</p>
  </div>
  </div>
</section>

      <section id="features" className="border-t bg-gray-50">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold">Everything your sales team needs</h2>
            <p className="mt-3 text-gray-500">One platform, no duct tape.</p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="rounded-lg border bg-white p-6">
                <f.icon className="h-6 w-6" />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-gray-500">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="border-t">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold">Simple, transparent pricing</h2>
            <p className="mt-3 text-gray-500">Start free. Upgrade when you are ready.</p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <div key={plan.name} className={plan.highlighted ? 'rounded-lg border p-6 border-black shadow-sm' : 'rounded-lg border p-6'}>
                {plan.highlighted && <span className="mb-3 inline-block rounded-full bg-black px-2 py-0.5 text-xs text-white">Most popular</span>}
                <h3 className="font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-gray-500">{plan.description}</p>
                <p className="mt-4">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-sm text-gray-500">{plan.period}</span>
                </p>
                <ul className="mt-6 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className={plan.highlighted ? 'mt-6 block rounded-md px-4 py-2 text-center text-sm font-medium bg-black text-white hover:bg-gray-800' : 'mt-6 block rounded-md px-4 py-2 text-center text-sm font-medium border hover:bg-gray-50'}>
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t bg-gray-50">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold">Trusted by sales teams</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.name} className="rounded-lg border bg-white p-6">
                <p className="text-sm text-gray-600">{t.quote}</p>
                <p className="mt-4 text-sm font-medium">{t.name}</p>
                <p className="text-xs text-gray-400">{t.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="border-t">
        <div className="mx-auto max-w-2xl px-6 py-20">
          <h2 className="mb-8 text-center text-3xl font-bold">Frequently asked questions</h2>
          <div>
            {faqs.map((f) => (
              <FaqItem key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-t">
        <div className="mx-auto max-w-4xl px-6 py-20 text-center">
          <h2 className="text-3xl font-bold">Ready to get started?</h2>
          <p className="mt-3 text-gray-500">Set up your pipeline in minutes. No credit card needed.</p>
          <Link href="/register" className="mt-6 inline-flex items-center gap-2 rounded-md bg-black px-6 py-3 text-sm font-medium text-white hover:bg-gray-800">
            Get started free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-6 py-8 text-center text-sm text-gray-400">
          {new Date().getFullYear()} SalesPilot. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
