export type EngineId =
  | 'wankel'
  | 'four_stroke'
  | 'two_stroke'
  | 'boxer'
  | 'radial'
  | 'inline_4'
  | 'v_twin'
  | 'flat_four'
  | 'v6'
  | 'v8';

export type StrokePhase = 'intake' | 'compression' | 'power' | 'exhaust';

export interface EnginePhaseGuide {
  phase: StrokePhase;
  label: string;
  angleDeg: number;
  headline: string;
  explanation: string;
}

export interface EngineSpec {
  id: EngineId;
  name: string;
  shortName: string;
  subtitle: string;
  cycleDegrees: number;
  idleRpm: number;
  redlineRpm: number;
  maxRpm: number;
  displacementLabel: string;
  firingIntervalLabel: string;
  keyTakeaway: string;
  phases: EnginePhaseGuide[];
  highlights: { label: string; value: string }[];
}

export const ENGINE_CATALOG: EngineSpec[] = [
  {
    id: 'wankel',
    name: 'Wankel Rotary Engine',
    shortName: 'Wankel Rotary',
    subtitle: 'Epitrochoid housing with eccentric triangular rotor',
    cycleDegrees: 1080,
    idleRpm: 950,
    redlineRpm: 8000,
    maxRpm: 9000,
    displacementLabel: '654 cc × 1 rotor',
    firingIntervalLabel: 'Every 360° shaft',
    keyTakeaway:
      'Instead of pistons slamming up and down, a single triangular rotor orbits eccentrically inside a peanut-shaped housing—forming three sealed chambers that run intake, compression, ignition, and exhaust simultaneously.',
    phases: [
      {
        phase: 'intake',
        label: 'Intake',
        angleDeg: 140,
        headline: 'Chamber 1 expands past the intake port',
        explanation:
          'As the rotor apex sweeps clockwise past the top-left intake port, the pocket volume grows rapidly and draws in fresh fuel-air mist.',
      },
      {
        phase: 'compression',
        label: 'Compression',
        angleDeg: 310,
        headline: 'Pinched waist squeezes the charge',
        explanation:
          'Moving toward the pinched right waist forces the trapped mixture into a tight crescent pocket, raising pressure and temperature.',
      },
      {
        phase: 'power',
        label: 'Power',
        angleDeg: 380,
        headline: 'Twin spark plugs ignite the mixture',
        explanation:
          'Leading and trailing spark plugs fire at the right waist. Expanding gases push on the rotor flank, spinning the eccentric shaft at 3× rotor speed.',
      },
      {
        phase: 'exhaust',
        label: 'Exhaust Out',
        angleDeg: 620,
        headline: 'Burnt gas sweeps out the exhaust port',
        explanation:
          'No camshafts or poppet valves needed—the rotor apex itself uncovers the lower-left exhaust port so burnt gases exit cleanly.',
      },
    ],
    highlights: [
      { label: 'Moving Parts', value: '2 primary (rotor + shaft)' },
      { label: 'Shaft Ratio', value: '3 shaft revs per rotor rev' },
      { label: 'Valvetrain', value: 'Valveless peripheral ports' },
    ],
  },
  {
    id: 'four_stroke',
    name: '4-Stroke Inline Piston',
    shortName: '4-Stroke',
    subtitle: 'Classic Otto cycle with camshaft-driven poppet valves',
    cycleDegrees: 720,
    idleRpm: 800,
    redlineRpm: 6800,
    maxRpm: 7500,
    displacementLabel: '500 cc × 1 cyl',
    firingIntervalLabel: 'Every 720° crank',
    keyTakeaway:
      'The workhorse of modern cars: a piston makes four distinct strokes across two crankshaft revolutions, coordinated by a 2:1 timing camshaft that opens intake and exhaust valves at exact angles.',
    phases: [
      {
        phase: 'intake',
        label: 'Intake',
        angleDeg: 90,
        headline: 'Intake valve opens as piston drops',
        explanation:
          'The intake cam lobe pushes the left valve open while the descending piston creates suction, pulling atomized fuel and air into the cylinder.',
      },
      {
        phase: 'compression',
        label: 'Compression',
        angleDeg: 270,
        headline: 'Both valves seal shut for compression',
        explanation:
          'With intake and exhaust valves tightly seated, the rising piston squeezes the mixture roughly 10:1 into the combustion dome.',
      },
      {
        phase: 'power',
        label: 'Power',
        angleDeg: 400,
        headline: 'Spark ignition drives the power stroke',
        explanation:
          'Just before top dead center, the spark plug fires. Rapidly expanding gas slams the piston downward, turning the crankshaft.',
      },
      {
        phase: 'exhaust',
        label: 'Exhaust',
        angleDeg: 630,
        headline: 'Exhaust valve lifts to clear the cylinder',
        explanation:
          'The exhaust cam lobe opens the right valve as the piston rises one more time, sweeping spent gases out the exhaust runner.',
      },
    ],
    highlights: [
      { label: 'Cycle Length', value: '720° (2 crank revs)' },
      { label: 'Cam Gear Ratio', value: '0.5× crankshaft speed' },
      { label: 'Thermal Control', value: 'Dedicated oil & water jacket' },
    ],
  },
  {
    id: 'two_stroke',
    name: '2-Stroke Scavenged Cylinder',
    shortName: '2-Stroke',
    subtitle: 'Crankcase compression with piston-ported scavenging',
    cycleDegrees: 360,
    idleRpm: 1200,
    redlineRpm: 9500,
    maxRpm: 10500,
    displacementLabel: '250 cc × 1 cyl',
    firingIntervalLabel: 'Every 360° crank',
    keyTakeaway:
      'A 2-stroke delivers a power stroke on every single revolution by using both sides of the piston—burning fuel above while pressurizing the next fresh charge inside the crankcase below.',
    phases: [
      {
        phase: 'power',
        label: 'Power',
        angleDeg: 60,
        headline: 'Ignition pushes piston down & pressurizes crankcase',
        explanation:
          'Burning gas drives the piston downward while the piston’s underside seals the reed valve and squeezes fresh air-fuel mixture waiting in the crankcase.',
      },
      {
        phase: 'exhaust',
        label: 'Exhaust & Scavenge',
        angleDeg: 175,
        headline: 'Transfer port rushes fresh charge in',
        explanation:
          'Near bottom dead center, the piston uncovers the exhaust port first, then the side transfer port—fresh crankcase charge sweeps spent exhaust out.',
      },
      {
        phase: 'intake',
        label: 'Crankcase Intake',
        angleDeg: 255,
        headline: 'Rising piston pulls fresh mixture under itself',
        explanation:
          'As the piston climbs back up, vacuum opens the lower reed valve, drawing new fuel-oil-air mist into the crankcase while sealing the upper ports.',
      },
      {
        phase: 'compression',
        label: 'Compression',
        angleDeg: 320,
        headline: 'Upper cylinder seals for ignition',
        explanation:
          'Once the piston skirt covers both exhaust and transfer ports, the upper charge compresses sharply right before spark at top dead center.',
      },
    ],
    highlights: [
      { label: 'Cycle Length', value: '360° (1 crank rev)' },
      { label: 'Power Density', value: 'Fires 2× as often as 4-stroke' },
      { label: 'Lubrication', value: 'Premixed oil mist in crankcase' },
    ],
  },
  {
    id: 'boxer',
    name: 'Flat-Twin Boxer Engine',
    shortName: 'Flat-Twin',
    subtitle: '180° opposed pistons canceling primary vibration',
    cycleDegrees: 720,
    idleRpm: 850,
    redlineRpm: 7200,
    maxRpm: 8000,
    displacementLabel: '1,200 cc × 2 cyl',
    firingIntervalLabel: 'Every 360° crank',
    keyTakeaway:
      'Opposed cylinders share a crank layout where both pistons punch outward and inward like a boxer’s gloves—naturally canceling reciprocating inertia for silky balance and a low center of gravity.',
    phases: [
      {
        phase: 'intake',
        label: 'Right Power / Left Intake',
        angleDeg: 60,
        headline: 'Right cylinder fires while left draws air-fuel',
        explanation:
          'Both pistons move away from the centerline simultaneously, keeping lateral shaking forces balanced as the right cylinder delivers torque.',
      },
      {
        phase: 'compression',
        label: 'Left Compress / Right Exhaust',
        angleDeg: 240,
        headline: 'Mirror pistons converge toward the crank',
        explanation:
          'Both pistons travel inward together: the left cylinder compresses a fresh charge while the right cylinder pushes out exhaust.',
      },
      {
        phase: 'power',
        label: 'Left Power / Right Intake',
        angleDeg: 420,
        headline: 'Left cylinder fires 360° after the right',
        explanation:
          'Now the left spark plug fires, pushing both pistons outward in perfect mechanical symmetry for an even firing cadence.',
      },
      {
        phase: 'exhaust',
        label: 'Left Exhaust / Right Compress',
        angleDeg: 600,
        headline: 'Right charge compresses for the next cycle',
        explanation:
          'Both pistons return toward the crankshaft centerline as the left cylinder clears exhaust and the right prepares for ignition.',
      },
    ],
    highlights: [
      { label: 'Cylinder Bank', value: '180° horizontally opposed' },
      { label: 'Primary Balance', value: 'Self-canceling piston inertia' },
      { label: 'Packaging', value: 'Ultra-low center of gravity' },
    ],
  },
  {
    id: 'radial',
    name: '5-Cylinder Radial Engine',
    shortName: '5-Cyl Radial',
    subtitle: 'Master-and-link rods firing in 1-3-5-2-4 star sequence',
    cycleDegrees: 720,
    idleRpm: 650,
    redlineRpm: 2800,
    maxRpm: 3200,
    displacementLabel: '4,500 cc × 5 cyl',
    firingIntervalLabel: 'Every 144° crank',
    keyTakeaway:
      'Built for classic aircraft: five air-cooled cylinders radiate from one short, ultra-strong crankshaft throw. An odd cylinder count lets every second cylinder fire around the star in 1-3-5-2-4 order.',
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 35,
        headline: 'Master cylinder #1 initiates the star sequence',
        explanation:
          'Cylinder #1 (top) carries the master connecting rod, driving the single crank throw while four link rods articulate around its hub.',
      },
      {
        phase: 'compression',
        label: 'Cyl 3 Fires (144°)',
        angleDeg: 170,
        headline: 'Firing skips to Cylinder #3 at 144°',
        explanation:
          'Because a 4-stroke fires every 720°, 5 cylinders produce an even power pulse every 144° by skipping every other cylinder.',
      },
      {
        phase: 'intake',
        label: 'Cyl 5 Fires (288°)',
        angleDeg: 315,
        headline: 'Cylinder #5 delivers smooth torque pulse',
        explanation:
          'The firing wave hops to Cylinder #5 on the upper-left, keeping rotational torque continuous without a heavy flywheel.',
      },
      {
        phase: 'exhaust',
        label: 'Cyl 2 & 4 Follow',
        angleDeg: 465,
        headline: 'Cylinders #2 and #4 complete 1-3-5-2-4',
        explanation:
          'Cylinder #2 fires at 432° and Cylinder #4 fires at 576°, completing two crank revolutions and restarting seamlessly at #1.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 3 - 5 - 2 - 4' },
      { label: 'Crankshaft', value: 'Single shared crank throw' },
      { label: 'Cooling', value: 'Full 360° airflow exposure' },
    ],
  },
  {
    id: 'inline_4',
    name: 'Inline-4 DOHC Engine',
    shortName: 'Inline-4',
    subtitle: 'Four-cylinder 1-3-4-2 cadence with timing belt & flywheel',
    cycleDegrees: 720,
    idleRpm: 750,
    redlineRpm: 7200,
    maxRpm: 8200,
    displacementLabel: '2,000 cc × 4 cyl',
    firingIntervalLabel: 'Every 180° crank',
    keyTakeaway:
      'The most common car engine on Earth: four cylinders stand in one block on a flat-plane crankshaft. Every 180° a different cylinder fires in 1-3-4-2 order so intake, compression, power, and exhaust happen simultaneously.',
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Power (0°)',
        angleDeg: 45,
        headline: 'Cyl #1 fires while #2, #3, #4 run the other 3 strokes',
        explanation:
          'On a flat-plane crank, outer pistons #1 & #4 rise while inner pistons #2 & #3 fall—delivering one power stroke per 180° turn.',
      },
      {
        phase: 'compression',
        label: 'Cyl 3 Fires (180°)',
        angleDeg: 225,
        headline: 'Firing jumps to Cylinder #3 at 180°',
        explanation:
          'By firing 1-3-4-2 instead of 1-2-3-4, combustion loads stay evenly spaced down the crankshaft and timing belt.',
      },
      {
        phase: 'intake',
        label: 'Cyl 4 Fires (360°)',
        angleDeg: 405,
        headline: 'Cylinder #4 fires at the second crank turn',
        explanation:
          'Notice #1 is now drawing fresh air-fuel through its intake runner while #4 drives the flywheel cleanly.',
      },
      {
        phase: 'exhaust',
        label: 'Cyl 2 Fires (540°)',
        angleDeg: 585,
        headline: 'Cylinder #2 fires as #1 & #4 sweep exhaust out',
        explanation:
          'Spent gases from every cylinder merge into the exhaust header on the back/side of the block, maintaining steady scavenging.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 3 - 4 - 2' },
      { label: 'Crankshaft', value: 'Flat-plane 180° throws' },
      { label: 'Valve Drive', value: '2:1 toothed timing belt' },
    ],
  },
  {
    id: 'v_twin',
    name: '45° V-Twin Engine',
    shortName: 'V-Twin',
    subtitle: 'Shared crankpin V-cylinders with signature uneven cadence',
    cycleDegrees: 720,
    idleRpm: 950,
    redlineRpm: 5800,
    maxRpm: 6500,
    displacementLabel: '1,200 cc × 2 cyl',
    firingIntervalLabel: '315° / 405° uneven',
    keyTakeaway:
      'Used in classic cruisers and motorcycles: two air-cooled cylinders sit in a 45° V sharing a single crankpin. That shared throw produces the famous uneven firing beat—315° then 405° between sparks.',
    phases: [
      {
        phase: 'power',
        label: 'Rear Fires (0°)',
        angleDeg: 40,
        headline: 'Cylinder #1 fires on the left/rear bank',
        explanation:
          'Both rods ride side-by-side on one crankpin inside a compact crankcase, sending exhaust out the swept header pipe.',
      },
      {
        phase: 'compression',
        label: 'Front Compresses',
        angleDeg: 260,
        headline: 'Central throttle feeds fuel-air down the V',
        explanation:
          'Between the two V-banks sits a single intake tract feeding both cylinders while the front cylinder squeezes toward ignition.',
      },
      {
        phase: 'intake',
        label: 'Front Fires (315°)',
        angleDeg: 350,
        headline: 'Cylinder #2 fires just 315° later',
        explanation:
          'Because the crankpin reaches Cylinder #2’s top dead center 45° earlier than a full turn, the second bang follows closely.',
      },
      {
        phase: 'exhaust',
        label: '405° Gap & Exhaust',
        angleDeg: 560,
        headline: 'Longer 405° pause creates classic V-Twin lope',
        explanation:
          'After both cylinders fire close together, a 405° coasting gap follows—giving 45° V-twins their iconic rhythmic pulse.',
      },
    ],
    highlights: [
      { label: 'Bank Angle', value: '45° air-cooled V' },
      { label: 'Firing Rhythm', value: '315° / 405° asymmetric' },
      { label: 'Crankpin', value: 'Single shared knife-and-fork throw' },
    ],
  },
  {
    id: 'flat_four',
    name: 'Flat-Four Boxer Engine',
    shortName: 'Flat-Four',
    subtitle: 'Four horizontally opposed cylinders in 1-3-2-4 balance',
    cycleDegrees: 720,
    idleRpm: 750,
    redlineRpm: 6800,
    maxRpm: 7600,
    displacementLabel: '2,500 cc × 4 cyl',
    firingIntervalLabel: 'Every 180° crank',
    keyTakeaway:
      'Found in sports coupes and rallies: two pairs of 180° opposed pistons sit low on either side of a central crank, firing 1-3-2-4 every 180° with zero rocking couple and a super-low center of gravity.',
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 45,
        headline: 'Upper-right cylinder #1 fires outward',
        explanation:
          'Opposite pairs punch in and out symmetrically while front and rear banks stagger 180° to smooth torque delivery.',
      },
      {
        phase: 'compression',
        label: 'Cyl 3 Fires (180°)',
        angleDeg: 225,
        headline: 'Lower-right cylinder #3 delivers next impulse',
        explanation:
          'Unequal-length exhaust headers joining left and right banks create the signature deep flat-four burble.',
      },
      {
        phase: 'intake',
        label: 'Cyl 2 Fires (360°)',
        angleDeg: 405,
        headline: 'Upper-left cylinder #2 fires at 360°',
        explanation:
          'As left and right banks alternate, lateral shaking forces cancel inside the rigid split crankcase.',
      },
      {
        phase: 'exhaust',
        label: 'Cyl 4 Fires (540°)',
        angleDeg: 585,
        headline: 'Lower-left cylinder #4 finishes 1-3-2-4',
        explanation:
          'Twin dual exhaust headers route burnt gas cleanly away from both low-slung cylinder heads.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 3 - 2 - 4' },
      { label: 'Bank Angle', value: '180° flat opposed (4 cyl)' },
      { label: 'Inertia', value: 'Balanced primary & secondary forces' },
    ],
  },
  {
    id: 'v6',
    name: '60° V6 DOHC Engine',
    shortName: '60° V6',
    subtitle: 'Six cylinders in two 60° banks firing every 120°',
    cycleDegrees: 720,
    idleRpm: 700,
    redlineRpm: 6800,
    maxRpm: 7600,
    displacementLabel: '3,000 cc × 6 cyl',
    firingIntervalLabel: 'Every 120° crank',
    keyTakeaway:
      'Compact enough for tight engine bays yet silky smooth: two three-cylinder banks set at 60° match the 120° firing interval evenly, feeding a central intake plenum and twin side exhaust manifolds.',
    phases: [
      {
        phase: 'power',
        label: 'Bank L Fires (0°)',
        angleDeg: 35,
        headline: 'Even 120° firing cadence begins on Left #1',
        explanation:
          'With 6 cylinders across 720°, a combustion pulse hits the crankshaft every 120°—overlapping power strokes for smooth refinement.',
      },
      {
        phase: 'compression',
        label: 'Bank R Fires (120°)',
        angleDeg: 155,
        headline: 'Right bank cylinder #2 fires 120° later',
        explanation:
          'A 60° V angle naturally complements a 6-cylinder crank throw geometry without needing split crankpins.',
      },
      {
        phase: 'intake',
        label: 'Plenum Feed (360°)',
        angleDeg: 380,
        headline: 'Central plenum splits cool air-fuel to both banks',
        explanation:
          'The intake manifold nests inside the 60° valley while hot exhaust headers exit outward from each cylinder head.',
      },
      {
        phase: 'exhaust',
        label: 'Twin Exhaust (540°)',
        angleDeg: 580,
        headline: 'Left & right headers clear alternating banks',
        explanation:
          'Three cylinders feed each side exhaust collector evenly every 240°, giving V6 engines their clean singing exhaust note.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 2 - 3 - 4 - 5 - 6' },
      { label: 'V-Angle', value: '60° even-fire geometry' },
      { label: 'Power Overlap', value: 'Fires every 120° crank' },
    ],
  },
  {
    id: 'v8',
    name: '90° Cross-Plane V8 Engine',
    shortName: '90° V8',
    subtitle: 'Eight cylinders firing every 90° in 1-8-4-3-6-5-7-2 order',
    cycleDegrees: 720,
    idleRpm: 650,
    redlineRpm: 6400,
    maxRpm: 7200,
    displacementLabel: '5,000 cc × 8 cyl',
    firingIntervalLabel: 'Every 90° crank',
    keyTakeaway:
      'Iconic muscle-car power: eight cylinders arranged in a 90° V drive a cross-plane crankshaft whose pins sit 90° apart. One cylinder fires every quarter-turn—giving continuous torque and the classic V8 rumble.',
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 35,
        headline: 'Continuous power overlap every 90° turn',
        explanation:
          'Before one 180° power stroke finishes, the next cylinder is already igniting—two cylinders push the crank together at all times.',
      },
      {
        phase: 'compression',
        label: 'Cross-Plane (180°)',
        angleDeg: 205,
        headline: '90° crank throws cancel secondary vibration',
        explanation:
          'Cross-plane throws sit at 0°, 90°, 270°, 180°—producing smooth primary and secondary balance with heavy crank counterweights.',
      },
      {
        phase: 'intake',
        label: 'Center Valley (360°)',
        angleDeg: 390,
        headline: 'Central valley plenum feeds all 8 intake ports',
        explanation:
          'Short intake runners drop straight from the central plenum into both 90° heads for crisp throttle response.',
      },
      {
        phase: 'exhaust',
        label: 'Dual Headers (540°)',
        angleDeg: 565,
        headline: 'Unequal bank pulses create the V8 rumble',
        explanation:
          'Firing order 1-8-4-3-6-5-7-2 fires two left or two right cylinders back-to-back, producing the unmistakable cross-plane V8 exhaust burble.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 8 - 4 - 3 - 6 - 5 - 7 - 2' },
      { label: 'Crankshaft', value: '90° cross-plane weighted' },
      { label: 'Firing Interval', value: 'Every 90° (constant torque)' },
    ],
  },
];

export function getEngineSpec(id: EngineId): EngineSpec {
  return ENGINE_CATALOG.find((e) => e.id === id) ?? ENGINE_CATALOG[0];
}
