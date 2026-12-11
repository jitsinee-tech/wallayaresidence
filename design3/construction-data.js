/* Wallaya Residence — construction updates for design3.
 *
 * Photos: one aerial shot per month from the site team's Drive folder "Update Construction WLY"
 * (subfolder "Wallaya Residence Nai Harn" in each month), resized to 2000px and saved in assets/img/construction/.
 * Each month has 5 photos: 2026-MM.jpg (overview, 2000px) and 2026-MM-2.jpg … -5.jpg (1600px).
 * To add a month: drop its photos in that folder with the same names and raise HAS_PHOTO.
 * The section shows only the last SHOW months (3) plus the month after them as "next".
 *
 * Each month's `text` comes from NOTES below (written from the photos) — ask the site team for the real figures
 * and a line on what was built that month.
 */
(() => {
  const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // Date each month's aerial photo was taken (from the photo file names); '' where the file name has no date.
  const TAKEN = ['29 January 2026', '2 March 2026', '29 March 2026', '28 April 2026', '', '29 June 2026', '31 July 2026', '31 August 2026', '30 September 2026', '2 November 2026', '30 November 2026', ''];
  // What the aerial photos show each month. Written from the photos only (not from site reports):
  // ask the site team to check them before launch.
  const NOTES = [
    'Site cleared and fenced, with precast piles stacked ready to drive. Foundation work has started at the far end.',
    'Foundations and retaining walls are taking shape on the first block, and more piles are stacked for the next ones.',
    'The first block\u2019s lower-level slab is poured and its outer walls are going up. The rest of the site is levelled.',
    'Walls and columns are rising on the first block while the next area is prepared for foundations.',
    'The first block\u2019s lower floor is taking shape. A long trench is dug for the second block and its first pile caps are cast.',
    'Pile caps and ground beams are cast along the second block. Starter bars for the columns are in place on the first block.',
    'Retaining walls are complete around the first block, with columns rising and steel laid across its lower floor.',
    'The first slab is poured on the second block, with a concrete pump on site. New pile caps are started for the next block.',
    'A large slab is finished on the second block, and formwork for the floor above is set on part of the first block.',
    'Floor formwork is going up over the first block and walls are starting on the second. Excavation begins for the third block.',
    'Ground-floor columns and walls are rising across the first two blocks, while the third block\u2019s foundations are dug.'
  ];
  const HAS_PHOTO = 11; // January–November 2026 have photos; December's folder is still empty

  const SHOW = 3; // the section shows the last 3 months with photos, plus the next month

  const month = k => {
    const mm = String(k + 1).padStart(2, '0');
    const name = NAMES[k];
    return {
      label: name.slice(0, 3),
      date: `${name} 2026`,
      title: `The site in ${name}`,
      text: NOTES[k] + (TAKEN[k] ? ` Photos taken on ${TAKEN[k]}.` : ''),
      // first photo is the overview; 2–5 are more aerial shots from the same visit
      photos: ['', '-2', '-3', '-4', '-5'].map(n => `../assets/img/construction/2026-${mm}${n}.jpg`),
      alt: `Aerial view of the Wallaya Residence construction site, ${name} 2026`
    };
  };
  const past = [];
  for (let k = Math.max(0, HAS_PHOTO - SHOW); k < HAS_PHOTO; k++) past.push(month(k));
  // The month after the latest photos (rolls over to January next year)
  const nk = HAS_PHOTO % 12, ny = 2026 + Math.floor(HAS_PHOTO / 12);
  const next = {
    next: true,
    label: NAMES[nk].slice(0, 3),
    date: `${NAMES[nk]} ${ny}`,
    title: 'Coming soon',
    text: `The ${NAMES[nk]} update is coming soon. New aerial photos go up a few days after the end-of-month site visit. Leave your details and we will send them to you.`,
    visit: `${NAMES[nk]} photos after the end-of-month site visit`,
    photos: [],
    alt: ''
  };

  window.WALLAYA_BUILD = { now: past.length, months: past.concat(next) };
})();
