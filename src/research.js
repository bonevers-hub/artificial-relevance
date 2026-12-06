'use strict';

const Research = (() => {
  // Region codes are independent of interface languages and source language tags.
  const regions = ['global', 'UA', 'DE', 'GB', 'US', 'PL', 'FR', 'IT', 'ES', 'JP', 'CN', 'KR', 'PT', 'BR', 'CA'];
  const dimensions = [
    'critical-attention', 'institutional-momentum', 'market-evidence',
    'saturation', 'geographic-distribution',
  ];
  const venueTypes = [
    'commercial-gallery', 'museum', 'nonprofit', 'artist-run', 'emerging-gallery',
    'biennial', 'residency', 'open-call',
  ];

  /**
   * @typedef {Object} DirectorySource
   * @property {string} id Stable source identifier.
   * @property {string} name Published source name.
   * @property {string} website Public canonical homepage.
   * @property {string} category Directory classification key.
   * @property {string} country ISO 3166-1 alpha-2 code for the directory filter.
   * @property {string[]} languages BCP 47 tags used by the source.
   * @property {string} classification Editorial, institution, or market.
   * @property {string} accessMethod How the product accesses this source.
   * @property {string} permissionStatus Rights review state.
   * @property {string?} license URL or identifier for applicable reuse terms.
   * @property {string?} lastSuccessfulUpdate ISO 8601 ingestion timestamp.
   * @property {string?} reliabilityNotes Reviewed limitations and context.
   */

  /**
   * Future editorial observation. Separate observations can cite the same
   * source, but each must substantiate its own evidence dimension.
   * @typedef {Object} Observation
   * @property {string} id Stable observation identifier.
   * @property {string} dimension One of the research dimension IDs.
   * @property {string} region Research geography, independent of publisher country.
   * @property {string} sourceId Directory source being cited.
   * @property {string} sourceUrl Direct public citation.
   * @property {string} sourceLanguage Original BCP 47 language tag.
   * @property {string?} publishedAt Source publication date if known.
   * @property {string} retrievedAt Recorded retrieval time.
   * @property {'pending'|'verified'|'disputed'} reviewStatus Editorial review state.
   * @property {'demonstration'|'observed'} provenance Origin of the evidence.
   * @property {Object<string, string>} summaries Editorial text keyed by locale.
   */

  /** @returns {DirectorySource} */
  function directorySource(id, name, website, category, country, languages, classification) {
    return {
      id, name, website, category, country, languages, classification,
      accessMethod: 'public-link',
      permissionStatus: 'unreviewed',
      license: null,
      lastSuccessfulUpdate: null,
      reliabilityNotes: null,
    };
  }

  const sources = [
    directorySource('artforum', 'Artforum', 'https://www.artforum.com/', 'criticism', 'US', ['en'], 'editorial'),
    directorySource('frieze', 'Frieze', 'https://www.frieze.com/', 'exhibitions', 'GB', ['en'], 'editorial'),
    directorySource('hyperallergic', 'Hyperallergic', 'https://hyperallergic.com/', 'politics', 'US', ['en'], 'editorial'),
    directorySource('e-flux', 'e-flux', 'https://www.e-flux.com/', 'institutions', 'US', ['en'], 'editorial'),
    directorySource('contemporary-art-daily', 'Contemporary Art Daily', 'https://www.contemporaryartdaily.com/', 'documentation', 'US', ['en'], 'editorial'),
    directorySource('gagosian', 'Gagosian', 'https://gagosian.com/', 'gallery', 'US', ['en'], 'market'),
    directorySource('artreview', 'ArtReview', 'https://artreview.com/', 'criticism', 'GB', ['en'], 'editorial'),
    directorySource('flash-art', 'Flash Art', 'https://flash---art.com/', 'criticism', 'IT', ['en'], 'editorial'),
    directorySource('art-viewer', 'Art Viewer', 'https://artviewer.org/', 'documentation', 'BE', ['en'], 'editorial'),
    directorySource('ocula', 'Ocula', 'https://ocula.com/', 'market', 'NZ', ['en'], 'market'),
    directorySource('artsy', 'Artsy', 'https://www.artsy.net/', 'market', 'US', ['en'], 'market'),
    directorySource('art-basel', 'Art Basel', 'https://www.artbasel.com/', 'fair', 'CH', ['en'], 'market'),
    directorySource('artnet', 'Artnet', 'https://www.artnet.com/', 'market', 'US', ['en'], 'market'),
    directorySource('texte-zur-kunst', 'Texte zur Kunst', 'https://www.textezurkunst.de/', 'criticism', 'DE', ['de', 'en'], 'editorial'),
    directorySource('david-zwirner', 'David Zwirner', 'https://www.davidzwirner.com/', 'gallery', 'US', ['en'], 'market'),
    directorySource('hauser-wirth', 'Hauser & Wirth', 'https://www.hauserwirth.com/', 'gallery', 'CH', ['en'], 'market'),
    directorySource('pace', 'Pace', 'https://www.pacegallery.com/', 'gallery', 'US', ['en'], 'market'),
    directorySource('white-cube', 'White Cube', 'https://www.whitecube.com/', 'gallery', 'GB', ['en'], 'market'),
    directorySource('artslooker', 'ArtsLooker', 'https://artslooker.com/', 'criticism', 'UA', ['uk', 'en'], 'editorial'),
    directorySource('pinchuk-art-centre', 'PinchukArtCentre', 'https://pinchukartcentre.org/', 'institutions', 'UA', ['uk', 'en'], 'institution'),
    directorySource('izolyatsia', 'IZOLYATSIA', 'https://izolyatsia.org/', 'nonprofit', 'UA', ['uk', 'en'], 'institution'),
    directorySource('ya-gallery', 'Я Галерея', 'https://yagallery.com/', 'gallery', 'UA', ['uk'], 'market'),
  ];

  const sourceCountries = [...new Set([...regions.slice(1), ...sources.map(source => source.country)])];

  return { regions, dimensions, venueTypes, sources, sourceCountries };
})();
