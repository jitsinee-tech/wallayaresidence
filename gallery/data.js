// Shared image data for the three gallery designs.
(function () {
  var P = 'Show unit photo', R = 'Render', F = 'Floor plan';
  var items = {
    balcony:   { src: 'img/balcony.jpg', title: 'Opening to the garden', cat: 'Interiors', kind: P, note: 'Full-height glass doors open the bedroom onto a planted balcony.' },
    pool:      { src: 'img/pool.jpg', title: 'The 32-metre pool', cat: 'Outdoors', kind: R, note: 'A 32 × 10 m pool with sun loungers, framed by tropical planting.' },
    bedroom:   { src: 'img/bedroom.jpg', title: 'Rest in soft light', cat: 'Interiors', kind: P, note: 'Daylight from the balcony door falls across warm, layered textiles.' },
    aerial:    { src: 'img/aerial.jpg', title: 'From above', cat: 'Aerial', kind: R, note: 'The pool, sun terrace and gardens at the heart of the three buildings.' },
    living:    { src: 'img/living.jpg', title: 'Kitchen to living', cat: 'Interiors', kind: P, note: 'An open kitchen flows straight into the living space.' },
    deck:      { src: 'img/deck.jpg', title: 'Late sun on the deck', cat: 'Outdoors', kind: R, note: 'Timber decking and the pool edge catch the last light of the day.' },
    terrace:   { src: 'img/terrace.jpg', title: 'A table under cover', cat: 'Interiors', kind: P, note: 'A covered terrace for long lunches, open to the greenery.' },
    gardens:   { src: 'img/gardens.jpg', title: 'Across the gardens', cat: 'Outdoors', kind: R, note: 'Decorative tropical shrubs and trees wrap the complex.' },
    studio:    { src: 'img/studio.jpg', title: 'The studio · 36 m²', cat: 'Interiors', kind: R, note: 'An ergonomic open-plan home with a private balcony.' },
    kidspool:  { src: 'img/kids-pool.jpg', title: "The children's pool", cat: 'Aerial', kind: R, note: 'A 12 × 8 m pool at a safe depth, with loungers alongside for parents.' },
    twobed:    { src: 'img/2bed.jpg', title: 'Two-bedroom living', cat: 'Interiors', kind: R, note: 'Spacious 90 m² homes made for comfortable family living.' },
    loungers:  { src: 'img/loungers.jpg', title: 'Loungers by the water', cat: 'Outdoors', kind: R, note: 'Sun loungers line the pool deck.' },
    threebed:  { src: 'img/3bed.jpg', title: 'Three-bedroom dining', cat: 'Interiors', kind: R, note: 'Room for large families and close-knit groups, in 94 m².' },
    balconies: { src: 'img/balconies.jpg', title: 'Balconies over the pool', cat: 'Outdoors', kind: R, note: 'Every residence opens to a private balcony.' },
    onebed:    { src: 'img/1bed.jpg', title: 'One-bedroom suite', cat: 'Interiors', kind: R, note: 'A separate bedroom opening onto the balcony.' },
    buildings: { src: 'img/buildings.jpg', title: 'Three buildings, one garden', cat: 'Outdoors', kind: R, note: 'Three seven-storey buildings around a shared garden.' },
    sales:     { src: 'img/sales-gallery.jpg', title: 'The sales gallery', cat: 'Outdoors', kind: P, note: 'Visit the furnished show unit under the shade trees in Nai Harn.' },
    plan2:     { src: 'img/plan-2bed.jpg', title: '2 Bedrooms · 90 m²', cat: 'Floor plans', kind: F, fit: 'contain', note: 'Illustrative 3D floor plan.' },
    plan3:     { src: 'img/plan-3bed.jpg', title: '3 Bedrooms · 94 m²', cat: 'Floor plans', kind: F, fit: 'contain', note: 'Illustrative 3D floor plan.' }
  };
  function pick(ids) { return ids.map(function (id) { return items[id]; }); }
  window.WR = {
    bento: pick(['balcony', 'pool', 'bedroom', 'aerial', 'living', 'deck', 'terrace', 'gardens', 'studio', 'kidspool', 'twobed', 'loungers', 'threebed', 'balconies', 'onebed', 'buildings', 'sales', 'plan2', 'plan3']),
    cinematic: pick(['pool', 'balcony', 'deck', 'bedroom', 'aerial', 'living', 'gardens', 'terrace', 'kidspool', 'twobed', 'loungers', 'threebed', 'balconies', 'studio', 'sales']),
    index: pick(['balcony', 'pool', 'bedroom', 'deck', 'living', 'aerial', 'terrace', 'gardens', 'twobed', 'kidspool', 'threebed', 'sales']),
    pad: function (v) { return v < 10 ? '0' + v : '' + v; },
    icon: {
      prev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
      next: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
      close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
      expand: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
      pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
      play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>'
    }
  };
})();
