'use strict';

// Shared canonical IDs for the browser and the Worker.
globalThis.StudioData = Object.freeze({
  groups: {
    theme: ['institutional-legitimacy', 'collective-memory', 'ecological-grief', 'digital-labour', 'consumer-culture', 'domestic-power'],
    medium: ['installation', 'sculpture', 'painting', 'video', 'textile', 'performance'],
    material: ['found-objects', 'latex', 'archival-photos', 'concrete', 'fabric', 'reclaimed-electronics'],
    theory: ['bourdieu', 'krauss', 'haraway', 'fisher', 'ranciere', 'baudrillard'],
    method: ['grotesque', 'repetition', 'archiving', 'recontextualisation', 'absurdity', 'erasure'],
    region: ['global', 'UA', 'DE', 'GB', 'US', 'PL', 'FR', 'IT', 'ES', 'JP', 'CN', 'KR', 'PT', 'BR', 'CA'],
  },
  budgets: ['100', '500', '2000', 'none'],
  objectives: ['explore', 'prototype', 'exhibition', 'edition'],
  experiments: ['controlled', 'balanced', 'radical'],
  scales: ['tabletop', 'body', 'room'],
  approaches: ['market', 'institutional', 'radical'],
  limits: { motivation: 420, practice: 280 },
});
