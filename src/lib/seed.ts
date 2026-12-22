// Figures come from the manufacturer page in `source`. null = not verified, and the UI says so.
export type Spec = Record<string, string | null>;
export type SeedBike = { slug: string; brand: string; model: string; year: number; category: string; cc: number | null; hp: number | null; price: number | null; fuel: string; source: string; description: string; spec: Spec };

export const SPEC_LABELS: [string, string][] = [
  ['engine', 'Engine type'], ['power', 'Maximum power'], ['torque', 'Maximum torque'], ['transmission', 'Transmission'],
  ['fuelSystem', 'Fuel system'], ['cooling', 'Cooling'], ['mileage', 'Mileage / range'], ['topSpeed', 'Top speed'],
  ['frontSusp', 'Front suspension'], ['rearSusp', 'Rear suspension'], ['frontBrakes', 'Front brakes'], ['rearBrakes', 'Rear brakes'],
  ['abs', 'ABS'], ['weight', 'Weight'], ['seat', 'Seat height'], ['tank', 'Fuel tank'], ['colors', 'Available colours'],
];

export const CATEGORIES = ['Super Sport', 'Sports', 'Naked', 'Adventure', 'Touring', 'Cruiser', 'Classic', 'Street', 'Off-Road', 'Electric'];
export const BRANDS = ['BMW Motorrad', 'Ducati', 'Kawasaki', 'Yamaha', 'Honda', 'Suzuki', 'KTM', 'Triumph', 'Harley-Davidson', 'Aprilia', 'Royal Enfield', 'MV Agusta'];

