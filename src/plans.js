'use strict';

// Proposed commercial catalog. The prototype never checks entitlements.
const MembershipPlans = [
  {
    id: 'emerging',
    name: 'Emerging',
    monthlyUsdCents: 0,
    entitlements: [
      'research-global', 'concept-basic', 'statement-basic', 'visualization-limited', 'critic-basic',
    ],
    quotas: { concepts: null, visualizations: null },
    includedCredits: null,
  },
  {
    id: 'established',
    name: 'Established',
    monthlyUsdCents: 1499,
    entitlements: [
      'research-weekly', 'research-regional', 'theory-advanced', 'concept-expanded',
      'visualization-expanded', 'gallery-match', 'dossier-pro', 'critic-advanced', 'saved-projects',
    ],
    quotas: { concepts: null, visualizations: null },
    includedCredits: null,
  },
];
