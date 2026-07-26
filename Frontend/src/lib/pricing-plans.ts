export interface PricingPlan {
  key: 'STARTER' | 'PRO' | 'ENTERPRISE';
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  priceId: string | undefined;
  highlighted?: boolean;
}

// Price IDs come from your Stripe test dashboard — create one Price per plan
// there, then set these three env vars in .env.local.
export const pricingPlans: PricingPlan[] = [
  {
    key: 'STARTER',
    name: 'Starter',
    price: '$29',
    period: '/month',
    description: 'For small sales teams',
    features: ['Unlimited pipelines', 'Up to 1,000 contacts', 'AI email writer', 'Task and meeting tracking'],
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER,
    highlighted: true,
  },
  {
    key: 'PRO',
    name: 'Pro',
    price: '$79',
    period: '/month',
    description: 'For growing businesses',
    features: ['Unlimited contacts', 'All AI tools', 'Email campaigns', 'Team performance reports'],
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO,
  },
  {
    key: 'ENTERPRISE',
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    description: 'For large organizations',
    features: ['Everything in Pro', 'Dedicated support', 'Custom integrations', 'Priority onboarding'],
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ENTERPRISE,
  },
];