const P = 'Petrol';
export const BIKES: SeedBike[] = [
  { slug: 'bmw-s-1000-rr', brand: 'BMW Motorrad', model: 'S 1000 RR', year: 2025, category: 'Super Sport', cc: 999, hp: 210, price: null, fuel: P, source: 'https://www.bmw-motorrad.in/en/models/sport/s1000rr/technicaldata.html',
    description: 'BMW Motorrad’s four-cylinder superbike. Figures are for the Indian market.',
    spec: { engine: 'Inline four-cylinder', power: '210 hp (154 kW) @ 13,750 rpm', torque: '113 Nm @ 11,000 rpm', weight: '197 kg (DIN kerb)', seat: '832 mm', tank: '16.5 L' } },
  { slug: 'ducati-panigale-v4', brand: 'Ducati', model: 'Panigale V4', year: 2027, category: 'Super Sport', cc: 1103, hp: 209, price: null, fuel: P, source: 'https://www.ducati.com/us/en/bikes/panigale/panigale-v4-2027/insights',
    description: 'Ducati’s V4 superbike. Figures are for the US market; other markets list different peak power.',
    spec: { engine: 'V4', power: '209 hp @ 12,750 rpm', torque: '121.3 Nm @ 11,250 rpm', weight: '191 kg (wet, no fuel)', seat: '850 mm', tank: '17 L' } },
  { slug: 'kawasaki-ninja-zx-10r', brand: 'Kawasaki', model: 'Ninja ZX-10R', year: 2026, category: 'Super Sport', cc: 998, hp: 190, price: null, fuel: P, source: 'https://www.kawasaki.com/en-us/motorcycle/ninja/supersport/ninja-zx-10r/2026-ninja-zx-10r',
    description: 'Kawasaki’s litre-class supersport. US-market figures for the ABS version.',
    spec: { engine: 'Inline four, 76.0 × 55.0 mm', power: '190 hp @ 11,500 rpm', torque: '111.9 Nm (82.5 lb-ft) @ 11,300 rpm', cooling: 'Liquid', frontSusp: '43 mm inverted Showa Balance Free Fork', rearSusp: 'Horizontal back-link, Showa BFRC lite', frontBrakes: 'Dual 330 mm discs, Brembo M50 monobloc', rearBrakes: 'Single 220 mm disc', abs: 'Available', weight: '210 kg (463.1 lb curb, ABS)', seat: '825 mm (32.5 in)', tank: '17 L' } },
  { slug: 'suzuki-hayabusa', brand: 'Suzuki', model: 'Hayabusa', year: 2026, category: 'Sports', cc: 1340, hp: 187, price: null, fuel: P, source: 'https://www.globalsuzuki.com/motorcycle/smgs/products/2026hayabusa/',
    description: 'Suzuki’s long-running high-speed sport motorcycle. Power and torque are from Suzuki UK, the rest from Global Suzuki.',
    spec: { engine: 'Inline four-cylinder', power: '187 hp (190 PS) @ 9,700 rpm', torque: '150 Nm @ 7,000 rpm', frontSusp: 'Inverted telescopic, coil spring, oil damped', rearSusp: 'Link type single shock', frontBrakes: 'Twin disc, Brembo Stylema 4-piston', rearBrakes: 'Single disc, Nissin 1-piston', abs: 'Yes', weight: '262 kg (curb)', seat: '800 mm', tank: '20 L' } },
  { slug: 'aprilia-rsv4-factory-1100', brand: 'Aprilia', model: 'RSV4 Factory 1100', year: 2027, category: 'Super Sport', cc: null, hp: 220, price: null, fuel: P, source: 'https://www.aprilia.com/us_EN/models/rsv4/rsv4-factory-1100-4s4v-2027/',
    description: 'Aprilia’s V4 flagship. Weight, seat and tank come from Aprilia’s 2025 US specification sheet.',
    spec: { engine: '65° V4, 4 valves per cylinder', power: '220 hp @ 13,000 rpm', torque: '127 Nm @ 10,800 rpm', frontSusp: 'Öhlins NIX, Smart EC 2.0 electronic, 125 mm', rearSusp: 'Öhlins TTX, electronic, 115 mm', frontBrakes: 'Dual 330 mm discs, Brembo HYPURE', rearBrakes: '220 mm disc, Brembo', weight: '204 kg (449.7 lb wet)', seat: '840 mm (33.07 in)', tank: '18 L (4.76 US gal)' } },
  { slug: 'yamaha-mt-09', brand: 'Yamaha', model: 'MT-09', year: 2027, category: 'Naked', cc: 890, hp: null, price: null, fuel: P, source: 'https://yamahamotorsports.com/models/mt-09/specs',
    description: 'Yamaha’s three-cylinder hyper naked. US-market figures.',
    spec: { engine: 'Inline 3-cylinder DOHC', transmission: '6-speed, assist and slipper clutch', cooling: 'Liquid', weight: '193 kg (425 lb wet)', seat: '825 mm (32.5 in)', tank: '14 L (3.7 US gal)' } },
  { slug: 'mv-agusta-brutale-800-rr', brand: 'MV Agusta', model: 'Brutale 800 RR', year: 2025, category: 'Naked', cc: 798, hp: 140, price: null, fuel: P, source: 'https://www.mvagusta.com/product/brutale/800-rr',
    description: 'MV Agusta’s three-cylinder naked. The source page does not state a model year; confirm it with the dealer.',
    spec: { engine: 'Three-cylinder, 13.3:1 compression', power: '140 hp (103 kW) @ 12,300 rpm', torque: '87 Nm @ 10,250 rpm', weight: '175 kg (dry)', seat: '830 mm', tank: '16.5 L' } },
  { slug: 'ktm-390-duke', brand: 'KTM', model: '390 Duke', year: 2027, category: 'Street', cc: 398.7, hp: 44, price: null, fuel: P, source: 'https://www.ktm.com/en-us/models/naked-bike/2027-ktm-390-duke/technical-specifications.html',
    description: 'KTM’s single-cylinder street bike. The Indian version has a different engine.',
    spec: { engine: '1-cylinder, 4-stroke', power: '44 hp (45 PS)', torque: '39 Nm', transmission: '6-speed', frontSusp: 'WP APEX 43, 150 mm, adjustable', rearSusp: '150 mm travel, rebound and preload adjustable', frontBrakes: '320 mm disc, WP FCR4 four-piston radial', rearBrakes: '240 mm disc, WP RCF4 single-piston', abs: 'Cornering ABS and Supermoto ABS', weight: '165 kg (fully fuelled)', seat: '820 / 800 mm' } },
  { slug: 'honda-crf1100l-africa-twin', brand: 'Honda', model: 'CRF1100L Africa Twin', year: 2026, category: 'Adventure', cc: 1084, hp: 101, price: null, fuel: P, source: 'https://www.honda.co.uk/motorcycles/range/adventure/crf1100l-africa-twin/specifications-and-price.html',
    description: 'Honda’s long-travel adventure motorcycle. UK figures for the manual version.',
    spec: { engine: 'Parallel twin', power: '101 hp (75 kW) @ 7,500 rpm', torque: '112 Nm @ 5,500 rpm', frontSusp: 'Showa 45 mm inverted fork, 230 mm', rearSusp: 'Pro-Link, Showa shock, 220 mm', weight: '231 kg (kerb, manual)', seat: '850 / 870 mm', tank: '18.8 L' } },
  { slug: 'honda-gold-wing-tour', brand: 'Honda', model: 'Gold Wing Tour', year: 2026, category: 'Touring', cc: 1833, hp: null, price: 29700, fuel: P, source: 'https://powersports.honda.com/motorcycle/touring/gold-wing-tour/2026/gold-wing-tour',
    description: 'Honda’s six-cylinder tourer. Price is the US base MSRP before the $775 destination charge.',
    spec: { engine: 'Horizontally opposed six', transmission: '6-speed manual (7-speed DCT version available)', cooling: 'Liquid', frontSusp: 'Double wishbone, 4.3 in travel', rearSusp: 'Pro Arm, Pro-Link single shock, 4.1 in travel', weight: '383 kg (845 lb curb)', seat: '744 mm (29.3 in)', tank: '20.8 L (5.5 US gal)' } },
  { slug: 'harley-davidson-fat-boy', brand: 'Harley-Davidson', model: 'Fat Boy', year: 2027, category: 'Cruiser', cc: 1923, hp: 103, price: null, fuel: P, source: 'https://www.harley-davidson.com/us/en/motorcycles/fat-boy.html',
    description: 'Harley-Davidson’s wide-stance Softail cruiser with the Milwaukee-Eight 117 Custom.',
    spec: { engine: 'Milwaukee-Eight 117 Custom V-twin, 10.3:1', power: '103 hp (77 kW) @ 4,800 rpm', torque: '171 Nm (126 ft-lb)', weight: '315 kg (running order)', seat: '675 mm (unladen)', tank: '18.9 L' } },
  { slug: 'triumph-bonneville-t120', brand: 'Triumph', model: 'Bonneville T120', year: 2025, category: 'Classic', cc: 1200, hp: 79, price: null, fuel: P, source: 'https://www.triumphmotorcycles.com/motorcycles/classic/bonneville-t120/specification',
    description: 'Triumph’s modern classic parallel twin. The source page does not state a model year; confirm it with the dealer.',
    spec: { engine: 'Parallel twin', power: '79 hp @ 6,550 rpm', torque: '105 Nm @ 3,500 rpm', mileage: '4.7 L / 100 km (manufacturer)', frontSusp: '41 mm cartridge forks', rearSusp: 'Twin units, preload adjustable', frontBrakes: 'Twin 310 mm discs, Brembo 2-piston', rearBrakes: 'Single 255 mm disc, Nissin 2-piston', abs: 'Yes', weight: '236 kg (wet)', seat: '790 mm', tank: '14.5 L' } },
  { slug: 'royal-enfield-continental-gt-650', brand: 'Royal Enfield', model: 'Continental GT 650', year: 2025, category: 'Classic', cc: 648, hp: 46.8, price: null, fuel: P, source: 'https://www.royalenfield.com/in/en/motorcycles/continental-gt/',
    description: 'Royal Enfield’s twin-cylinder café racer. Indian-market figures; the source page does not state a model year.',
    spec: { engine: 'Parallel twin', power: '46.8 hp (34.9 kW) @ 7,150 rpm', torque: '52.3 Nm @ 5,150 rpm', transmission: '6-speed', mileage: '27 km/l (manufacturer average)', frontSusp: '41 mm telescopic forks', rearSusp: 'Twin gas-charged shocks, adjustable preload', frontBrakes: '320 mm disc', rearBrakes: '240 mm disc', abs: 'Yes', weight: '214 kg (kerb)', seat: '804 mm', tank: '12.5 L' } },
  { slug: 'kawasaki-ninja-e-1', brand: 'Kawasaki', model: 'Ninja e-1 ABS', year: 2027, category: 'Electric', cc: null, hp: 12, price: 7899, fuel: 'Electric', source: 'https://www.kawasaki.com/en-us/motorcycle/ninja/sport/ninja-e-1/2027-ninja-e-1-abs',
    description: 'Kawasaki’s battery-electric sport bike with two removable packs. Price is the US base MSRP before the $650 destination charge.',
    spec: { engine: 'Electric motor, two 50.4 V / 30 Ah removable batteries', power: '12 hp (9.0 kW) max, 2,600–4,000 rpm', mileage: '72 km range (WMTC); about 41 mi US Road mode', abs: 'Yes', weight: '140 kg (with batteries)', seat: '785 mm' } },
  { slug: 'kawasaki-kx450', brand: 'Kawasaki', model: 'KX450', year: 2026, category: 'Off-Road', cc: 449, hp: null, price: 10599, fuel: P, source: 'https://www.kawasaki.com/en-us/motorcycle/kx/full-size-mx/kx-450f/2026-kx450',
    description: 'Kawasaki’s motocross racer for closed courses. Price is the US base MSRP before the $650 destination charge.',
    spec: { engine: 'Single-cylinder, 4-stroke, DOHC', transmission: '5-speed', fuelSystem: '44 mm Keihin throttle body', cooling: 'Liquid', frontSusp: '49 mm Showa inverted coil-spring fork, 12.0 in travel', rearSusp: 'Uni-Trak, gas-charged shock, 12.1 in travel', frontBrakes: '270 mm disc, dual-piston caliper', rearBrakes: '240 mm disc, single-piston caliper', weight: '113 kg (248.2 lb with fuel)', seat: '960 mm (37.8 in)', tank: '6.2 L (1.64 US gal)' } },
];