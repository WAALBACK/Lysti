'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  CheckIcon,
  StarIcon,
} from '@heroicons/react/24/outline';

export default function PlansPage() {
  const plans = [
    {
      name: 'Free Tier',
      price: '$0',
      period: 'month',
      description: 'Perfect for small sellers getting started',
      features: [
        'Up to 50 products analysis',
        'Basic competitor comparison',
        'Email support',
        'Standard reports',
        'Mobile app access',
      ],
      limitations: [
        'Limited to 5 competitor analyses per month',
        'Basic export options',
      ],
      popular: false,
      current: false,
    },
    {
      name: 'Starter',
      price: '$2',
      period: 'month',
      description: 'Ideal for growing businesses',
      features: [
        'Up to 500 products analysis',
        'Advanced competitor intelligence',
        'Priority email support',
        'Advanced analytics & reports',
        'API access',
        'Custom integrations',
        'Team collaboration (up to 3 users)',
      ],
      limitations: [],
      popular: true,
      current: true,
    },
    {
      name: 'Pro',
      price: '$4',
      period: 'month',
      description: 'For large-scale operations',
      features: [
        'Unlimited products analysis',
        'Enterprise competitor intelligence',
        'Dedicated account manager',
        'White-label reports',
        'Advanced API access',
        'Custom integrations',
        'Team collaboration (unlimited users)',
        'Advanced security features',
        'Custom training sessions',
      ],
      limitations: [],
      popular: false,
      current: false,
    },
  ];

  const currentUsage = {
    productsAnalyzed: 245,
    productsLimit: 500,
    competitorsTracked: 23,
    competitorsLimit: 100,
    reportsGenerated: 45,
    reportsLimit: 100,
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground mb-4">Choose Your Plan</h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Select the perfect plan for your e-commerce optimization needs. Upgrade or downgrade at any time.
          </p>
        </div>

        {/* Current Plan Usage */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-lg font-semibold text-foreground mb-6">Current Plan Usage (Starter)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Products Analyzed</span>
                <span className="text-foreground font-medium">
                  {currentUsage.productsAnalyzed}/{currentUsage.productsLimit}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full"
                  style={{ width: `${(currentUsage.productsAnalyzed / currentUsage.productsLimit) * 100}%` }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Competitors Tracked</span>
                <span className="text-foreground font-medium">
                  {currentUsage.competitorsTracked}/{currentUsage.competitorsLimit}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full"
                  style={{ width: `${(currentUsage.competitorsTracked / currentUsage.competitorsLimit) * 100}%` }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Reports Generated</span>
                <span className="text-foreground font-medium">
                  {currentUsage.reportsGenerated}/{currentUsage.reportsLimit}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full"
                  style={{ width: `${(currentUsage.reportsGenerated / currentUsage.reportsLimit) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`bg-card border rounded-xl p-8 relative ${plan.popular
                  ? 'border-primary shadow-lg scale-105'
                  : plan.current
                    ? 'border-green-500'
                    : 'border-border'
                }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium flex items-center">
                    <StarIcon className="h-4 w-4 mr-1" />
                    Most Popular
                  </div>
                </div>
              )}

              {plan.current && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <div className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-medium">
                    Current Plan
                  </div>
                </div>
              )}

              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-foreground mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-foreground">{plan.price}</span>
                  <span className="text-muted-foreground">/{plan.period}</span>
                </div>
                <p className="text-muted-foreground">{plan.description}</p>
              </div>

              <div className="space-y-4 mb-8">
                <h4 className="font-semibold text-foreground">What's included:</h4>
                <ul className="space-y-3">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start">
                      <CheckIcon className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
                {plan.limitations.length > 0 && (
                  <div>
                    <h5 className="font-medium text-foreground text-sm mb-2">Limitations:</h5>
                    <ul className="space-y-2">
                      {plan.limitations.map((limitation, index) => (
                        <li key={index} className="text-muted-foreground text-sm">• {limitation}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <button
                className={`w-full py-3 px-6 rounded-lg font-medium transition-all duration-200 ${plan.current
                    ? 'bg-green-500 text-white cursor-default'
                    : plan.popular
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700'
                      : 'bg-primary text-primary-foreground hover:bg-primary/90'
                  }`}
                disabled={plan.current}
              >
                {plan.current ? 'Current Plan' : plan.name === 'Enterprise' ? 'Contact Sales' : 'Upgrade'}
              </button>
            </div>
          ))}
        </div>

        {/* Feature Comparison */}
        <div className="bg-card border border-border rounded-xl p-8">
          <h3 className="text-2xl font-bold text-foreground mb-8 text-center">Compare All Features</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-4 px-6 text-foreground font-semibold">Features</th>
                  <th className="text-center py-4 px-6 text-foreground font-semibold">Free Tier</th>
                  <th className="text-center py-4 px-6 text-foreground font-semibold">Starter</th>
                  <th className="text-center py-4 px-6 text-foreground font-semibold">Pro</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="py-4 px-6 text-foreground">Products Analysis</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">50</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">500</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">Unlimited</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-4 px-6 text-foreground">Competitor Analysis</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">5/month</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">Unlimited</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">Unlimited</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-4 px-6 text-foreground">API Access</td>
                  <td className="text-center py-4 px-6 text-red-500">✗</td>
                  <td className="text-center py-4 px-6 text-green-500">✓</td>
                  <td className="text-center py-4 px-6 text-green-500">✓</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-4 px-6 text-foreground">Team Collaboration</td>
                  <td className="text-center py-4 px-6 text-red-500">✗</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">3 users</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">Unlimited</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-4 px-6 text-foreground">White-label Reports</td>
                  <td className="text-center py-4 px-6 text-red-500">✗</td>
                  <td className="text-center py-4 px-6 text-red-500">✗</td>
                  <td className="text-center py-4 px-6 text-green-500">✓</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 text-foreground">Dedicated Support</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">Email</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">Priority</td>
                  <td className="text-center py-4 px-6 text-muted-foreground">Dedicated</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-card border border-border rounded-xl p-8">
          <h3 className="text-2xl font-bold text-foreground mb-8 text-center">Frequently Asked Questions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h4 className="text-lg font-semibold text-foreground mb-2">Can I change plans anytime?</h4>
              <p className="text-muted-foreground">Yes, you can upgrade or downgrade your plan at any time. Changes take effect immediately.</p>
            </div>
            <div>
              <h4 className="text-lg font-semibold text-foreground mb-2">Is there a free trial?</h4>
              <p className="text-muted-foreground">We offer a 14-day free trial for all plans. No credit card required to get started.</p>
            </div>
            <div>
              <h4 className="text-lg font-semibold text-foreground mb-2">What payment methods do you accept?</h4>
              <p className="text-muted-foreground">We accept all major credit cards, debit cards, and bank transfers for our customers.</p>
            </div>
            <div>
              <h4 className="text-lg font-semibold text-foreground mb-2">Do you offer refunds?</h4>
              <p className="text-muted-foreground">Yes, we offer a 30-day money-back guarantee if you're not satisfied with our service.</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}