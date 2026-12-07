export type EngineId =
  | 'wankel'
  | 'twin_rotor'
  | 'four_stroke'
  | 'two_stroke'
  | 'boxer'
  | 'radial'
  | 'inline_3'
  | 'inline_4'
  | 'inline_5'
  | 'inline_6'
  | 'v_twin'
  | 'flat_four'
  | 'flat_six'
  | 'v6'
  | 'v8'
  | 'v10'
  | 'v12'
  | 'w12'
  | 'w16'
  | 'h_block'
  | 'opposed_piston'
  | 'gas_turbine';

export type EngineCategoryId = 'inline' | 'vee_w' | 'flat_boxer' | 'rotary_radial';

export interface EngineCategorySpec {
  id: EngineCategoryId;
  label: string;
}

export const ENGINE_CATEGORIES: EngineCategorySpec[] = [
  { id: 'rotary_radial', label: 'Rotary, Radial & Exotic' },
  { id: 'inline', label: 'Inline & Single' },
  { id: 'vee_w', label: 'V & W Engines' },
  { id: 'flat_boxer', label: 'Flat / Boxer & H' },
];

export type EngineTechId = 'na' | 'turbo' | 'supercharger' | 'diesel' | 'hybrid';

export interface EngineTechSpec {
  id: EngineTechId;
  name: string;
  shortName: string;
  summary: string;
  maxRpmMultiplier: number;
}

export const ENGINE_TECHNOLOGIES: EngineTechSpec[] = [
  {
    id: 'na',
    name: 'Naturally Aspirated',
    shortName: 'NA',
    summary: 'Ambient atmospheric intake pressure with pure mechanical breathing and crisp linear throttle response.',
    maxRpmMultiplier: 1.0,
  },
  {
    id: 'turbo',
    name: 'Exhaust Turbocharger',
    shortName: 'Turbo',
    summary: 'Exhaust gas spins a turbine wheel driving an intake compressor and intercooler for dense high-RPM boost.',
    maxRpmMultiplier: 1.05,
  },
  {
    id: 'supercharger',
    name: 'Belt-Driven Supercharger',
    shortName: 'Supercharger',
    summary: 'Crankshaft belt mechanically drives a roots/twin-screw blower for instantaneous low-end boost with zero lag.',
    maxRpmMultiplier: 1.03,
  },
  {
    id: 'diesel',
    name: 'Compression-Ignition Diesel',
    shortName: 'Diesel',
    summary: 'High-compression air heating (~18:1) auto-ignites high-pressure direct-injected fuel without spark plugs.',
    maxRpmMultiplier: 0.68,
  },
  {
    id: 'hybrid',
    name: 'Parallel Hybrid Electric',
    shortName: 'Hybrid',
    summary: 'An electric motor-generator couples to the crankshaft, adding instant torque assist and regenerative braking.',
    maxRpmMultiplier: 1.0,
  },
];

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
  category: EngineCategoryId;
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
  supportsForcedInduction: boolean;
  supportsDiesel: boolean;
  supportsHybrid: boolean;
  customPhaseLabels?: Partial<Record<StrokePhase, string>>;
  phases: EnginePhaseGuide[];
  highlights: { label: string; value: string }[];
  mainComponents: string[];
  advantages: string;
  limitations: string;
  applications: string;
}

