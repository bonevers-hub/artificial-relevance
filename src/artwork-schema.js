'use strict';

globalThis.ArtworkSchema = (() => {
  const headings = [
    'proposition', 'physicalDescription', 'gesture', 'materialLogic', 'dimensions', 'viewerExperience',
    'statement', 'theoryApplication', 'precedents', 'fabrication', 'materials', 'installation',
    'editioning', 'risks', 'imagePrompt', 'alternatives',
  ];

  function record(value, keys) {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
  }

  function text(value, min, max) {
    return typeof value === 'string' && value.trim().length >= min && value.length <= max;
  }

  function list(value, min, max, test) {
    return Array.isArray(value) && value.length >= min && value.length <= max && value.every(test);
  }

  function validInput(input) {
    const { groups, budgets, objectives, experiments, scales, approaches, limits } = StudioData;
    return record(input, ['choices', 'budget', 'objective', 'experimentation', 'scale', 'approach', 'locale', 'motivation', 'practice'])
      && record(input.choices, Object.keys(groups))
      && Object.entries(groups).every(([group, ids]) => ids.includes(input.choices[group]))
      && budgets.includes(input.budget) && objectives.includes(input.objective)
      && experiments.includes(input.experimentation) && scales.includes(input.scale)
      && approaches.includes(input.approach) && ['en', 'uk'].includes(input.locale)
      && text(input.motivation, 8, limits.motivation) && text(input.practice, 0, limits.practice);
  }

  const materialTotal = entries => entries.reduce((sum, entry) => sum + entry.estimateUsd, 0);

  function followsLocale(artwork, locale) {
    const sample = [artwork.proposition, artwork.physicalDescription, artwork.statement].join(' ');
    const latin = (sample.match(/\p{Script=Latin}/gu) ?? []).length;
    const cyrillic = (sample.match(/\p{Script=Cyrillic}/gu) ?? []).length;
    return locale === 'uk'
      ? cyrillic >= 20 && /[іїєґ]/iu.test(sample) && cyrillic >= latin * 3
      : locale === 'en' && latin >= 20 && latin >= cyrillic * 5;
  }

  function validArtwork(artwork, { budget, locale }) {
    if (!record(artwork, ['title', ...headings]) || !text(artwork.title, 3, 120)) return false;
    const structured = ['precedents', 'fabrication', 'materials', 'risks', 'alternatives'];
    const prose = headings.filter(key => !structured.includes(key));
    return prose.every(key => text(artwork[key], key === 'imagePrompt' ? 60 : 20, 1600))
      && followsLocale(artwork, locale)
      && !/(?:https?:|www\.)/iu.test(JSON.stringify(artwork))
      && list(artwork.precedents, 2, 3, lead => record(lead, ['query', 'connection'])
        && text(lead.query, 8, 180) && text(lead.connection, 15, 420))
      && list(artwork.fabrication, 3, 7, step => text(step, 15, 600))
      && list(artwork.materials, 3, 8, row => record(row, ['material', 'quantity', 'estimateUsd'])
        && text(row.material, 2, 120) && text(row.quantity, 1, 120)
        && Number.isInteger(row.estimateUsd) && row.estimateUsd >= 0 && row.estimateUsd <= 5000)
      && materialTotal(artwork.materials) > 0
      && (budget === 'none' || materialTotal(artwork.materials) <= Number(budget))
      && list(artwork.risks, 2, 5, risk => text(risk, 15, 600))
      && list(artwork.alternatives, 2, 2, idea => record(idea, ['title', 'direction'])
        && text(idea.title, 3, 120) && text(idea.direction, 25, 650))
      && artwork.alternatives[0].title.trim() !== artwork.alternatives[1].title.trim();
  }

  return { headings, validInput, validArtwork, materialTotal };
})();
