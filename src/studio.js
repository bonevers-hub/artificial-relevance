'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const state = Concept.loadPreferences(navigator.language);
  let snapshot;
  let generation = location.protocol === 'file:' ? 'aiUnavailable' : '';
  let pending = false;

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
    fillOptions('scale', StudioData.scales, state.scale, id => copy.scales[id]);
    $('approaches').replaceChildren(...StudioData.approaches.map(id => {
      const label = element('label', undefined, 'approach-option');
      const control = element('input');
      control.type = 'radio';
      control.name = 'approach';
      control.value = id;
      control.checked = state.approach === id;
      const description = element('span', copy.approachNotes[id], 'support');
      description.id = `approach-${id}-note`;
      control.setAttribute('aria-describedby', description.id);
      control.onchange = () => {
        state.approach = id;
        saveBriefInputs();
      };
      label.append(control, element('strong', copy.approaches[id]), description);
      return label;
    }));
  }

  function updateTileNotes() {
    const copy = Locales[state.ui];
    for (const [index, { id }] of Concept.groups.entries()) {
      const choice = state.choices[index];
      $('note-' + id).textContent = copy.selectionNotes[id]?.[choice]
        ?? TheoryLibrary[choice]?.[state.ui] ?? copy.regionChoiceNote;
    }
    const material = $('g-material').value;
    $('material-swatch').dataset.material = material;
    $('material-caption').textContent = copy.values.material[material];
  }

  function shuffle(target) {
    const copy = Locales[state.ui];
    state.choices = Concept.recombine(state, target);
    Concept.groups.forEach(({ id }, index) => { $(`g-${id}`).value = state.choices[index]; });
    updateTileNotes();
    $('shuffle-status').textContent = state.locked.every(Boolean) ? copy.allLocked : copy.shuffled;
    saveBriefInputs();
  }

  function renderTiles(copy) {
    $('tiles').replaceChildren(...Concept.groups.map(({ id, ids }, index) => {
      const label = element('label', copy.groups[id]);
      const select = element('select');
      select.id = `g-${id}`;
      label.htmlFor = select.id;
      const note = element('p', undefined, 'support tile-note');
      note.id = `note-${id}`;
      select.setAttribute('aria-describedby', [note.id, id === 'region' ? 'region-hint' : ''].filter(Boolean).join(' '));
      fillSelect(select, ids.map(value => ({ id: value, name: copy.values[id][value] })), state.choices[index]);
      select.onchange = () => {
        state.choices[index] = select.value;
        updateTileNotes();
        saveBriefInputs();
      };

      const lock = element('button', copy.lock, 'lock');
      lock.type = 'button';
      lock.setAttribute('aria-label', `${copy.lock} / ${copy.groups[id]}`);
      lock.setAttribute('aria-controls', select.id);

      const spin = element('button', '↻', 'tile-shuffle');
      spin.type = 'button';
      spin.setAttribute('aria-label', `${copy.shuffleOne} / ${copy.groups[id]}`);
      spin.onclick = () => shuffle(index);

      function renderLock() {
        lock.setAttribute('aria-pressed', String(state.locked[index]));
        spin.disabled = state.locked[index];
        select.disabled = state.locked[index];
      }

      lock.onclick = () => {
        state.locked[index] = !state.locked[index];
        renderLock();
        Concept.savePreferences(state);
      };
      renderLock();

      const top = element('div', undefined, 'tile-top');
      const actions = element('div', undefined, 'tile-actions');
      actions.append(spin, lock);
      top.append(label, actions);
      const tile = element('div', undefined, 'tile');
      tile.append(top, select, note);
      return tile;
    }));
    updateTileNotes();
  }

  function renderTheory(copy) {
    $('theory-library').replaceChildren(...Object.entries(TheoryLibrary).map(([key, theory]) => {
      const row = element('li');
      row.append(element('h4', copy.values.theory[key]), DossierView.citation(theory), element('p', theory[state.ui]));
      return row;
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
    renderTheory(copy);
    renderGenerationStatus();
    renderPlans(copy);
    $('venue-types').replaceChildren(...Research.venueTypes.map(id => element('li', copy.venueTypes[id])));
    $('shuffle-status').textContent = '';
  }

  function isBriefStale() {
    return !snapshot || snapshot.signature !== Concept.briefSignature(state);
  }

  function renderGenerationStatus() {
    $('ai-status').textContent = Locales[state.ui][generation] ?? '';
    $('generate').disabled = pending || location.protocol === 'file:';
    $('generate').setAttribute('aria-busy', String(pending));
  }

  function updateStatus() {
    const stale = isBriefStale();
    const copy = Locales[state.ui];
    const artwork = snapshot?.source === 'ai';
    $('status').textContent = stale ? copy.dirty : copy[artwork ? 'aiReady' : 'ready'];
    $('status').classList.toggle('dirty', stale);
    document.querySelector('.dossier-layout').dataset.stale = String(stale);
    $('download').disabled = stale;
    $('print').disabled = stale;
    $('download-prompt').hidden = !artwork;
    $('download-prompt').disabled = stale;
  }

  function saveBriefInputs() {
    Concept.savePreferences(state);
    updateStatus();
  }

  function displayDossier(result, scroll = false) {
    snapshot = result;
    const title = DossierView.render($('output'), snapshot);
    updateStatus();
    if (scroll) {
      title.focus({ preventScroll: true });
      $('dossier').scrollIntoView();
    }
  }

  function generateBrief(scroll = false) {
    displayDossier({ ...Concept.composeBrief(state), source: 'local' }, scroll);
  }

  async function generateArtwork() {
    const input = Concept.artworkInput(state);
    if (pending) return;
    if (!ArtworkSchema.validInput(input)) {
      generation = 'aiInput';
      renderGenerationStatus();
      $('motivation').focus();
      return;
    }
    const signature = Concept.briefSignature(state);
    pending = true;
    generation = 'aiLoading';
    renderGenerationStatus();
    try {
      const response = await fetch('/api/concepts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Access': $('studio-key').value.trim(),
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(110_000),
      });
      const data = await response.json().catch(() => null);
      const errorStatuses = { access: 'aiAccess', quota: 'aiQuota', rate: 'aiRate', output: 'aiOutput', invalid: 'aiInput' };
      if (!response.ok) {
        generation = Object.hasOwn(errorStatuses, data?.error) ? errorStatuses[data.error] : 'aiUnavailable';
        if (generation === 'aiAccess') {
          $('studio-access').open = true;
          $('studio-key').focus();
        }
      } else if (data?.locale !== input.locale || typeof data.model !== 'string'
          || data.model.length > 120 || !data.model.trim()
          || !ArtworkSchema.validArtwork(data.artwork, input)) {
        generation = 'aiOutput';
      } else if (signature !== Concept.briefSignature(state)) {
        generation = 'aiChanged';
      } else {
        generation = '';
        displayDossier({
          ...data, source: 'ai', title: data.artwork.title, theory: TheoryLibrary[input.choices.theory], signature,
        }, true);
      }
    } catch {
      generation = 'aiUnavailable';
    } finally {
      pending = false;
      renderGenerationStatus();
    }
  }

  $('ui-language').onchange = event => {
    const locale = event.target.value;
    if (!isActiveLocale(locale)) return;
    const wasStale = isBriefStale();
    state.ui = locale;
    Concept.savePreferences(state);
    renderUI();
    if (state.output === 'auto' && !wasStale && snapshot?.source === 'local') generateBrief();
    else updateStatus();
  };

  $('output-language').onchange = event => {
    const locale = event.target.value;
    if (locale !== 'auto' && !isActiveLocale(locale)) return;
    state.output = locale;
    Concept.savePreferences(state);
    if (snapshot?.source === 'local') generateBrief();
    else updateStatus();
  };

  for (const [id, key] of [['budget', 'budget'], ['objective', 'objective'], ['experimentation', 'experimentation'], ['scale', 'scale']]) {
    $(id).onchange = event => {
      state[key] = event.target.value;
      saveBriefInputs();
    };
  }
  for (const id of ['motivation', 'practice']) {
    const note = $(id);
    note.maxLength = StudioData.limits[id];
    note.value = state[id];
    note.oninput = () => {
      state[id] = note.value;
      saveBriefInputs();
    };
  }
  $('source-region').onchange = () => renderSources(Locales[state.ui]);
  $('shuffle').onclick = () => shuffle();
  $('local-brief').onclick = () => generateBrief(true);
  $('generate').onclick = generateArtwork;

  function downloadText(text, filename) {
    const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }));
    const link = element('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('download').onclick = () => {
    if (!isBriefStale()) downloadText(snapshot.text, `AR-project-brief-${snapshot.locale}.txt`);
  };
  $('download-prompt').onclick = () => {
    if (!isBriefStale() && snapshot.source === 'ai') {
      downloadText(snapshot.artwork.imagePrompt, `AR-image-prompt-${snapshot.locale}.txt`);
    }
  };
  $('print').onclick = () => {
    if (!isBriefStale()) window.print();
  };

  renderUI();
  generateBrief();
})();