export const ENGINE_CATALOG: EngineSpec[] = [
  {
    id: 'wankel',
    category: 'rotary_radial',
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
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: true,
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
    mainComponents: ['Epitrochoid rotor housing', 'Triangular rotor', 'Apex & side seals', 'Eccentric shaft', 'Twin spark plugs'],
    advantages: 'Ultra-compact power-to-weight ratio, silky high-RPM smoothness, and very few moving parts.',
    limitations: 'High thermal surface area hurts fuel efficiency, apex seals wear under heat, and oil consumption is higher.',
    applications: 'Mazda RX sports cars, lightweight UAVs, range extenders, and racing karts.',
  },
  {
    id: 'twin_rotor',
    category: 'rotary_radial',
    name: 'Twin-Rotor Wankel (13B)',
    shortName: 'Twin-Rotor',
    subtitle: 'Two 180° phased rotors sharing a common eccentric shaft',
    cycleDegrees: 1080,
    idleRpm: 900,
    redlineRpm: 8500,
    maxRpm: 9200,
    displacementLabel: '1,308 cc × 2 rotors',
    firingIntervalLabel: 'Every 180° shaft',
    keyTakeaway:
      'Pairing two Wankel rotors phased 180° apart on one eccentric shaft delivers a combustion pulse every 180° of shaft rotation—matching a 4-cylinder 4-stroke in firing frequency with pure rotary motion.',
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: 'Rotor 1 Fires (0°)',
        angleDeg: 380,
        headline: 'Front rotor ignites while rear rotor compresses',
        explanation:
          'With Rotor 2 offset 180° rotor-angle (540° shaft) from Rotor 1, their eccentric throws balance each other cleanly.',
      },
      {
        phase: 'intake',
        label: 'Rotor 2 Intake',
        angleDeg: 500,
        headline: 'Opposed eccentric throws cancel radial vibration',
        explanation:
          'As Rotor 1 sweeps exhaust, Rotor 2 opens its intake chamber on the opposite side of the eccentric centerline.',
      },
      {
        phase: 'compression',
        label: 'Rotor 2 Fires (180°)',
        angleDeg: 560,
        headline: 'Rear rotor fires just 180° shaft after front rotor',
        explanation:
          'Overlapping combustion pulses produce relentless top-end pull past 8,500 RPM.',
      },
      {
        phase: 'exhaust',
        label: 'Dual Peripheral Exhaust',
        angleDeg: 780,
        headline: 'High-energy exhaust pulses ideal for twin turbos',
        explanation:
          'Fast, hot exhaust pulses spool turbochargers effortlessly without valvetrain flow restrictions.',
      },
    ],
    highlights: [
      { label: 'Rotors', value: '2 × 654 cc (180° phased)' },
      { label: 'Firing Cadence', value: 'Every 180° eccentric shaft' },
      { label: 'Balance', value: 'Opposed eccentric counterweights' },
    ],
    mainComponents: ['Front & rear rotor housings', 'Intermediate iron plate', '180° eccentric shaft', 'Dual ignition coils'],
    advantages: 'Smooth turbine-like power delivery, compact front-mid packaging, and phenomenal high-RPM capability.',
    limitations: 'Demanding cooling requirements, apex seal maintenance, and higher emissions than piston engines.',
    applications: 'Mazda RX-7, RX-8, Le Mans 787B (4-rotor sibling), and sports aviation.',
  },
  {
    id: 'four_stroke',
    category: 'inline',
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
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: true,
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
    mainComponents: ['Piston & rings', 'Connecting rod', 'Crankshaft', 'Intake & exhaust poppet valves', '2:1 camshaft'],
    advantages: 'Clean combustion, high thermal efficiency, strong durability, and low emissions.',
    limitations: 'Complex valvetrain and only one power stroke per two crankshaft revolutions.',
    applications: 'Motorcycles, lawn equipment, generators, and the foundation of nearly all automotive engines.',
  },
  {
    id: 'two_stroke',
    category: 'inline',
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
    supportsForcedInduction: false,
    supportsDiesel: false,
    supportsHybrid: false,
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
    mainComponents: ['Ported cylinder sleeve', 'Piston skirt', 'Reed intake valve', 'Transfer passages', 'Sealed crankcase'],
    advantages: 'Light weight, simple valveless construction, and high power-to-weight ratio.',
    limitations: 'Charge scavenging loses some unburnt fuel, raising emissions and oil consumption.',
    applications: 'Dirt bikes, chainsaws, outboard marine motors, and handheld power tools.',
  },
  {
    id: 'inline_3',
    category: 'inline',
    name: 'Inline-3 Cylinder Engine',
    shortName: 'Inline-3',
    subtitle: 'Three cylinders firing every 240° in 1-2-3 order',
    cycleDegrees: 720,
    idleRpm: 800,
    redlineRpm: 7200,
    maxRpm: 8000,
    displacementLabel: '1,200 cc × 3 cyl',
    firingIntervalLabel: 'Every 240° crank',
    keyTakeaway:
      'Compact, light, and surprisingly torquey: three cylinders on a 120° crankshaft fire every 240°—eliminating exhaust pulse interference while delivering an energetic, characterful thrum.',
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 40,
        headline: 'Cylinder #1 drives the 120° crankshaft',
        explanation:
          'Crankpins sit 120° apart so pistons rise and fall sequentially across the block.',
      },
      {
        phase: 'compression',
        label: 'Cyl 2 Fires (240°)',
        angleDeg: 270,
        headline: 'Cylinder #2 ignites 240° later',
        explanation:
          'Because each exhaust stroke finishes before the next cylinder opens its exhaust valve, scavenging efficiency is high.',
      },
      {
        phase: 'intake',
        label: 'Cyl 3 Fires (480°)',
        angleDeg: 505,
        headline: 'Cylinder #3 completes the 1-2-3 beat',
        explanation:
          'A single balance shaft often counter-rotates to quell the end-to-end rocking couple inherent to 3-cylinder blocks.',
      },
      {
        phase: 'exhaust',
        label: 'Clean Scavenging',
        angleDeg: 640,
        headline: 'Zero exhaust overlap boosts low-end torque',
        explanation:
          'Wide 240° spacing allows turbochargers and intake runners to breathe cleanly without cross-cylinder reversion.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 2 - 3' },
      { label: 'Crank Throws', value: '120° spaced pins' },
      { label: 'Firing Interval', value: 'Every 240° crank' },
    ],
    mainComponents: ['3-cylinder block', '120° crankshaft', 'Counter-rotating balance shaft', 'DOHC head'],
    advantages: 'Short package length, low internal friction, and responsive turbocharged torque.',
    limitations: 'End-to-end rocking vibration requires a balance shaft for passenger car refinement.',
    applications: 'Hot hatches (GR Yaris), city cars, and Triumph / Yamaha sport motorcycles.',
  },
  {
    id: 'inline_4',
    category: 'inline',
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
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: true,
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
    mainComponents: ['4-cylinder block', 'Flat-plane crankshaft', 'DOHC valvetrain', 'Flywheel', 'Timing drive'],
    advantages: 'Cost-effective single cylinder head, compact footprint, and balanced primary forces.',
    limitations: 'Secondary vertical vibration increases above 2.0 liters unless damped by twin balance shafts.',
    applications: 'Compact cars, SUVs, motorcycles, and turbocharged rally/touring race cars.',
  },
  {
    id: 'inline_5',
    category: 'inline',
    name: 'Inline-5 Cylinder Engine',
    shortName: 'Inline-5',
    subtitle: 'Five cylinders firing every 144° in 1-2-4-5-3 cadence',
    cycleDegrees: 720,
    idleRpm: 750,
    redlineRpm: 7200,
    maxRpm: 8000,
    displacementLabel: '2,500 cc × 5 cyl',
    firingIntervalLabel: 'Every 144° crank',
    keyTakeaway:
      'Sharing the asymmetric 144° harmonic pulse of a V10 (which is essentially two Inline-5s), five cylinders overlap their power strokes for effortless mid-range pull and an unmistakable off-beat howl.',
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 35,
        headline: 'Power overlap begins on Cylinder #1',
        explanation:
          'Each combustion stroke lasts 180° while the next cylinder ignites at 144°, leaving 36° of continuous torque overlap.',
      },
      {
        phase: 'compression',
        label: 'Cyl 2 & 4 (144°–288°)',
        angleDeg: 185,
        headline: 'Cylinders #2 and #4 cascade down the block',
        explanation:
          'Crankpins spaced at 72° intervals give natural primary and secondary force balance.',
      },
      {
        phase: 'intake',
        label: 'Cyl 5 Fires (432°)',
        angleDeg: 455,
        headline: 'Odd-cylinder firing builds iconic half-V10 warble',
        explanation:
          'Five uneven intake/exhaust pulses per two turns create rich fifth-order harmonics.',
      },
      {
        phase: 'exhaust',
        label: 'Cyl 3 Completes (576°)',
        angleDeg: 605,
        headline: 'Cylinder #3 finishes 1-2-4-5-3 cycle',
        explanation:
          'Shorter than an Inline-6, allowing transverse mounting in compact performance sedans.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 2 - 4 - 5 - 3' },
      { label: 'Crank Throws', value: '72° spaced pins' },
      { label: 'Torque Overlap', value: '36° continuous overlap' },
    ],
    mainComponents: ['5-cylinder block', '72° forged crank', '5-into-1 header', 'DOHC 20-valve head'],
    advantages: 'Smooth overlapping power strokes, transverse packaging, and legendary rally exhaust note.',
    limitations: 'Longer than an Inline-4 and exhibits slight end-to-end rocking couple.',
    applications: 'Audi RS3 / Quattro rally legends, Volvo turbo wagons, and commercial vans.',
  },
  {
    id: 'inline_6',
    category: 'inline',
    name: 'Inline-6 Cylinder Engine',
    shortName: 'Inline-6',
    subtitle: 'Naturally balanced six-in-a-row firing 1-5-3-6-2-4',
    cycleDegrees: 720,
    idleRpm: 650,
    redlineRpm: 7500,
    maxRpm: 8400,
    displacementLabel: '3,000 cc × 6 cyl',
    firingIntervalLabel: 'Every 120° crank',
    keyTakeaway:
      'Widely hailed as the smoothest piston layout ever devised: six cylinders mirrored front-to-back cancel all primary and secondary shaking forces and rocking couples inherently—needing zero balance shafts.',
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 35,
        headline: 'Symmetrical pairs #1/#6, #2/#5, #3/#4 move in mirror',
        explanation:
          'Front half (1-2-3) and rear half (6-5-4) mirror each other on a 120° crankshaft, cancelling rocking couples completely.',
      },
      {
        phase: 'compression',
        label: 'Cyl 5 & 3 (120°–240°)',
        angleDeg: 155,
        headline: 'Seamless 120° firing cadence builds turbine feel',
        explanation:
          'With 60° of power overlap between cylinders, torque never drops to zero across the crankshaft.',
      },
      {
        phase: 'intake',
        label: 'Cyl 6 Fires (360°)',
        angleDeg: 390,
        headline: 'Rear cylinder #6 mirrors #1 at second crank turn',
        explanation:
          'Straight intake runners on one side and clean exhaust flow on the opposite side minimize thermal clutter.',
      },
      {
        phase: 'exhaust',
        label: 'Cyl 2 & 4 (480°–600°)',
        angleDeg: 520,
        headline: 'Cylinders #2 and #4 complete 1-5-3-6-2-4',
        explanation:
          'Six evenly spaced pulses give Inline-6 engines their pure, singing mechanical smoothness.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 5 - 3 - 6 - 2 - 4' },
      { label: 'Inherent Balance', value: 'Zero primary & secondary shakes' },
      { label: 'Power Overlap', value: 'Fires every 120° crank' },
    ],
    mainComponents: ['Long 6-cyl block', '7-bearing 120° crank', 'Single DOHC 24V head', 'Twin-scroll manifold'],
    advantages: 'Perfect inherent mechanical balance, stout 7-main-bearing bottom end, and clean single-head layout.',
    limitations: 'Long overall length forces longitudinal mounting and tightens front crash/packaging space.',
    applications: 'BMW M-cars, Toyota Supra, Nissan Skyline GT-R, and heavy-duty diesel trucks.',
  },
  {
    id: 'v_twin',
    category: 'vee_w',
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
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: false,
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
    mainComponents: ['45° V crankcase', 'Knife-and-fork rods', 'Single shared crankpin', 'Air-cooled finned jugs'],
    advantages: 'Narrow frame fitment, strong low-end torque, and iconic rhythmic pulse.',
    limitations: 'Uneven firing intervals create noticeable vibration and rear-cylinder cooling challenges.',
    applications: 'Cruiser motorcycles, sport-tourers, and utility ATVs.',
  },
  {
    id: 'v6',
    category: 'vee_w',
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
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: true,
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
    mainComponents: ['60° V6 block', '6-throw crank', 'Quad-cam timing chains', 'Central valley intake plenum'],
    advantages: 'Very short longitudinal footprint (fits transverse or longitudinal) with smooth 120° firing.',
    limitations: 'Two cylinder heads and four camshafts add complexity compared to an Inline-6.',
    applications: 'Mid-size sedans, pickup trucks, Formula 1 hybrids (90°), and sports coupes.',
  },
  {
    id: 'v8',
    category: 'vee_w',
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
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: true,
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
    mainComponents: ['90° V8 block', 'Cross-plane crankshaft', 'Heavy bob-weights', 'Central valley intake', 'Dual exhaust headers'],
    advantages: 'High displacement in a short block, constant overlapping torque, and effortless refinement.',
    limitations: 'Wide engine bay footprint, heavy crank counterweights, and higher thermal/pumping losses.',
    applications: 'Muscle cars, luxury sedans, heavy pickup trucks, and endurance sports prototypes.',
  },
  {
    id: 'v10',
    category: 'vee_w',
    name: '90° V10 Exotic Engine',
    shortName: 'V10',
    subtitle: 'Ten cylinders firing every 72° in 1-6-5-10-2-7-3-8-4-9 order',
    cycleDegrees: 720,
    idleRpm: 750,
    redlineRpm: 8500,
    maxRpm: 9200,
    displacementLabel: '5,200 cc × 10 cyl',
    firingIntervalLabel: 'Every 72° crank',
    keyTakeaway:
      'Two 5-cylinder banks joined onto a common crankshaft: one cylinder fires every 72°, blending immense high-RPM airflow with the screaming odd-harmonic exhaust shriek made famous by F1 and supercars.',
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 30,
        headline: 'Firing every 72° yields 2.5× continuous torque overlap',
        explanation:
          'Before a piston finishes 40% of its power stroke, the next cylinder is already igniting.',
      },
      {
        phase: 'compression',
        label: 'Odd-Even Cascade',
        angleDeg: 170,
        headline: 'Split crankpins equalize 90° bank firing',
        explanation:
          'Offsetting shared crankpins by 18° converts a 90° V-angle into true even 72° combustion spacing.',
      },
      {
        phase: 'intake',
        label: 'Dual Plenums (360°)',
        angleDeg: 375,
        headline: 'Ten individual throttle bodies gulp air at 8,500 RPM',
        explanation:
          'Two independent 5-cylinder intake plenums equalize acoustic resonance.',
      },
      {
        phase: 'exhaust',
        label: '5-into-1 Scream (540°)',
        angleDeg: 550,
        headline: 'Equal-length 5-into-1 headers produce the F1 wail',
        explanation:
          'Five rapid pulses per bank excite high fifth-order sound waves above 6,000 RPM.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1-6-5-10-2-7-3-8-4-9' },
      { label: 'Firing Interval', value: 'Every 72° crank' },
      { label: 'Overlap', value: '2–3 cylinders firing at once' },
    ],
    mainComponents: ['10-cylinder V block', 'Split-pin 72° crank', 'Dual 5-cyl plenums', '5-into-1 tubular headers'],
    advantages: 'Phenomenal high-RPM power density, razor-sharp throttle response, and iconic acoustic signature.',
    limitations: 'Requires split crankpins or balance shaft for smoothness, high cost, and fuel consumption.',
    applications: 'Lamborghini Huracán, Audi R8, Lexus LFA, Dodge Viper, and 1990s–2005 Formula 1.',
  },
  {
    id: 'v12',
    category: 'vee_w',
    name: '60° V12 Grand Tourer Engine',
    shortName: 'V12',
    subtitle: 'Two inherently balanced Inline-6 banks firing every 60°',
    cycleDegrees: 720,
    idleRpm: 650,
    redlineRpm: 8800,
    maxRpm: 9500,
    displacementLabel: '6,500 cc × 12 cyl',
    firingIntervalLabel: 'Every 60° crank',
    keyTakeaway:
      'Engineering royalty: a 60° V12 mates two perfectly balanced Inline-6 banks to a shared 6-throw crankshaft. A cylinder fires every 60°—three power strokes always overlapping—with zero primary or secondary vibration.',
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 25,
        headline: 'Three cylinders push the crankshaft simultaneously',
        explanation:
          'With combustion every 60°, torque delivery is virtually ripple-free from idle to 9,000 RPM.',
      },
      {
        phase: 'compression',
        label: '60° Cadence',
        angleDeg: 185,
        headline: 'Banks alternate left-right every 60° turn',
        explanation:
          'The 60° V angle matches half of the 120° throw spacing, eliminating split crankpins.',
      },
      {
        phase: 'intake',
        label: 'Twin 6-Cyl Breathing',
        angleDeg: 380,
        headline: '60° intake geometry maximizes volumetric efficiency',
        explanation:
          'Two parallel airboxes ram cool air straight down into vertical intake ports.',
      },
      {
        phase: 'exhaust',
        label: '6-into-1 Symphony',
        angleDeg: 560,
        headline: 'Six pulses per bank create harmonic turbine shriek',
        explanation:
          'Equal-length 6-into-1 collectors merge smoothly without scavenging interference.',
      },
    ],
    highlights: [
      { label: 'Firing Interval', value: 'Every 60° crank (3× overlap)' },
      { label: 'Balance', value: 'Perfect primary & secondary' },
      { label: 'Bank Geometry', value: 'Two 60° Inline-6 banks' },
    ],
    mainComponents: ['60° V12 block', 'Forged 6-throw crank', '48 valves / 4 cams', 'Dual dry-sump pumps'],
    advantages: 'Absolute mechanical perfection, relentless top-end power, and unmatched smoothness.',
    limitations: 'Long, heavy, complex, and thirsty—reserved for flagship hypercars and grand tourers.',
    applications: 'Ferrari V12s, Lamborghini Revuelto, Aston Martin Valkyrie, and Rolls-Royce flagships.',
  },
  {
    id: 'w12',
    category: 'vee_w',
    name: '60° W12 Twin-VR6 Engine',
    shortName: 'W12',
    subtitle: 'Two narrow-angle 15° VR6 banks joined in a 72° W layout',
    cycleDegrees: 720,
    idleRpm: 620,
    redlineRpm: 6500,
    maxRpm: 7200,
    displacementLabel: '6,000 cc × 12 cyl',
    firingIntervalLabel: 'Every 60° crank',
    keyTakeaway:
      'How do you fit 12 cylinders into the length of a V8? Stagger six pistons per bank in a narrow 15° VR6 zig-zag under a single head, then join two VR6 banks into a compact W.',
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: 'Staggered Firing (0°)',
        angleDeg: 30,
        headline: '12 cylinders fire every 60° in a V8-length block',
        explanation:
          'Staggered bores share one cylinder head per bank, cutting engine length by nearly 25%.',
      },
      {
        phase: 'compression',
        label: '4 Cylinder Rows',
        angleDeg: 210,
        headline: 'Four staggered rows share one 7-bearing crank',
        explanation:
          'Two cylinders from each VR bank share crank throws cleanly across the crankcase.',
      },
      {
        phase: 'intake',
        label: 'Cross-Flow VR Heads',
        angleDeg: 390,
        headline: 'Single head per bank simplifies twin-turbo plumbing',
        explanation:
          'All intake tracts enter the central valley while exhausts exit cleanly along the outer sides.',
      },
      {
        phase: 'exhaust',
        label: 'Whisper-Smooth Torque',
        angleDeg: 570,
        headline: 'Constant torque ideal for grand tourers',
        explanation:
          'Smooth 60° firing cadence eliminates torque ripple even under full boost.',
      },
    ],
    highlights: [
      { label: 'Layout', value: 'Twin 15° VR6 banks at 72°' },
      { label: 'Length', value: 'Comparable to a standard V8' },
      { label: 'Firing Interval', value: 'Every 60° crank' },
    ],
    mainComponents: ['Staggered VR cylinder banks', '2 wide cylinder heads', '4 camshafts', 'Twin-turbo valley manifolds'],
    advantages: 'Twelve-cylinder smoothness and torque inside a remarkably short engine bay.',
    limitations: 'Wide across the shoulders, dense cooling passages, and intricate uneven-length head ports.',
    applications: 'Bentley Continental GT / Flying Spur, Audi A8 W12, and Volkswagen Phaeton.',
  },
  {
    id: 'w16',
    category: 'vee_w',
    name: '90° W16 Quad-Turbo Engine',
    shortName: 'W16',
    subtitle: 'Twin staggered VR8 banks delivering 16-cylinder hypercar output',
    cycleDegrees: 720,
    idleRpm: 650,
    redlineRpm: 6700,
    maxRpm: 7200,
    displacementLabel: '8,000 cc × 16 cyl',
    firingIntervalLabel: 'Every 45° crank',
    keyTakeaway:
      'The pinnacle of internal combustion packaging: two staggered 15° VR8 banks mounted at 90° drive a single crankshaft. A cylinder ignites every 45°—providing four simultaneous power strokes for 1,500+ horsepower.',
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: '45° Firing Cadence',
        angleDeg: 22,
        headline: 'A piston fires every 45°—four pushing at once',
        explanation:
          'Sixteen cylinders across 720° produce virtually seamless turbine-like torque.',
      },
      {
        phase: 'compression',
        label: 'Quad-Row Packing',
        angleDeg: 185,
        headline: '16 pistons packed into an 8-cylinder-length block',
        explanation:
          'Staggered bores keep crankshaft torsion manageable despite massive output.',
      },
      {
        phase: 'intake',
        label: '64-Valve Induction',
        angleDeg: 380,
        headline: 'Two wide VR8 heads flow air for 1,600 hp',
        explanation:
          'Two-stage turbocharging feeds colossal airflow into four staggered cylinder rows.',
      },
      {
        phase: 'exhaust',
        label: '8-cyl-per-bank Exhaust',
        angleDeg: 560,
        headline: 'Huge thermal energy drives four turbochargers',
        explanation:
          'Dedicated cooling circuits reject immense heat through ten radiators.',
      },
    ],
    highlights: [
      { label: 'Cylinders', value: '16 (two 15° VR8 banks)' },
      { label: 'Firing Interval', value: 'Every 45° crank' },
      { label: 'Valves', value: '64 valves (4 per cylinder)' },
    ],
    mainComponents: ['Twin VR8 banks', '64-valve quad-cam heads', '8-throw crankshaft', 'Quad-turbo plumbing'],
    advantages: 'Unmatched power potential in a compact mid-engine wheelbase.',
    limitations: 'Extreme weight, cost, and colossal cooling demand.',
    applications: 'Bugatti Veyron, Chiron, Mistral, and Bolide hypercars.',
  },
  {
    id: 'boxer',
    category: 'flat_boxer',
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
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: true,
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
    mainComponents: ['180° opposed crank', 'Twin cylinder barrels', 'Dual cam heads', 'Split crankcase'],
    advantages: 'Zero primary vibration, excellent air cooling in flight/bikes, and low center of mass.',
    limitations: 'Wide lateral width and slight horizontal rocking couple from cylinder offset.',
    applications: 'BMW GS / R-series motorcycles, Citroën 2CV, and light ultralight aircraft.',
  },
  {
    id: 'flat_four',
    category: 'flat_boxer',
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
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: true,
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
    mainComponents: ['Split aluminum crankcase', '4 opposed pistons', 'Dual DOHC heads', '4-into-1 under-slung exhaust'],
    advantages: 'Ultra-low center of gravity, balanced primary/secondary inertia, and short longitudinal length.',
    limitations: 'Wider engine bay footprint, two heads/valvetrains, and trickier spark plug access.',
    applications: 'Subaru WRX / BRZ, Toyota GR86, Porsche 718, and classic Volkswagen Beetle.',
  },
  {
    id: 'flat_six',
    category: 'flat_boxer',
    name: 'Flat-Six Boxer Engine',
    shortName: 'Flat-Six',
    subtitle: 'Six horizontally opposed cylinders firing 1-6-2-4-3-5',
    cycleDegrees: 720,
    idleRpm: 700,
    redlineRpm: 8200,
    maxRpm: 9000,
    displacementLabel: '4,000 cc × 6 cyl',
    firingIntervalLabel: 'Every 120° crank',
    keyTakeaway:
      'Combining the razor-low center of gravity of a boxer with the complete primary and secondary balance of six cylinders firing every 120°, a Flat-Six revs cleanly past 8,500 RPM with zero rocking vibration.',
    supportsForcedInduction: true,
    supportsDiesel: false,
    supportsHybrid: true,
    phases: [
      {
        phase: 'power',
        label: 'Cyl 1 Fires (0°)',
        angleDeg: 35,
        headline: 'Symmetrical opposed pairs cancel all shaking forces',
        explanation:
          'Six dedicated crankpins keep left and right pistons punching opposite each other at every angle.',
      },
      {
        phase: 'compression',
        label: '120° Firing Overlap',
        angleDeg: 155,
        headline: 'Power impulses occur every 120° across banks',
        explanation:
          'Alternating banks produce crisp metallic induction howl and seamless thrust.',
      },
      {
        phase: 'intake',
        label: 'Cyl 2 & 4 (240°–360°)',
        angleDeg: 270,
        headline: 'Low horizontal layout drops chassis center of mass',
        explanation:
          'Sitting flat beneath the rear axle or mid-chassis deck boosts cornering grip.',
      },
      {
        phase: 'exhaust',
        label: 'Cyl 3 & 5 (480°–600°)',
        angleDeg: 520,
        headline: 'Equal-length headers finish 1-6-2-4-3-5 cycle',
        explanation:
          'Three cylinders per side feed twin catalytic collectors with zero pulse overlap.',
      },
    ],
    highlights: [
      { label: 'Firing Order', value: '1 - 6 - 2 - 4 - 3 - 5' },
      { label: 'Inherent Balance', value: 'Zero primary/secondary shakes' },
      { label: 'Center of Gravity', value: 'Ultra-low horizontal deck' },
    ],
    mainComponents: ['6-throw boxer crank', 'Twin 3-cyl opposed blocks', 'Dry-sump oiling', 'Dual DOHC 24V heads'],
    advantages: 'Pure balance, low center of gravity, high revving potential, and thrilling acoustics.',
    limitations: 'Wide packaging width and complex twin-bank cooling/lubrication plumbing.',
    applications: 'Porsche 911 GT3 / Turbo, Honda Gold Wing, and Lycoming aviation engines.',
  },
  {
    id: 'h_block',
    category: 'flat_boxer',
    name: 'Twin-Crank H-4 Engine',
    shortName: 'H-Block',
    subtitle: 'Two stacked Flat-Twin banks geared to a central output shaft',
    cycleDegrees: 720,
    idleRpm: 750,
    redlineRpm: 6200,
    maxRpm: 7000,
    displacementLabel: '2,400 cc × 4 cyl',
    firingIntervalLabel: 'Every 180° geared',
    keyTakeaway:
      'Think of two Flat-Twin boxers stacked one above the other, each with its own crankshaft geared together to drive one central output shaft—making an ultra-short, rugged multi-cylinder powerhouse.',
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: false,
    phases: [
      {
        phase: 'power',
        label: 'Upper Bank Fires (0°)',
        angleDeg: 45,
        headline: 'Upper crankshaft drives central spur reduction gear',
        explanation:
          'Two parallel crankshafts spin synchronized via heavy spur gears at the nose of the crankcase.',
      },
      {
        phase: 'compression',
        label: 'Lower Bank Fires (180°)',
        angleDeg: 225,
        headline: 'Lower opposed pistons offset 180° from upper bank',
        explanation:
          'Counter-rotating or phased twin cranks cancel primary forces and torque reaction.',
      },
      {
        phase: 'intake',
        label: 'Stacked Breathing (360°)',
        angleDeg: 405,
        headline: 'Upper & lower banks draw from shared intake risers',
        explanation:
          'Short crankshafts stay stiff even at massive piston bore sizes.',
      },
      {
        phase: 'exhaust',
        label: 'Geared Output (540°)',
        angleDeg: 585,
        headline: 'Central output shaft merges torque from both cranks',
        explanation:
          'Gearing two short cranks allows compact axial length for aircraft noses and race frames.',
      },
    ],
    highlights: [
      { label: 'Crankshafts', value: '2 stacked geared cranks' },
      { label: 'Firing Interval', value: 'Every 180° combined' },
      { label: 'Axial Length', value: 'Half the length of Inline-4' },
    ],
    mainComponents: ['Upper & lower crankshafts', 'Central coupling gearset', '4 horizontal cylinders', 'Shared crankcase'],
    advantages: 'Ultra-short crankshafts resist torsional flex and pack high displacement into tight lengths.',
    limitations: 'Heavy, tall, complex dual-crank timing gearset, and four cylinder heads to service.',
    applications: 'Napier Sabre (H-24), BRM H-16 Formula 1, and Subaru/Lycoming experimental aero H-4s.',
  },
  {
    id: 'radial',
    category: 'rotary_radial',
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
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: false,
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
    mainComponents: ['Star crankcase', 'Master rod & 4 link rods', 'Single-throw crank', 'Cam ring', 'Finned cylinders'],
    advantages: 'Super short, light, bulletproof crankshaft, and unobstructed 360° air cooling.',
    limitations: 'Large frontal drag area and oil pooling in lower cylinders when parked.',
    applications: 'Classic radial aircraft (Kinner, Warner, Jacobs) and vintage biplanes.',
  },
  {
    id: 'opposed_piston',
    category: 'rotary_radial',
    name: 'Opposed-Piston 2-Stroke',
    shortName: 'Opposed-Piston',
    subtitle: 'Headless cylinder with two pistons colliding head-to-head',
    cycleDegrees: 360,
    idleRpm: 700,
    redlineRpm: 3600,
    maxRpm: 4200,
    displacementLabel: '3,200 cc × 1 twin-piston cyl',
    firingIntervalLabel: 'Every 360° crank',
    keyTakeaway:
      'No cylinder head, no poppet valves, no head gasket: two pistons share one long cylinder and squeeze fuel-air directly between their crowns. A 12° crank lead lets the exhaust piston uncover exhaust ports early for uniflow scavenging.',
    supportsForcedInduction: true,
    supportsDiesel: true,
    supportsHybrid: false,
    phases: [
      {
        phase: 'power',
        label: 'Power Expansion (0°)',
        angleDeg: 45,
        headline: 'Combustion pushes both pistons outward simultaneously',
        explanation:
          'Without a hot cylinder head absorbing combustion heat, more thermal energy converts straight into piston work.',
      },
      {
        phase: 'exhaust',
        label: '12° Exhaust Lead (160°)',
        angleDeg: 175,
        headline: 'Exhaust piston leads by 12° to blow down pressure first',
        explanation:
          'Because the exhaust crank leads by 12°, exhaust ports open ahead of intake ports—preventing backflow.',
      },
      {
        phase: 'intake',
        label: 'Uniflow Scavenging (235°)',
        angleDeg: 255,
        headline: 'Fresh charge sweeps straight-through end-to-end',
        explanation:
          'Swirling intake air enters on the left and pushes burnt exhaust cleanly out the right ports in one direction.',
      },
      {
        phase: 'compression',
        label: 'Head-to-Head Compress (315°)',
        angleDeg: 320,
        headline: 'Both piston crowns converge to form combustion dome',
        explanation:
          'Bowl-shaped piston crowns trap intense swirl as they meet near inner dead center.',
      },
    ],
    highlights: [
      { label: 'Cylinder Head', value: 'None (headless twin-piston)' },
      { label: 'Exhaust Lead', value: '12° crank phase advance' },
      { label: 'Scavenging', value: 'Straight-through uniflow' },
    ],
    mainComponents: ['Long ported liner', 'Opposed intake & exhaust pistons', 'Dual geared cranks', 'Central injector/plug'],
    advantages: 'Highest thermal efficiency potential (~50%+ in diesel form) by eliminating cylinder-head heat loss.',
    limitations: 'Requires two geared crankshafts (or rocker linkages) and careful piston-ring cooling.',
    applications: 'Junkers Jumo 205 aero diesel, Napier Deltic marine/rail, and Achates Power trucks.',
  },
  {
    id: 'gas_turbine',
    category: 'rotary_radial',
    name: 'Brayton Gas Turbine',
    shortName: 'Gas Turbine',
    subtitle: 'Continuous axial compressor, combustor, and power turbine',
    cycleDegrees: 360,
    idleRpm: 12000,
    redlineRpm: 42000,
    maxRpm: 48000,
    displacementLabel: 'Continuous Flow',
    firingIntervalLabel: 'Steady Flame (Continuous)',
    keyTakeaway:
      'Unlike intermittent piston strokes, a gas turbine runs all four Brayton stages simultaneously at different stations along one shaft: cold air is compressed at the front, burned steadily in the middle, and expanded across turbine blades at the rear.',
    supportsForcedInduction: false,
    supportsDiesel: false,
    supportsHybrid: true,
    customPhaseLabels: {
      intake: 'Inlet Suction',
      compression: 'Axial Compressor',
      power: 'Combustor & Turbine',
      exhaust: 'Jet / Exhaust Nozzle',
    },
    phases: [
      {
        phase: 'intake',
        label: 'Inlet Suction',
        angleDeg: 45,
        headline: 'Bellmouth inlet guides smooth high-mass airflow',
        explanation:
          'Spinning front fan/compressor blades pull huge volumes of ambient air continuously into the core.',
      },
      {
        phase: 'compression',
        label: 'Axial Compression',
        angleDeg: 135,
        headline: 'Multi-stage rotor & stator blades raise pressure 20:1',
        explanation:
          'Converging compressor stages squeeze and heat the air before entering the annular combustion chamber.',
      },
      {
        phase: 'power',
        label: 'Combustor & Turbine',
        angleDeg: 225,
        headline: 'Continuous flame drives high-pressure turbine wheel',
        explanation:
          'Fuel nozzles burn steadily in high-pressure air; expanding hot gas spins the turbine blades—which power both the front compressor and output shaft.',
      },
      {
        phase: 'exhaust',
        label: 'Exhaust Nozzle',
        angleDeg: 315,
        headline: 'High-velocity exhaust exits rear diffuser',
        explanation:
          'Remaining enthalpy accelerates through the exhaust cone as thrust or turns a free power turbine.',
      },
    ],
    highlights: [
      { label: 'Thermodynamic Cycle', value: 'Continuous Brayton cycle' },
      { label: 'Operating Speed', value: '12,000 – 48,000 RPM' },
      { label: 'Moving Assembly', value: 'Single spinning spool' },
    ],
    mainComponents: ['Inlet bellmouth', 'Multi-stage compressor', 'Annular combustor', 'Turbine wheel', 'Exhaust cone'],
    advantages: 'Unmatched power-to-weight ratio, zero reciprocating vibration, and multi-fuel capability.',
    limitations: 'Poor part-load efficiency, slow spool-up lag, and expensive superalloy turbine blades.',
    applications: 'Jet aircraft, turboprop helicopters, M1 Abrams tank, and power-generation turbines.',
  },
];

export function getEngineSpec(id: EngineId): EngineSpec {
  return ENGINE_CATALOG.find((e) => e.id === id) ?? ENGINE_CATALOG[0];
}
