/* Wallaya Residence — masterplan data for design3.
 *
 * AVAILABILITY: edit the two lists below. Any residence not listed is shown as Available.
 * The lists currently hold EXAMPLE data for the design; replace them with the sales team's list before launch.
 */
window.WALLAYA_AVAILABILITY = {
  EXAMPLE_DATA: true,
  reserved: [
    'B107', 'B108', 'B116', 'B117', 'C106', 'C105', 'B206', 'B207', 'B215', 'B216', 'C204', 'C205',
    'B306', 'B305', 'B314', 'B315', 'C303', 'C304', 'A308', 'A307', 'B405', 'B404', 'B413', 'B414',
    'C411', 'C402', 'C403', 'A407', 'A406', 'B504', 'B503', 'B521', 'B512', 'B513', 'C510', 'C511',
    'C501', 'C502', 'A506', 'A505', 'B603', 'B602', 'B621', 'B620', 'B611', 'B612', 'C610', 'C601',
    'A605', 'A604', 'B702', 'B701', 'B720', 'B710', 'B711', 'C709', 'A703', 'A704'
  ],
  sold: [
    'B101', 'B119', 'B118', 'B109', 'B110', 'C109', 'C108', 'C107', 'B219', 'B218', 'B208', 'B209',
    'B217', 'C208', 'C207', 'C206', 'A202', 'A201', 'B318', 'B307', 'B308', 'B309', 'B316', 'B317',
    'C307', 'C306', 'C305', 'A310', 'A309', 'A301', 'B406', 'B407', 'B408', 'B415', 'B416', 'B417',
    'C406', 'C404', 'C405', 'A409', 'A408', 'B506', 'B505', 'B507', 'B514', 'B515', 'B516', 'C503',
    'C504', 'C505', 'A509', 'A508', 'A507', 'B606', 'B605', 'B604', 'B613', 'B614', 'B615', 'C611',
    'C602', 'C603', 'C604', 'A608', 'A607', 'A606', 'B705', 'B704', 'B703', 'B712', 'B713', 'B714',
    'C710', 'C701', 'C702', 'C703', 'A707', 'A706', 'A705'
  ]
};

/* Residence types: typical size and starting price (price list 27 Nov 2026, leasehold). */
window.WALLAYA_TYPES = {
  studio: { name: 'Studio', size: 36, price: '฿4.5M', tab: 'studio' },
  one: { name: 'One bedroom', size: 54, price: '฿6.75M', tab: '1bed' },
  two: { name: 'Two bedrooms', size: 90, price: '฿11.25M', tab: '2bed' },
  three: { name: 'Three bedrooms', size: 94, price: '฿11.75M', tab: '3bed' }
};

/* Unit outlines on the floor-plan images (2296 x 1623 px space), floor 1 numbering for B and C,
 * floor 3 numbering for A. Floors 4–6 repeat floor 3; floor 2 has A201–A204; floor 7 has one unit
 * fewer per building and is renumbered. Types are read from the plan colours. */
window.WALLAYA_UNITS = (() => {
  const BC = [
    ['B106','two',635,700,785,815],['B105','studio',785,700,845,815],['B104','one',845,700,935,815],['B103','studio',935,700,995,815],['B102','one',995,700,1085,815],['B101','studio',1085,700,1145,815],
    ['B121','studio',1235,700,1295,815],['B120','one',1295,700,1390,815],['B119','studio',1390,700,1450,815],['B118','one',1450,700,1540,815],
    ['B107','two',635,842,785,960],['B108','studio',785,842,845,960],['B109','one',845,842,935,960],['B110','studio',935,842,995,960],['B111','one',995,842,1085,960],['B112','studio',1085,842,1145,960],
    ['B113','one',1145,842,1235,960],['B114','studio',1235,842,1295,960],['B115','one',1295,842,1390,960],['B116','studio',1390,842,1450,960],['B117','one',1450,842,1540,960],
    ['C110','three',205,705,360,840],['C111','three',360,705,515,835],['C109','two',215,850,370,975],['C108','one',230,975,385,1050],['C107','studio',235,1050,385,1105],['C106','one',245,1105,395,1200],
    ['C101','studio',395,905,530,955],['C102','one',400,955,540,1030],['C103','studio',410,1030,550,1105],['C104','one',420,1105,560,1160],['C105','studio',430,1160,570,1210]
  ];
  const A = [
    ['A311','three',1637,700,1788,823],['A310','three',1788,700,1943,823],['A312','studio',1637,823,1788,875],['A309','studio',1788,823,1943,875],
    ['A308','one',1804,875,1943,946],['A307','one',1804,946,1943,1028],['A306','studio',1804,1028,1943,1085],['A305','two',1804,1085,1943,1208],
    ['A301','one',1637,946,1788,1028],['A302','studio',1637,1028,1788,1085],['A303','one',1637,1085,1788,1142],['A304','one',1637,1142,1788,1208]
  ];
  const pad = n => String(n).padStart(2, '0');
  const all = [];
  for (let f = 1; f <= 7; f++) {
    BC.forEach(u => {
      let n = parseInt(u[0].slice(2), 10);
      if (f === 7) { if (n === 1) return; n -= 1; }
      all.push({ id: u[0][0] + f + pad(n), type: u[1], building: u[0][0], floor: f, box: u.slice(2) });
    });
    if (f === 2) {
      const m = { A311: 'A203', A310: 'A202', A312: 'A204', A309: 'A201' };
      A.forEach(u => { if (m[u[0]]) all.push({ id: m[u[0]], type: u[1], building: 'A', floor: 2, box: u.slice(2) }); });
    } else if (f >= 3) {
      A.forEach(u => {
        if (f === 7 && u[0] === 'A312') return;
        all.push({ id: 'A' + f + u[0].slice(2), type: u[1], building: 'A', floor: f, box: u.slice(2) });
      });
    }
  }
  return all;
})();
