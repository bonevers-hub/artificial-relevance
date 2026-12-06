'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const state = Concept.loadPreferences(navigator.language);
  let snapshot;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function fillSelect(select, entries, value) {
    select.replaceChildren(...entries.map(({ id, name, disabled }) => {
      const option = new Option(name, id);
      option.disabled = disabled ?? false;
      return option;
    }));
    select.value = value;
  }

  function fillOptions(id, ids, value, getLabel) {
    fillSelect($(id), ids.map(id => ({ id, name: getLabel(id) })), value);
  }

  function renderSettings(copy) {
    const entries = Languages.map(({ id, name, active }) => ({
      id,
      name: active ? name : `${name} — ${copy.planned}`,
      disabled: !active,
    }));
    fillSelect($('ui-language'), entries, state.ui);
    fillSelect($('output-language'), [{ id: 'auto', name: copy.follow }, ...entries], state.output);
    for (const select of [$('ui-language'), $('output-language')]) {
      for (const option of select.options) {
        if (option.value !== 'auto') option.lang = option.value;
      }
    }
    fillOptions('budget', Concept.budgets, state.budget, id => Concept.budgetLabel(id, state.ui));
    fillOptions('objective', Concept.objectives, state.objective, id => copy.objectives[id]);
    fillOptions('experimentation', Concept.experiments, state.experimentation, id => copy.experiments[id]);
  }

  function renderTiles(copy) {
    $('tiles').replaceChildren(...Concept.groups.map(({ id, ids }, index) => {
      const label = element('label', copy.groups[id]);
      const select = element('select');
      select.id = `g-${id}`;
      label.htmlFor = select.id;
      if (id === 'region') select.setAttribute('aria-describedby', 'region-hint');
      fillSelect(select, ids.map(idValue => ({ id: idValue, name: copy.values[id][idValue] })), state.choices[index]);
      select.onchange = () => {
        state.choices[index] = select.value;
        saveBriefInputs();
      };

      const lock = element('button', copy.lock, 'lock');
      lock.type = 'button';
      lock.setAttribute('aria-label', `${copy.lock} / ${copy.groups[id]}`);
      lock.setAttribute('aria-controls', select.id);

      function renderLock() {
        lock.setAttribute('aria-pressed', String(state.locked[index]));
        select.disabled = state.locked[index];
      }

      lock.onclick = () => {
        state.locked[index] = !state.locked[index];
        renderLock();
        Concept.savePreferences(state);
      };
      renderLock();

      const top = element('div', undefined, 'tile-top');
      top.append(label, lock);
      const tile = element('div', undefined, 'tile');
      tile.append(top, select);
      return tile;
    }));
  }

  function renderSourceList(list, sources, copy) {
    list.replaceChildren(...sources.map(source => {
      const link = element('a', source.name);
      link.href = source.website;
      link.lang = source.languages[0];
      const category = element('span', copy.sourceCategories[source.category]);
      const row = element('li');
      row.append(link, category);
      return row;
    }));
  }

  function renderSources(copy) {
    const country = $('source-region').value;
    const list = country ? Research.sources.filter(source => source.country === country) : Research.sources;
    const visibleCount = country ? list.length : 6;
    renderSourceList($('sources'), list.slice(0, visibleCount), copy);
    renderSourceList($('additional-sources'), list.slice(visibleCount), copy);
    $('source-more').hidden = list.length <= visibleCount;
    $('source-status').textContent = list.length ? '' : copy.noSources;
  }

  function renderRadar(copy) {
    const names = new Intl.DisplayNames(state.ui, { type: 'region' });
    const collator = new Intl.Collator(state.ui);
    const countries = Research.sourceCountries.map(id => ({ id, name: names.of(id) }))
      .sort((a, b) => collator.compare(a.name, b.name));
    const select = $('source-region');
    fillSelect(select, [{ id: '', name: copy.directoryAll }, ...countries], select.value);
    $('dimensions').replaceChildren(...Research.dimensions.map(id => element('li', copy.dimensions[id])));
    renderSources(copy);
  }

  function renderPlans(copy) {
    $('plans').replaceChildren(...MembershipPlans.map(plan => {
      const card = element('article', undefined, 'plan');
      const title = element('h3', plan.name);
      title.lang = 'en';
      const paid = plan.monthlyUsdCents > 0;
      const price = element('p', paid ? formatUSD(plan.monthlyUsdCents / 100, state.ui, 2) : copy.free, 'plan-price');
      if (paid) price.append(' ', element('span', copy.perMonth, 'plan-period'));
      const features = element('ul', undefined, 'plan-features');
      features.append(...plan.entitlements.map(id => element('li', copy.planFeatures[id])));
      card.append(title, price, features);
      return card;
    }));
  }

  function renderUI() {
    const copy = Locales[state.ui];
    document.documentElement.lang = state.ui;
    document.title = copy.pageTitle;
    document.querySelector('meta[name="description"]').content = copy.pageDescription;
    for (const node of document.querySelectorAll('[data-t]')) node.textContent = copy[node.dataset.t];
    for (const node of document.querySelectorAll('[data-label]')) node.setAttribute('aria-label', copy[node.dataset.label]);
    for (const node of document.querySelectorAll('[data-alt]')) node.alt = copy[node.dataset.alt];

    renderSettings(copy);
    renderTiles(copy);
    renderRadar(copy);
    renderPlans(copy);
    $('venue-types').replaceChildren(...Research.venueTypes.map(id => element('li', copy.venueTypes[id])));
    $('shuffle-status').textContent = '';
  }

  function isBriefStale() {
    return snapshot.signature !== Concept.briefSignature(state);
  }

  function updateStatus() {
    const stale = isBriefStale();
    const copy = Locales[state.ui];
    $('status').textContent = stale ? copy.dirty : copy.ready;
    $('status').classList.toggle('dirty', stale);
    document.querySelector('.dossier-layout').dataset.stale = String(stale);
    $('download').disabled = stale;
    $('print').disabled = stale;
  }

  function saveBriefInputs() {
    Concept.savePreferences(state);
    updateStatus();
  }

  function generateBrief() {
    snapshot = Concept.composeBrief(state);
    const title = element('h3', snapshot.title);
    title.tabIndex = -1;
    const output = $('output');
    output.lang = snapshot.locale;
    const printHeading = element('h2', Locales[snapshot.locale].dossierTitle, 'print-heading');
    output.replaceChildren(printHeading, title, ...snapshot.sections.flatMap(({ heading, text }) => [
      element('h4', heading), element('p', text),
    ]));
    updateStatus();
    return title;
  }

  $('ui-language').onchange = event => {
    const locale = event.target.value;
    if (!isActiveLocale(locale)) return;
    const wasStale = isBriefStale();
    state.ui = locale;
    Concept.savePreferences(state);
    renderUI();
    if (state.output === 'auto' && !wasStale) generateBrief();
    else updateStatus();
  };

  $('output-language').onchange = event => {
    const locale = event.target.value;
    if (locale !== 'auto' && !isActiveLocale(locale)) return;
    state.output = locale;
    Concept.savePreferences(state);
    generateBrief();
  };

  for (const [id, key] of [['budget', 'budget'], ['objective', 'objective'], ['experimentation', 'experimentation']]) {
    $(id).onchange = event => {
      state[key] = event.target.value;
      saveBriefInputs();
    };
  }
  $('source-region').onchange = () => renderSources(Locales[state.ui]);

  $('shuffle').onclick = () => {
    const copy = Locales[state.ui];
    state.choices = Concept.recombine(state);
    Concept.groups.forEach(({ id }, index) => {
      $(`g-${id}`).value = state.choices[index];
    });
    $('shuffle-status').textContent = state.locked.every(Boolean) ? copy.allLocked : copy.shuffled;
    saveBriefInputs();
  };
  $('generate').onclick = () => {
    generateBrief().focus({ preventScroll: true });
    $('dossier').scrollIntoView();
  };
  $('download').onclick = () => {
    if (isBriefStale()) return;
    const url = URL.createObjectURL(new Blob(['\ufeff', snapshot.text], { type: 'text/plain;charset=utf-8' }));
    const link = element('a');
    link.href = url;
    link.download = `AR-project-brief-${snapshot.locale}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $('print').onclick = () => {
    if (!isBriefStale()) window.print();
  };

  renderUI();
  generateBrief();
})();
