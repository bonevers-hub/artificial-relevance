'use strict';

const DossierView = (() => {
  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function citation(entry) {
    const line = node('p', undefined, 'dossier-citation');
    const title = node(entry.url ? 'a' : 'cite', entry.title);
    title.lang = entry.language;
    if (entry.url) title.href = entry.url;
    line.append(`${entry.author}. `, title, `. ${entry.publication}.`);
    return line;
  }

  function materialsTable(materials, locale) {
    const copy = Locales[locale];
    const table = node('table', undefined, 'dossier-budget');
    const head = table.createTHead().insertRow();
    for (const text of [copy.groups.material, copy.quantity, copy.estimate]) {
      const heading = node('th', text);
      heading.scope = 'col';
      head.append(heading);
    }
    const body = table.createTBody();
    for (const item of materials) {
      const row = body.insertRow();
      for (const cell of [item.material, item.quantity, formatUSD(item.estimateUsd, locale)]) {
        row.insertCell().textContent = cell;
      }
    }
    const footer = table.createTFoot().insertRow();
    const total = node('th', copy.total);
    total.scope = 'row';
    total.colSpan = 2;
    footer.append(total);
    footer.insertCell().textContent = formatUSD(ArtworkSchema.materialTotal(materials), locale);
    return table;
  }

  function itemList(tag, entries, createItem) {
    const list = node(tag);
    for (const entry of entries) {
      const item = node('li');
      createItem(item, entry);
      list.append(item);
    }
    return list;
  }

  function artworkSections(snapshot) {
    const { artwork, locale, theory } = snapshot;
    const copy = Locales[locale];
    const value = field => artwork[field];
    return ArtworkSchema.headings.map(field => {
      const heading = copy.artworkHeadings[field];
      switch (field) {
        case 'materials': {
          const entries = value(field);
          const rows = entries.map(entry => `${entry.material} · ${entry.quantity} · ${formatUSD(entry.estimateUsd, locale)}`);
          const total = formatUSD(ArtworkSchema.materialTotal(entries), locale);
          return {
            heading,
            text: [copy.provisional, ...rows, `${copy.total}: ${total}`].join('\n'),
            content: [node('p', copy.provisional, 'support'), materialsTable(entries, locale)],
          };
        }
        case 'theoryApplication':
          return {
            heading,
            text: `${copy.reading}\n${theory.author}. ${theory.title}. ${theory.publication}.${theory.url ? ` ${theory.url}` : ''}\n${theory[locale]}\n\n${copy.interpretation}\n${value(field)}`,
            content: [
              node('p', copy.reading, 'dossier-kicker'), citation(theory), node('p', theory[locale]),
              node('p', copy.interpretation, 'dossier-kicker'), node('p', value(field)),
            ],
          };
        case 'precedents': {
          const leads = value(field).map(entry => ({ title: entry.query, direction: entry.connection }));
          return {
            heading,
            text: [copy.researchLeads, ...leads.map(entry => `${entry.title}\n${entry.direction}`)].join('\n\n'),
            content: [node('p', copy.researchLeads, 'support'), itemList('ul', leads, (item, entry) => {
              item.append(node('strong', entry.title), node('p', entry.direction));
            })],
          };
        }
        case 'alternatives':
          return {
            heading,
            text: value(field).map(entry => `${entry.title}\n${entry.direction}`).join('\n\n'),
            content: [itemList('ol', value(field), (item, entry) => {
              item.append(node('strong', entry.title), node('p', entry.direction));
            })],
          };
        case 'fabrication':
        case 'risks':
          return {
            heading,
            text: value(field).map((entry, index) => `${index + 1}. ${entry}`).join('\n'),
            content: [itemList('ol', value(field), (item, entry) => { item.textContent = entry; })],
          };
        default:
          return { heading, text: value(field), content: [node('p', value(field))] };
      }
    });
  }

  function render(output, snapshot) {
    const copy = Locales[snapshot.locale];
    const isArtwork = snapshot.source === 'ai';
    output.lang = snapshot.locale;
    output.classList.toggle('artwork-dossier', isArtwork);
    const printedTitle = node('h2', copy.dossierTitle, 'print-heading');
    const title = node('h3', snapshot.title);
    title.tabIndex = -1;
    const source = isArtwork ? `${copy.artworkLabel} · ${snapshot.model}` : copy.localLabel;
    output.replaceChildren(printedTitle, node('p', source, 'dossier-kicker'), title);
    if (!isArtwork) {
      for (const { heading, text } of snapshot.sections) output.append(node('h4', heading), node('p', text));
      return title;
    }
    const study = node('section', undefined, 'dossier-study');
    const frame = node('div', copy.visualPlaceholder, 'study-frame');
    study.append(node('h4', copy.visualStudies), frame, node('p', copy.visualNote, 'support'));
    output.append(study);
    const sections = artworkSections(snapshot);
    for (const [index, item] of sections.entries()) {
      const section = node('section', undefined, 'dossier-chapter');
      const label = node('h4');
      const number = node('span', String(index + 1).padStart(2, '0'), 'section-index');
      number.setAttribute('aria-hidden', 'true');
      label.append(number, item.heading);
      section.append(label, ...item.content);
      output.append(section);
    }
    snapshot.text = [
      `ARTIFICIAL RELEVANCE — ${copy.artworkLabel}`, snapshot.title, snapshot.model,
      ...sections.map(({ heading, text }) => `${heading}\n${text}`),
    ].join('\n\n');
    return title;
  }

  return { render, citation };
})();
