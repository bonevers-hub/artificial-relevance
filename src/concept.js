'use strict';

const Concept = (() => {
  const preferenceKey = 'ar.preferences.v2';
  const groups = [
    { id: 'theme', ids: ['institutional-legitimacy', 'collective-memory', 'ecological-grief', 'digital-labour', 'consumer-culture', 'domestic-power'] },
    { id: 'medium', ids: ['installation', 'sculpture', 'painting', 'video', 'textile', 'performance'] },
    { id: 'material', ids: ['found-objects', 'latex', 'archival-photos', 'concrete', 'fabric', 'reclaimed-electronics'] },
    { id: 'theory', ids: ['bourdieu', 'krauss', 'haraway', 'fisher', 'ranciere', 'baudrillard'] },
    { id: 'method', ids: ['grotesque', 'repetition', 'archiving', 'recontextualisation', 'absurdity', 'erasure'] },
    { id: 'region', ids: Research.regions },
  ];
  const budgets = ['100', '500', '2000', 'none'];
  const objectives = ['explore', 'prototype', 'exhibition', 'edition'];
  const experiments = ['controlled', 'balanced', 'radical'];

  function readSavedPreferences() {
    try {
      return JSON.parse(localStorage.getItem(preferenceKey)) ?? {};
    } catch {
      return {};
    }
  }

  function loadPreferences(browserLocale) {
    const saved = readSavedPreferences();
    const defaultLocale = browserLocale.toLowerCase().split('-')[0] === 'uk' ? 'uk' : 'en';
    return {
      ui: isActiveLocale(saved.ui) ? saved.ui : defaultLocale,
      output: isActiveLocale(saved.output) ? saved.output : 'auto',
      budget: budgets.includes(saved.budget) ? saved.budget : '500',
      objective: objectives.includes(saved.objective) ? saved.objective : 'explore',
      experimentation: experiments.includes(saved.experimentation) ? saved.experimentation : 'balanced',
      choices: groups.map(({ ids }, index) => ids.includes(saved.choices?.[index]) ? saved.choices[index] : ids[0]),
      locked: groups.map((_, index) => saved.locked?.[index] === true),
    };
  }

  function savePreferences(state) {
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(state));
    } catch {
      // The current session remains usable when browser storage is unavailable.
    }
  }

  function recombine(state, random = Math.random) {
    return groups.map(({ ids }, index) => {
      const current = state.choices[index];
      if (state.locked[index]) return current;
      const offset = 1 + Math.floor(random() * (ids.length - 1));
      return ids[(ids.indexOf(current) + offset) % ids.length];
    });
  }

  function outputLocale(state) {
    return state.output === 'auto' ? state.ui : state.output;
  }

  function briefSignature(state) {
    return JSON.stringify([state.choices, state.budget, state.objective, state.experimentation, outputLocale(state)]);
  }

  function budgetLabel(budget, locale) {
    return budget === 'none' ? Locales[locale].unspecified : formatUSD(Number(budget), locale);
  }

  function formatTemplate(template, values) {
    return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  }

  function composeBrief(state) {
    const locale = outputLocale(state);
    const copy = Locales[locale];
    const values = Object.fromEntries(groups.map(({ id }, index) => [id, copy.values[id][state.choices[index]]]));
    const budget = budgetLabel(state.budget, locale);
    const variables = { ...values, budget };
    const title = `${values.theme} / ${values.method}`;
    const fields = [
      ...groups.map(({ id }) => [copy.groups[id], values[id]]),
      [copy.budget, budget],
      [copy.objective, copy.objectives[state.objective]],
      [copy.experimentation, copy.experiments[state.experimentation]],
    ].map(([label, value]) => `${label}: ${value}`).join('\n');
    const production = [
      formatTemplate(copy.production, variables),
      copy.objectiveAdvice[state.objective],
      copy.experimentAdvice[state.experimentation],
    ].join('\n\n');
    const paragraphs = [
      `${copy.premise}\n\n${fields}`,
      formatTemplate(copy.statement, variables),
      formatTemplate(copy.research, variables),
      copy.critique,
      production,
    ];
    const sections = copy.headings.map((heading, index) => ({ heading, text: paragraphs[index] }));
    const text = [copy.briefHeader, title, ...sections.map(section => `${section.heading}\n${section.text}`)].join('\n\n');
    return { locale, title, sections, text, signature: briefSignature(state) };
  }

  return {
    groups, budgets, objectives, experiments, budgetLabel, loadPreferences, savePreferences,
    recombine, composeBrief, briefSignature,
  };
})();
