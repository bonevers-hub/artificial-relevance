'use strict';

const Concept = (() => {
  const preferenceKey = 'ar.preferences.v2';
  const groups = Object.entries(StudioData.groups).map(([id, ids]) => ({ id, ids }));
  const { budgets, objectives, experiments, scales, approaches, limits } = StudioData;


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
      scale: scales.includes(saved.scale) ? saved.scale : 'body',
      approach: approaches.includes(saved.approach) ? saved.approach : 'institutional',
      motivation: typeof saved.motivation === 'string' ? saved.motivation.slice(0, limits.motivation) : '',
      practice: typeof saved.practice === 'string' ? saved.practice.slice(0, limits.practice) : '',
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

  function recombine(state, target, random = Math.random) {
    return groups.map(({ ids }, index) => {
      const current = state.choices[index];
      if (state.locked[index] || (target !== undefined && index !== target)) return current;
      const offset = 1 + Math.floor(random() * (ids.length - 1));
      return ids[(ids.indexOf(current) + offset) % ids.length];
    });
  }

  function artworkInput(state) {
    return {
      choices: Object.fromEntries(groups.map(({ id }, index) => [id, state.choices[index]])),
      budget: state.budget,
      objective: state.objective,
      experimentation: state.experimentation,
      scale: state.scale,
      approach: state.approach,
      locale: state.output === 'auto' ? state.ui : state.output,
      motivation: state.motivation.trim(),
      practice: state.practice.trim(),
    };
  }

  function briefSignature(state) {
    return JSON.stringify(artworkInput(state));
  }

  function budgetLabel(budget, locale) {
    return budget === 'none' ? Locales[locale].unspecified : formatUSD(Number(budget), locale);
  }

  function formatTemplate(template, values) {
    return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  }

  function composeBrief(state) {
    const { locale } = artworkInput(state);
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
      [copy.scale, copy.scales[state.scale]],
      [copy.approach, copy.approaches[state.approach]],
      [copy.motivation, state.motivation.trim() || copy.unspecified],
      [copy.practice, state.practice.trim() || copy.unspecified],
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
    recombine, composeBrief, briefSignature, artworkInput,
  };
})();
