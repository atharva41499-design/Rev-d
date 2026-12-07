import { EngineId, EngineTechId } from './catalog';

export type FuelSystemType =
  | 'port_injection'
  | 'direct_injection'
  | 'carburettor'
  | 'diesel_direct'
  | 'continuous_spray';

export type IgnitionMethod = 'spark' | 'compression' | 'continuous_flame';

export interface EngineInfoProfile {
  engineType: string;
  cylinderOrRotorCount: string;
  configuration: string;
  operatingCycle: string;
  defaultFuelSystem: FuelSystemType;
  defaultIgnition: IgnitionMethod;
  fuelSystemLabel: string;
  ignitionLabel: string;
  fuelAssumptionNote: string;
  typicalApplications: string;
  keyFeatures: string[];
  advantagesDetailed: { title: string; detail: string }[];
  disadvantagesDetailed: { title: string; detail: string }[];
  whereUsed: string[];
  whatMakesItDifferent: string;
}

export const ENGINE_INFO_CATALOG: Record<EngineId, EngineInfoProfile> = {
  wankel: {
    engineType: 'Rotary Internal Combustion',
    cylinderOrRotorCount: '1 Triangular Rotor (3 Chambers)',
    configuration: 'Epitrochoid Housing + Eccentric Output Shaft',
    operatingCycle: '4-Phase Rotary Otto Cycle (1,080° Shaft / 1 Rotor Turn)',
    defaultFuelSystem: 'port_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Peripheral / Side Port Injection (assumed)',
    ignitionLabel: 'Twin Leading & Trailing Spark Plugs',
    fuelAssumptionNote:
      'Shown with modern side/peripheral port fuel injection; classic early rotaries used a carburettor feeding the same intake port.',
    typicalApplications: 'Lightweight sports cars, range extenders, drones, and racing karts',
    keyFeatures: [
      'A single Reuleaux-triangle rotor orbits smoothly instead of reciprocating pistons slamming back and forth.',
      'All three flanks work simultaneously, performing intake, compression, ignition, and exhaust in different corners of the housing.',
      'Side and peripheral ports replace camshafts, timing belts, and poppet valves.',
      'Internal rotor phasing gear keeps the output eccentric shaft spinning at 3× rotor speed.',
    ],
    advantagesDetailed: [
      {
        title: 'Compact Packaging',
        detail: 'Delivers high output from a small, light housing with far fewer moving parts than a piston engine.',
      },
      {
        title: 'Silky High-RPM Smoothness',
        detail: 'Pure rotary motion eliminates piston reversal shocks, allowing effortless revs past 8,000 RPM.',
      },
      {
        title: 'High Power Density',
        detail: 'Produces one combustion pulse per eccentric shaft revolution—twice as often per shaft turn as a single-cylinder 4-stroke.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Apex Seal Wear',
        detail: 'Tip seals slide at high speed across the housing wall and require careful lubrication and maintenance.',
      },
      {
        title: 'Lower Thermal Efficiency',
        detail: 'The long, narrow moving chamber loses more heat to the walls than a compact piston dome.',
      },
      {
        title: 'Emissions & Oil Metering',
        detail: 'Small amounts of oil are injected to lubricate apex seals, increasing unburnt hydrocarbons.',
      },
    ],
    whereUsed: [
      'Mazda RX-7 (FB/FC) & Cosmo Sport',
      'Mazda MX-30 e-Skyactiv R-EV generator',
      'Lightweight unmanned aerial vehicles (UAVs) & competition go-karts',
    ],
    whatMakesItDifferent:
      'It is the only automotive combustion engine in the lab with no pistons, connecting rods, or poppet valves—turning crescent chambers into continuous orbital power.',
  },
  twin_rotor: {
    engineType: 'Multi-Rotor Rotary Internal Combustion',
    cylinderOrRotorCount: '2 Triangular Rotors (6 Working Chambers)',
    configuration: 'Two 180°-Phased Epitrochoid Housings on One Eccentric Shaft',
    operatingCycle: '4-Phase Rotary Otto Cycle (Fires every 180° shaft)',
    defaultFuelSystem: 'port_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Multi-Port Sequential Injection',
    ignitionLabel: 'Dual Leading & Trailing Spark Plugs per Housing',
    fuelAssumptionNote:
      'Uses multi-port injection timed to each rotor chamber; classic twin-rotors also ran twin-barrel carburettors.',
    typicalApplications: 'Twin-turbo sports coupes, endurance race prototypes, and sport aviation',
    keyFeatures: [
      'Two 654 cc rotors sit 180° out of phase so every eccentric throw balances its partner.',
      'Combustion fires every 180° of eccentric shaft rotation—matching a 4-cylinder piston engine in pulse cadence.',
      'High-energy exhaust pulses spool turbochargers rapidly without valve overlap losses.',
    ],
    advantagesDetailed: [
      {
        title: 'Turbine-Like Power Delivery',
        detail: 'Overlapping 180° rotary pulses feel seamless all the way to a 9,000 RPM redline.',
      },
      {
        title: 'Front-Mid Weight Placement',
        detail: 'Short length and low height let designers tuck the engine behind the front axle for razor-sharp handling.',
      },
      {
        title: 'Turbo-Friendly Exhaust Flow',
        detail: 'Fast, unobstructed peripheral exhaust ports deliver strong pulse energy to turbines.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'High Cooling Load',
        detail: 'Concentrated combustion zones on one side of each iron housing demand large oil and coolant radiators.',
      },
      {
        title: 'Seal Longevity Under Boost',
        detail: 'Detonation or overheating quickly stresses the six apex seals across two housings.',
      },
      {
        title: 'High Fuel Consumption',
        detail: 'Low-speed chamber sealing leakage hurts city fuel economy compared to piston designs.',
      },
    ],
    whereUsed: [
      'Mazda RX-7 (FD3S) Twin-Turbo & Mazda RX-8 (Renesis)',
      'Mazda 787B Le Mans prototype (4-rotor evolution)',
      'Experimental twin-rotor light aircraft',
    ],
    whatMakesItDifferent:
      'By phasing two Wankel rotors 180° apart, it doubles firing frequency to match a 4-cylinder piston engine while keeping pure rotational symmetry.',
  },
  four_stroke: {
    engineType: 'Reciprocating Piston Internal Combustion',
    cylinderOrRotorCount: '1 Cylinder',
    configuration: 'Vertical Single Cylinder with Overhead Camshaft (OHC)',
    operatingCycle: '4-Stroke Cycle (720° / 2 Crankshaft Revolutions)',
    defaultFuelSystem: 'port_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Port Fuel Injection (assumed; switch to Diesel for CRDI)',
    ignitionLabel: 'Overhead Spark Plug (or Compression Ignition in Diesel)',
    fuelAssumptionNote:
      'Shown in petrol port-injection form by default (small singles also use carburettors); select Diesel tech to switch to pure-air intake and high-pressure direct injection.',
    typicalApplications: 'Motorcycles, scooters, generators, lawn equipment, and foundational car architecture',
    keyFeatures: [
      'Each of the four jobs—Intake, Compression, Power, Exhaust—gets its own full 180° piston stroke.',
      'The camshaft spins at exactly half crankshaft speed (2:1) so valves open once every two crank turns.',
      'Dedicated pressurized oil sump keeps cylinder walls clean without burning oil in the fuel.',
    ],
    advantagesDetailed: [
      {
        title: 'Clean, Efficient Combustion',
        detail: 'Separate intake and exhaust strokes prevent fresh fuel from escaping out the exhaust unburnt.',
      },
      {
        title: 'Strong Durability',
        detail: 'Dedicated sump lubrication and water/air cooling jackets keep temperatures steady for long life.',
      },
      {
        title: 'Wide Speed & Load Control',
        detail: 'Precise valve timing gives predictable torque from idle to redline.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Higher Valvetrain Complexity',
        detail: 'Needs camshafts, springs, valves, and a timing drive that 2-strokes and rotaries avoid.',
      },
      {
        title: 'One Power Stroke per Two Turns',
        detail: 'Three out of four strokes consume energy rather than producing torque, requiring a flywheel.',
      },
    ],
    whereUsed: [
      'Single-cylinder trail & commuter motorcycles',
      'Portable generators, pumps, and lawn tractors',
      'Building block for nearly every multi-cylinder car engine',
    ],
    whatMakesItDifferent:
      'It isolates every thermodynamic phase onto a single cylinder so beginners can watch each stroke and poppet valve operate one-by-one without overlap.',
  },
  two_stroke: {
    engineType: 'Valveless Reciprocating Piston Engine',
    cylinderOrRotorCount: '1 Cylinder',
    configuration: 'Vertical Piston-Ported Cylinder + Sealed Crankcase Pump',
    operatingCycle: '2-Stroke Cycle (360° / 1 Crankshaft Revolution)',
    defaultFuelSystem: 'carburettor',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Carburettor / Reed-Valve Crankcase Premix',
    ignitionLabel: 'Top-Center Spark Plug',
    fuelAssumptionNote:
      'Assumes classic carburetted fuel-air-oil mist entering the sealed crankcase through a one-way reed valve.',
    typicalApplications: 'Dirt bikes, chainsaws, leaf blowers, snowmobiles, and marine outboards',
    keyFeatures: [
      'Uses both the top and bottom of the piston: combustion above while pre-compressing fresh charge in the crankcase below.',
      'No camshafts or poppet valves—the moving piston skirt uncovers exhaust and transfer ports in the cylinder wall.',
      'Delivers a power stroke on every single crankshaft revolution (twice as often as a 4-stroke).',
    ],
    advantagesDetailed: [
      {
        title: 'High Power-to-Weight Ratio',
        detail: 'Firing every 360° crank turn lets a tiny, light cylinder make dramatic peak power.',
      },
      {
        title: 'Simple Mechanical Construction',
        detail: 'Zero camshafts, timing chains, or overhead valves keep weight and repair costs tiny.',
      },
      {
        title: 'Works at Any Tilt Angle',
        detail: 'Fuel-oil mist lubricates bearings without needing a gravity-fed bottom oil sump.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Scavenging Fuel Loss & Emissions',
        detail: 'Because exhaust and transfer ports overlap near bottom dead center, some fresh fuel escapes unburnt.',
      },
      {
        title: 'Higher Heat & Ring Wear',
        detail: 'Firing twice as often with thin premix oil creates intense thermal load across the exhaust bridge.',
      },
    ],
    whereUsed: [
      'Motocross & enduro off-road motorcycles',
      'Chainsaws, trimmers, and handheld forestry tools',
      'Lightweight outboard boat motors and paramotors',
    ],
    whatMakesItDifferent:
      'It completes intake, crankcase pumping, compression, power, and scavenging overlap in just 360°—one single turn of the crankshaft.',
  },
  inline_3: {
    engineType: 'Multi-Cylinder Reciprocating Piston',
    cylinderOrRotorCount: '3 Cylinders in Line',
    configuration: 'Vertical Inline Block with 120° Crankshaft',
    operatingCycle: '4-Stroke Cycle (Fires every 240° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Direct Fuel Injection (petrol DI; CRDI in Diesel mode)',
    ignitionLabel: 'Individual Coil-on-Plug Spark (or Compression in Diesel)',
    fuelAssumptionNote:
      'Modeled with modern direct fuel injection into each cylinder; Diesel mode switches to pure air intake and compression ignition.',
    typicalApplications: 'Hot hatches, compact crossovers, city cars, and sport motorcycles',
    keyFeatures: [
      'Crankpins are spaced 120° apart so cylinders fire in crisp 1-2-3 cadence every 240°.',
      'No two cylinders share an open exhaust pulse window at the same time—boosting low-RPM turbo response.',
      'Often paired with a small balance shaft to cancel the front-to-back rocking couple.',
    ],
    advantagesDetailed: [
      {
        title: 'Zero Exhaust Interference',
        detail: 'Wide 240° spacing lets each cylinder clear exhaust cleanly before the next opens, improving turbo spool.',
      },
      {
        title: 'Low Friction & Short Length',
        detail: 'One fewer cylinder and shorter crankshaft cut internal drag and free up front packaging space.',
      },
      {
        title: 'Energetic Triple Character',
        detail: 'Produces a distinctive off-beat growl prized in performance compacts and sportbikes.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'End-to-End Rocking Couple',
        detail: 'As cylinder 1 rises while cylinder 3 falls, the block tends to teeter slightly without a balance shaft.',
      },
      {
        title: 'Torque Gap Between Pulses',
        detail: 'Each power stroke lasts 180° while firing happens every 240°, leaving a 60° coasting pause.',
      },
    ],
    whereUsed: [
      'Toyota GR Yaris & GR Corolla (1.6L Turbo)',
      'Ford Fiesta / Focus EcoBoost & BMW Mini Cooper',
      'Triumph Street Triple & Yamaha MT-09 motorcycles',
    ],
    whatMakesItDifferent:
      'Its wide 240° firing interval prevents exhaust scavenging interference—making tiny turbo triples punch far above their displacement.',
  },
  inline_4: {
    engineType: 'Multi-Cylinder Reciprocating Piston',
    cylinderOrRotorCount: '4 Cylinders in Line',
    configuration: 'Vertical Inline Block with Flat-Plane 180° Crankshaft',
    operatingCycle: '4-Stroke Cycle (Fires every 180° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Sequential Port / Direct Injection (CRDI in Diesel mode)',
    ignitionLabel: 'Coil-on-Plug Spark (or Compression in Diesel)',
    fuelAssumptionNote:
      'Uses modern sequential fuel injection timed per cylinder; switch to Diesel tech to demonstrate compression ignition.',
    typicalApplications: 'Compact sedans, SUVs, hot hatches, motorcycles, and touring race cars',
    keyFeatures: [
      'Flat-plane 180° crankshaft moves outer pistons (#1 & #4) together opposite inner pistons (#2 & #3).',
      'Fires in 1-3-4-2 order so all four strokes—intake, compression, power, exhaust—occur simultaneously in different cylinders.',
      'Single DOHC cylinder head driven by a toothed 2:1 timing belt keeps valve control simple and rugged.',
    ],
    advantagesDetailed: [
      {
        title: 'Cost-Effective Single Head',
        detail: 'Needs only one cylinder head, one exhaust manifold, and one timing drive for four cylinders.',
      },
      {
        title: 'Compact Engine Bay Fit',
        detail: 'Fits easily sideways (transverse) between front wheels in front-wheel-drive cars.',
      },
      {
        title: 'Steady 180° Power Cadence',
        detail: 'As one piston finishes power at 180°, the next begins power immediately for continuous drive.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Secondary Vertical Buzz',
        detail: 'Connecting-rod angle asymmetry causes pistons at TDC to accelerate faster than at BDC, creating 2× crank-speed vibration.',
      },
      {
        title: 'Displacement Ceiling',
        detail: 'Above ~2.3 liters, piston mass makes secondary shaking forces uncomfortable without twin balance shafts.',
      },
    ],
    whereUsed: [
      'Honda Civic Type R, Toyota Corolla & Mazda MX-5',
      'Volkswagen Golf GTI / R & Subaru/Porsche compact turbos',
      'Superbike 1000 cc sport motorcycles',
    ],
    whatMakesItDifferent:
      'It is the world’s universal automotive benchmark—showing all four strokes happening at the exact same instant across one tidy flat-plane crank.',
  },
  inline_5: {
    engineType: 'Multi-Cylinder Reciprocating Piston',
    cylinderOrRotorCount: '5 Cylinders in Line',
    configuration: 'Vertical Inline Block with 72° Crankshaft',
    operatingCycle: '4-Stroke Cycle (Fires every 144° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Dual Port + Direct Injection (or CRDI Diesel)',
    ignitionLabel: '5-Coil Sequential Spark (or Compression in Diesel)',
    fuelAssumptionNote:
      'Modeled with direct injection; Diesel tech switches the engine to pure-air intake and high-pressure compression ignition.',
    typicalApplications: 'Performance sedans, rally legends, wagons, and commercial vans',
    keyFeatures: [
      'Five crankpins offset by 72° fire in 1-2-4-5-3 sequence every 144°.',
      'Combines 36° of continuous power stroke overlap (two cylinders pushing at once) with short enough length for transverse mounting.',
      'Generates fifth-order acoustic harmonics closely related to a V10 supercar.',
    ],
    advantagesDetailed: [
      {
        title: 'Zero Torque Dead-Zones',
        detail: 'Firing every 144° means the next cylinder starts pushing 36° before the previous power stroke ends.',
      },
      {
        title: 'Balanced Primary & Secondary Forces',
        detail: '72° spacing naturally cancels vertical primary and secondary shaking without twin balance shafts.',
      },
      {
        title: 'Iconic Half-V10 Warble',
        detail: 'Odd-numbered exhaust pulses produce one of motorsport’s most recognizable sounds.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Mild Rocking Couple',
        detail: 'Odd cylinder count leaves a small front-to-back rocking tendency managed by a single balance shaft or stiff mounts.',
      },
      {
        title: 'Tight Transverse Width',
        detail: 'Longer than an Inline-4, squeezing accessory belts and transmission clearance in front-drive bays.',
      },
    ],
    whereUsed: [
      'Audi Sport Quattro rally cars & Audi RS3 / TT RS',
      'Volvo 850R / C30 T5 & Ford Focus RS Mk2',
      'Mercedes-Benz & VW commercial diesel vans',
    ],
    whatMakesItDifferent:
      'Five cylinders bridge the gap between compact 4-cylinders and smooth 6-cylinders—delivering overlapping torque and V10-style odd harmonics.',
  },
  inline_6: {
    engineType: 'Multi-Cylinder Reciprocating Piston',
    cylinderOrRotorCount: '6 Cylinders in Line',
    configuration: 'Vertical Inline Block with 120° Mirrored Crankshaft',
    operatingCycle: '4-Stroke Cycle (Fires every 120° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'High-Precision Direct Injection (or CRDI Diesel)',
    ignitionLabel: '6-Coil Sequential Spark (or Compression in Diesel)',
    fuelAssumptionNote:
      'Assumes direct fuel injection in petrol form; switch to Diesel tech for heavy-duty compression-ignition operation.',
    typicalApplications: 'Sports coupes, luxury sedans, grand tourers, and heavy commercial trucks',
    keyFeatures: [
      'Mirrored crank layout pairs cylinders 1&6, 2&5, and 3&4 front-to-rear so all shaking forces and rocking couples cancel inherently.',
      'Fires 1-5-3-6-2-4 every 120° with 60° of continuous combustion overlap.',
      'Seven main bearings support the crankshaft between every cylinder for huge strength.',
    ],
    advantagesDetailed: [
      {
        title: 'Perfect Inherent Balance',
        detail: 'Cancels both primary and secondary vibrations mechanically—needing zero balance shafts.',
      },
      {
        title: 'Simple Cross-Flow Breathing',
        detail: 'One intake side and one exhaust side keep plumbing neat and ideal for twin-scroll turbos.',
      },
      {
        title: 'Bulletproof Bottom-End Strength',
        detail: 'Seven main bearings support high boost and heavy-duty diesel cylinder pressures effortlessly.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Long Engine Length',
        detail: 'Six cylinders in a row force longitudinal front-to-back mounting and lengthen the hood.',
      },
      {
        title: 'Crankshaft Torsional Flex',
        detail: 'Long crank length requires a tuned harmonic damper at the nose to absorb twist at high RPM.',
      },
    ],
    whereUsed: [
      'BMW M3 / M4 (S58) & Mazda/Land Rover modern straight-sixes',
      'Toyota Supra (2JZ / B58) & Nissan Skyline GT-R (RB26)',
      'Cummins & Volvo heavy highway semi-trucks',
    ],
    whatMakesItDifferent:
      'Mathematically self-balancing in both primary and secondary orders using just one cylinder head—the gold standard of inline smoothness.',
  },
  v_twin: {
    engineType: 'V-Bank Reciprocating Piston',
    cylinderOrRotorCount: '2 Cylinders in a 45° V',
    configuration: 'Single Shared Crankpin with Knife-and-Fork Rods',
    operatingCycle: '4-Stroke Cycle (315° / 405° uneven firing)',
    defaultFuelSystem: 'port_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Central Throttle-Body Port Injection (or Carburettor)',
    ignitionLabel: 'Dual-Spark Waste-Spark / Individual Coil',
    fuelAssumptionNote:
      'Assumes central V-valley port fuel injection (traditional air-cooled cruisers used a single carburettor in the same valley).',
    typicalApplications: 'Cruiser motorcycles, v-twin sportbikes, custom choppers, and utility ATVs',
    keyFeatures: [
      'Two air-cooled cylinders sit at 45° sharing a single crankshaft throw.',
      'Sharing one crankpin causes Cylinder 2 to reach top dead center 315° after Cylinder 1, followed by a 405° gap.',
      'Deep finned aluminum jugs reject heat straight to passing airflow with no radiator.',
    ],
    advantagesDetailed: [
      {
        title: 'Narrow Frame Fitment',
        detail: 'Staggering two cylinders into a tight 45° V fits smoothly between a rider’s knees.',
      },
      {
        title: 'Strong Low-RPM Torque Pulse',
        detail: 'Heavy crank flywheels and close-spaced firing pulses pull effortlessly off the line.',
      },
      {
        title: 'Minimal Plumbing',
        detail: 'Air cooling eliminates radiators, water pumps, and coolant hoses.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Characteristic Asymmetric Vibration',
        detail: '315° / 405° firing cadence and 45° bank angle leave residual shaking unless damped by rubber mounts or balance shafts.',
      },
      {
        title: 'Rear-Cylinder Heat Soak',
        detail: 'The rear cylinder sits behind the front cylinder, receiving warmer cooling air.',
      },
    ],
    whereUsed: [
      'Harley-Davidson Milwaukee-Eight & Sportster cruisers',
      'Indian Chief & Ducati/Moto Guzzi V-twins (90° cousins)',
      'Industrial turf equipment & twin-cylinder utility ATVs',
    ],
    whatMakesItDifferent:
      'Its shared single crankpin creates an intentional asymmetric 315°/405° rhythm you can literally hear and see on the crank throw.',
  },
  v6: {
    engineType: 'V-Bank Reciprocating Piston',
    cylinderOrRotorCount: '6 Cylinders (Two 3-Cyl Banks)',
    configuration: '60° V-Block with Central Intake Valley',
    operatingCycle: '4-Stroke Cycle (Fires every 120° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Direct Injection (or CRDI in Diesel mode)',
    ignitionLabel: '6-Coil Sequential Spark (or Compression in Diesel)',
    fuelAssumptionNote:
      'Uses direct fuel injection into each cylinder; Diesel tech converts intake to pure air and high-pressure compression ignition.',
    typicalApplications: 'Sports coupes, mid-size sedans, pickup trucks, and hybrid race cars',
    keyFeatures: [
      'A 60° bank angle aligns naturally with 120° crankshaft throws for even 1-2-3-4-5-6 firing.',
      'Half the length of an Inline-6, fitting comfortably in both transverse and longitudinal bays.',
      'Cool intake plenum nestles inside the V valley while hot exhaust headers exit outward.',
    ],
    advantagesDetailed: [
      {
        title: 'Compact Length & Rigid Block',
        detail: 'Short, stiff block and crank resist flex while leaving ample front crush space.',
      },
      {
        title: 'Smooth 120° Power Overlap',
        detail: 'Alternates left and right banks every 120° for seamless acceleration.',
      },
      {
        title: 'Flexible Packaging',
        detail: 'Works equally well in front-wheel-drive crossovers, twin-turbo trucks, and mid-engine supercars.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Twin Heads & Four Camshafts',
        detail: 'Requires double the cylinder heads, valve covers, and timing chains of an Inline-6.',
      },
      {
        title: 'Narrow Balance Shaft Requirement',
        detail: 'A small rocking couple along the 3-cyl banks often calls for a single balance shaft.',
      },
    ],
    whereUsed: [
      'Nissan GT-R (VR38) & Ford F-150 EcoBoost / Ford GT',
      'Alfa Romeo Giulia Quadrifoglio & Ferrari 296 GTB (120° cousin)',
      'Formula 1 1.6L Turbo-Hybrid power units (90°)',
    ],
    whatMakesItDifferent:
      'Packs six-cylinder power and 120° smoothness into a block short enough to fit sideways or mid-ship.',
  },
  v8: {
    engineType: 'V-Bank Reciprocating Piston',
    cylinderOrRotorCount: '8 Cylinders (Two 4-Cyl Banks)',
    configuration: '90° V-Block with Cross-Plane Crankshaft',
    operatingCycle: '4-Stroke Cycle (Fires every 90° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Direct / Dual Fuel Injection (CRDI in Diesel mode)',
    ignitionLabel: '8-Coil Sequential Spark (or Compression in Diesel)',
    fuelAssumptionNote:
      'Modeled with sequential direct injection; Diesel tech switches intake to pure air and auto-ignition at ~18:1 compression.',
    typicalApplications: 'Muscle cars, luxury sedans, heavy-duty trucks, and endurance racers',
    keyFeatures: [
      'Cross-plane crankpins sit at 0°, 90°, 270°, 180°—canceling both primary and secondary vibrations via heavy crank bob-weights.',
      'Fires every 90° of crank rotation in 1-8-4-3-6-5-7-2 order so two cylinders always push together.',
      'Firing two cylinders consecutively on the same bank creates the signature cross-plane V8 rumble.',
    ],
    advantagesDetailed: [
      {
        title: 'High Displacement in Short Block',
        detail: 'Matches the length of an Inline-4 while doubling cylinder count and torque.',
      },
      {
        title: 'Continuous 90° Torque Overlap',
        detail: 'Two pistons always drive the crankshaft simultaneously for effortless low-end surge.',
      },
      {
        title: 'Cross-Plane Refinement',
        detail: 'Cancels the buzzing secondary vibration common to large 4-cylinder layouts.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Wide 90° Footprint',
        detail: 'Broad cylinder banks squeeze steering columns and exhaust routing in engine bays.',
      },
      {
        title: 'Heavy Crank Counterweights',
        detail: 'Large bob-weights add rotational inertia compared to high-revving flat-plane V8s.',
      },
    ],
    whereUsed: [
      'Ford Mustang GT (Coyote) & Chevrolet Corvette (LT2)',
      'Mercedes-AMG & BMW twin-turbo luxury V8s',
      'Full-size pickup trucks and heavy-duty diesels',
    ],
    whatMakesItDifferent:
      'Its 90° cross-plane crankshaft trades light crank mass for constant 90° overlapping torque and the unmistakable V8 exhaust burble.',
  },
  v10: {
    engineType: 'Exotic V-Bank Reciprocating Piston',
    cylinderOrRotorCount: '10 Cylinders (Two 5-Cyl Banks)',
    configuration: '90° V-Block with Split-Pin 72° Crankshaft',
    operatingCycle: '4-Stroke Cycle (Fires every 72° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Dual Port + Direct Injection',
    ignitionLabel: '10-Coil High-RPM Sequential Spark',
    fuelAssumptionNote:
      'Assumes modern high-RPM petrol dual injection feeding ten individual intake runners.',
    typicalApplications: 'Exotic supercars, 1990s–2005 Formula 1 race cars, and heavy pickups',
    keyFeatures: [
      'Two 5-cylinder banks join on one crankshaft using 18° split crankpins for exact 72° firing spacing.',
      'Fires 1-6-5-10-2-7-3-8-4-9—always keeping 2 to 3 cylinders in their power stroke simultaneously.',
      'Produces razor-sharp throttle response and high-pitched fifth-order F1 harmonics.',
    ],
    advantagesDetailed: [
      {
        title: '2.5× Torque Overlap',
        detail: 'A fresh combustion pulse ignites every 72°, delivering relentless pull to 8,500+ RPM.',
      },
      {
        title: 'More Compact Than a V12',
        detail: 'Shorter block and lighter crankshaft than a 12-cylinder help mid-engine weight balance.',
      },
      {
        title: 'Legendary Acoustic Shriek',
        detail: 'Five rapid pulses per bank excite high-frequency exhaust resonance.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Rocking Couple Requires Balance Measures',
        detail: 'Five-cylinder banks create an inherent rocking moment unless countered by split crankpins or a balance shaft.',
      },
      {
        title: 'High Cost & Fuel Use',
        detail: 'Ten cylinders, forty valves, and exotic split-pin cranks are expensive to manufacture and feed.',
      },
    ],
    whereUsed: [
      'Lamborghini Huracán & Audi R8 (5.2L FSI)',
      'Lexus LFA & Porsche Carrera GT',
      'V10-era Formula 1 cars (18,000+ RPM)',
    ],
    whatMakesItDifferent:
      'Marries two Inline-5 banks onto one crank—giving supercars a 72° firing pulse and scream no V8 or V12 replicates.',
  },
  v12: {
    engineType: 'Grand Tourer V-Bank Piston Engine',
    cylinderOrRotorCount: '12 Cylinders (Two 6-Cyl Banks)',
    configuration: '60° V-Block (Two Balanced Inline-6s on One Crank)',
    operatingCycle: '4-Stroke Cycle (Fires every 60° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'High-Pressure Direct Injection',
    ignitionLabel: '12-Coil Sequential Spark (Ion-Sensing)',
    fuelAssumptionNote:
      'Assumes modern high-pressure direct injection optimized for 8,800+ RPM airflow.',
    typicalApplications: 'Flagship hypercars, luxury grand tourers, and historic aero racers',
    keyFeatures: [
      'Because a 60° V angle equals half of 120°, two perfectly balanced Inline-6 banks mate cleanly to one 6-throw crank.',
      'A cylinder ignites every 60°—keeping three power strokes overlapping at all times.',
      'Zero primary or secondary shaking forces or rocking couples anywhere in the rev range.',
    ],
    advantagesDetailed: [
      {
        title: 'Absolute Mechanical Balance',
        detail: 'Runs effortlessly from 650 RPM idle to 9,000 RPM without balance shafts.',
      },
      {
        title: 'Ripple-Free Torque Delivery',
        detail: 'Three cylinders always push the crankshaft simultaneously for turbine-like thrust.',
      },
      {
        title: 'High Breathing Area',
        detail: 'Forty-eight smaller valves allow immense high-RPM airflow without heavy single pistons.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Length, Mass & Complexity',
        detail: 'Twelve bores, four cams, and dual headers add weight, length, and cost.',
      },
      {
        title: 'High Pumping & Friction Losses',
        detail: 'Twelve sets of piston rings and bearings consume more energy at light city cruise.',
      },
    ],
    whereUsed: [
      'Ferrari 12Cilindri / Daytona SP3 & Lamborghini Revuelto',
      'Aston Martin Valkyrie & Gordon Murray T.50',
      'Rolls-Royce Phantom & Ghost flagships',
    ],
    whatMakesItDifferent:
      'Two naturally perfect Inline-6 engines sharing one crank—delivering 60° continuous overlap and unmatched mechanical harmony.',
  },
  w12: {
    engineType: 'Staggered W-Configuration Piston Engine',
    cylinderOrRotorCount: '12 Cylinders (Two 15° VR6 Banks)',
    configuration: 'Two Staggered Narrow-Angle VR6 Banks at 60°–72° W',
    operatingCycle: '4-Stroke Cycle (Fires every 60° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Dual Port + Direct Fuel Injection',
    ignitionLabel: '12-Coil Sequential Spark',
    fuelAssumptionNote:
      'Assumes dual-injection petrol fueling calibrated for compact staggered VR heads and twin turbos.',
    typicalApplications: 'Ultra-luxury grand tourers and flagship executive sedans',
    keyFeatures: [
      'Each bank zig-zags six pistons in a tight 15° V under one wide cylinder head—saving ~25% in length.',
      'Combines the short length of a V8 with the 60° firing cadence of a traditional V12.',
      'Four staggered rows share one stiff 7-bearing crankshaft.',
    ],
    advantagesDetailed: [
      {
        title: 'V12 Smoothness in V8 Length',
        detail: 'Allows all-wheel-drive luxury sedans to pack 12 cylinders cleanly over the front axle.',
      },
      {
        title: 'Continuous 60° Torque',
        detail: 'Delivers effortless, silent highway surge especially when paired with twin turbochargers.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Wide Across the Shoulders',
        detail: 'Two wide VR6 cylinder heads broaden the top width of the engine.',
      },
      {
        title: 'Uneven Intake/Exhaust Port Lengths',
        detail: 'Inner and outer staggered rows have different port paths through each shared head.',
      },
    ],
    whereUsed: [
      'Bentley Continental GT Speed, Flying Spur & Bentayga',
      'Audi A8 W12 & Volkswagen Phaeton',
      'Spyker C12 Zagato',
    ],
    whatMakesItDifferent:
      'Uses clever 15° staggered VR6 banks to fit twelve cylinders into the footprint of an ordinary V8.',
  },
  w16: {
    engineType: 'Quad-Row Hypercar Piston Engine',
    cylinderOrRotorCount: '16 Cylinders (Two 15° VR8 Banks)',
    configuration: '90° W-Block Packing Four Staggered Cylinder Rows',
    operatingCycle: '4-Stroke Cycle (Fires every 45° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Multi-Injector Direct + Port High-Flow Fueling',
    ignitionLabel: '16-Coil Ion-Sensing Spark Ignition',
    fuelAssumptionNote:
      'Assumes ultra-high-flow petrol injection feeding 64 valves under quad-turbo boost.',
    typicalApplications: 'Record-setting top-speed hypercars',
    keyFeatures: [
      'Two 8-cylinder staggered VR8 banks sit at 90° onto a single forged 8-throw crank.',
      'A cylinder ignites every 45° of rotation—keeping four pistons driving the crankshaft simultaneously.',
      'Packs 8.0 liters and 64 valves into a mid-engine bay short enough for agile handling.',
    ],
    advantagesDetailed: [
      {
        title: 'Colossal Power Potential',
        detail: 'Sixteen cylinders and four turbochargers sustain 1,500+ horsepower smoothly across the rev range.',
      },
      {
        title: 'Manageable Wheelbase Length',
        detail: 'Staggered VR8 bores avoid the absurd length an inline or conventional V16 would require.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Extreme Cooling Demand',
        detail: 'Rejecting heat from 16 boosted cylinders requires ten separate radiators and massive ducts.',
      },
      {
        title: 'Weight & Complexity',
        detail: 'Dry-sump lubrication, 64 valves, and titanium connecting rods make cost extraordinary.',
      },
    ],
    whereUsed: [
      'Bugatti Veyron 16.4 & Super Sport',
      'Bugatti Chiron, Divo, Centodieci & Mistral',
      'Bugatti Bolide track prototype',
    ],
    whatMakesItDifferent:
      'The only 16-cylinder 4-bank W engine in production hypercar history—firing every 45° with four cylinders pushing at once.',
  },
  boxer: {
    engineType: 'Horizontally Opposed Boxer Piston',
    cylinderOrRotorCount: '2 Opposed Cylinders',
    configuration: '180° Flat-Twin with Opposite Crank Throws',
    operatingCycle: '4-Stroke Cycle (Fires every 360° crank)',
    defaultFuelSystem: 'port_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Sequential Port Fuel Injection (or Carburettor)',
    ignitionLabel: 'Twin-Spark Cylinder Heads',
    fuelAssumptionNote:
      'Assumes modern port fuel injection behind each cylinder head intake valve (classic air-cooled flat-twins used twin carburettors).',
    typicalApplications: 'Adventure motorcycles, classic compact cars, and ultralight aircraft',
    keyFeatures: [
      'Left and right pistons move outward and inward together in perfect mirror symmetry like a boxer punching gloves.',
      'Primary piston inertia forces cancel horizontally across the rigid crankcase.',
      'Cylinders stick straight out into cool air and drop center of gravity close to the road.',
    ],
    advantagesDetailed: [
      {
        title: 'Low Center of Gravity',
        detail: 'Lying flat keeps heavy cylinder heads and pistons low for agile cornering balance.',
      },
      {
        title: 'Natural Primary Balance',
        detail: 'Opposing pistons cancel sideways shaking without heavy internal balance shafts.',
      },
      {
        title: 'Effortless Air Cooling',
        detail: 'Exposed cylinder fins sit cleanly in the breeze on motorcycles and light aircraft.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Greater Lateral Width',
        detail: 'Protruding cylinder heads widen the frame and limit extreme lean angles on track bikes.',
      },
      {
        title: 'Slight Rocking Couple',
        detail: 'Because cylinders are slightly offset front-to-back on separate crankpins, a gentle yaw wiggle occurs.',
      },
    ],
    whereUsed: [
      'BMW R1250GS / R1300GS & R nineT motorcycles',
      'Citroën 2CV classic economy car',
      'Ultralight & experimental sport aircraft',
    ],
    whatMakesItDifferent:
      'Instead of standing upright or in a V, its two pistons punch directly opposite each other—creating low-slung, self-balancing symmetry.',
  },
  flat_four: {
    engineType: 'Horizontally Opposed Boxer Piston',
    cylinderOrRotorCount: '4 Opposed Cylinders (2 per Side)',
    configuration: '180° Flat-Four with Individual Crank Throws',
    operatingCycle: '4-Stroke Cycle (Fires every 180° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Direct / Dual Fuel Injection (CRDI in Diesel mode)',
    ignitionLabel: '4-Coil Sequential Spark (or Compression in Diesel)',
    fuelAssumptionNote:
      'Uses modern petrol direct injection; Diesel tech demonstrates Subaru-style boxer diesel compression ignition.',
    typicalApplications: 'All-wheel-drive rally cars, agile sports coupes, and air-cooled classics',
    keyFeatures: [
      'Two opposed pairs sit flat on opposite sides of a central crankshaft, firing 1-3-2-4 every 180°.',
      'Cancels both primary and secondary reciprocating shaking forces across the horizontal plane.',
      'Short block length leaves room for symmetrical all-wheel-drive axles.',
    ],
    advantagesDetailed: [
      {
        title: 'Ultra-Low Center of Gravity',
        detail: 'Sits low in the chassis, reducing body roll and sharpening turn-in.',
      },
      {
        title: 'Balanced Primary & Secondary Forces',
        detail: 'Much smoother at high displacement than an Inline-4 without needing balance shafts.',
      },
      {
        title: 'Short Longitudinal Length',
        detail: 'Helps keep front overhang compact ahead of the front axle.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Wider Footprint & Tight Plug Access',
        detail: 'Sideways cylinder heads sit close to frame rails, making spark plug and valve servicing trickier.',
      },
      {
        title: 'Dual Head Plumbing',
        detail: 'Requires two cylinder heads, two cam banks, and long crossover exhaust piping.',
      },
    ],
    whereUsed: [
      'Subaru WRX STI, Forester & BRZ / Toyota GR86',
      'Porsche 718 Boxster & Cayman',
      'Classic Volkswagen Beetle & Type 2 Bus',
    ],
    whatMakesItDifferent:
      'Stacks two balanced Flat-Twin pairs to eliminate even secondary vibration while keeping weight tucked close to the tarmac.',
  },
  flat_six: {
    engineType: 'Horizontally Opposed Boxer Piston',
    cylinderOrRotorCount: '6 Opposed Cylinders (3 per Side)',
    configuration: '180° Flat-Six Boxer with Dry-Sump Lubrication',
    operatingCycle: '4-Stroke Cycle (Fires every 120° crank)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'High-Pressure Direct Fuel Injection',
    ignitionLabel: '6-Coil Sequential Spark',
    fuelAssumptionNote:
      'Assumes high-RPM direct petrol injection paired with individual intake plenums.',
    typicalApplications: 'Rear-engine sports cars, touring motorcycles, and piston aircraft',
    keyFeatures: [
      'Six dedicated crankpins keep opposing left and right banks punching symmetrically at all angles.',
      'Fires 1-6-2-4-3-5 every 120° with 60° of continuous combustion overlap.',
      'Eliminates both shaking forces AND horizontal rocking couples inherently.',
    ],
    advantagesDetailed: [
      {
        title: 'Razor-Low Deck Height',
        detail: 'Tucks cleanly beneath a rear engine lid or motorcycle fuel tank for unmatched stability.',
      },
      {
        title: 'Zero Vibration to 9,000 RPM',
        detail: 'Six-cylinder 120° symmetry allows blistering rev limits with dry-sump oiling.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Wide & Complex Rear Packaging',
        detail: 'Wide twin heads and six-cylinder manifolds demand specialized chassis framing.',
      },
      {
        title: 'High Oil Scavenge Needs',
        detail: 'Horizontal cylinders rely on multi-stage dry-sump pumps under high lateral G-forces.',
      },
    ],
    whereUsed: [
      'Porsche 911 GT3, Carrera & Turbo',
      'Honda Gold Wing GL1800 touring motorcycle',
      'Lycoming & Continental 6-cylinder aviation engines',
    ],
    whatMakesItDifferent:
      'Combines the mathematical perfection of a 6-cylinder 120° cadence with the ground-hugging center of gravity of a boxer.',
  },
  h_block: {
    engineType: 'Twin-Crankshaft Opposed Piston',
    cylinderOrRotorCount: '4 Cylinders (2 Upper + 2 Lower)',
    configuration: 'Two Stacked Flat-Twin Cranks Geared to Central Output',
    operatingCycle: '4-Stroke Cycle (Fires every 180° combined)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Direct Injection (CRDI in Diesel mode)',
    ignitionLabel: '4-Coil Spark (or Compression in Diesel)',
    fuelAssumptionNote:
      'Assumes direct cylinder injection; select Diesel tech to model twin-crank compression-ignition aircraft/heavy diesels.',
    typicalApplications: 'Historic high-output aero engines, experimental F1 (H-16), and compact aircraft',
    keyFeatures: [
      'Stacks two independent Flat-Twin engines one above the other inside one shared crankcase.',
      'Upper and lower crankshafts mesh via precision spur gears onto one central propeller/output shaft.',
      'Delivers four-cylinder 180° smoothness in roughly half the axial length of an Inline-4.',
    ],
    advantagesDetailed: [
      {
        title: 'Ultra-Short Stiff Cranks',
        detail: 'Two tiny cranks resist torsional twist far better than one long multi-cylinder shaft.',
      },
      {
        title: 'Compact Length',
        detail: 'Allows huge multi-cylinder configurations (like H-16 or H-24) to fit narrow nose cowlings.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Heavy Coupling Gearset & Tall Height',
        detail: 'Requires heavy synchronizing gears between cranks and four separate cylinder heads.',
      },
      {
        title: 'Complex Timing & Maintenance',
        detail: 'Four valvetrain banks make servicing and plumbing intricate.',
      },
    ],
    whereUsed: [
      'Napier Sabre (24-cylinder H-block WWII fighter engine)',
      'BRM H-16 Formula 1 powerplant',
      'Experimental twin-crank aero H-4 conversions',
    ],
    whatMakesItDifferent:
      'Uses two parallel geared crankshafts instead of one—turning stacked Flat-Twin banks into a single unified output shaft.',
  },
  radial: {
    engineType: 'Radial Air-Cooled Star Engine',
    cylinderOrRotorCount: '5 Cylinders Arranged in a 360° Circle',
    configuration: 'Single Shared Crank Throw with Master & 4 Articulating Rods',
    operatingCycle: '4-Stroke Cycle (Fires every 144° in 1-3-5-2-4 order)',
    defaultFuelSystem: 'port_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Radial Intake Ring + Port Injection (or Carburettor; CRDI in Diesel)',
    ignitionLabel: 'Magneto / Spark Ignition (or Compression in Diesel)',
    fuelAssumptionNote:
      'Assumes manifold port fuel delivery around the radial ring (classic aero radials used a central pressure carburettor); Diesel tech switches to compression ignition.',
    typicalApplications: 'Classic propeller airplanes, biplanes, and vintage rotary-wing aircraft',
    keyFeatures: [
      'All five connecting rods converge onto a single ultra-short crankshaft throw via a Master Rod and four knuckle pins.',
      'An odd number of cylinders (5) lets ignition skip every second cylinder in 1-3-5-2-4 order for even 144° spacing.',
      'Every finned cylinder faces directly into incoming propeller airflow for even cooling.',
    ],
    advantagesDetailed: [
      {
        title: 'Bulletproof Short Crankshaft',
        detail: 'A single crank throw makes the core remarkably light, stiff, and immune to torsional whip.',
      },
      {
        title: '360° Air Cooling',
        detail: 'No rear cylinders hide in hot air—no heavy water radiator or coolant plumbing needed.',
      },
      {
        title: 'Battle-Tested Reliability',
        detail: 'Can often keep flying even if a cooling fin or single cylinder is damaged.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Large Frontal Drag',
        detail: 'Wide circular star profile creates more aerodynamic drag than slim inline or V aero engines.',
      },
      {
        title: 'Lower-Cylinder Oil Pooling',
        detail: 'Oil can seep past rings into inverted bottom cylinders while parked—requiring hand-propping before start.',
      },
    ],
    whereUsed: [
      'Kinner K-5, Warner Scarab & Jacobs R-755 radial aircraft',
      'Classic Stearman & Waco biplanes',
      'Multi-row radial airliners (Pratt & Whitney Wasp)',
    ],
    whatMakesItDifferent:
      'Arranges cylinders like spokes around one central crankpin using a master-and-link rod hub, firing every second cylinder in a 1-3-5-2-4 star wave.',
  },
  opposed_piston: {
    engineType: 'Headless Opposed-Piston 2-Stroke',
    cylinderOrRotorCount: '1 Shared Cylinder / 2 Opposed Pistons',
    configuration: 'Dual Geared Cranks with 12° Exhaust Lead & Uniflow Ports',
    operatingCycle: '2-Stroke Uniflow Cycle (360° / 1 Crank Revolution)',
    defaultFuelSystem: 'direct_injection',
    defaultIgnition: 'spark',
    fuelSystemLabel: 'Central Side Direct Injection (CRDI in Diesel mode)',
    ignitionLabel: 'Central Side Spark Plug (or Compression Ignition in Diesel)',
    fuelAssumptionNote:
      'Assumes direct side fuel injection at inner dead center; Opposed-Piston engines are most famous as high-efficiency Diesels (select Diesel tech to see pure-air compression ignition!).',
    typicalApplications: 'High-efficiency heavy trucks, marine/rail diesels, and historic Junkers aero engines',
    keyFeatures: [
      'Eliminates the cylinder head, head gasket, and poppet valves completely—pistons compress directly head-to-head.',
      'Exhaust crankshaft leads the intake crankshaft by 12° so exhaust ports open early for clean blowdown.',
      'Cool intake air sweeps straight through from one end to the other (uniflow scavenging) with minimal mixing.',
    ],
    advantagesDetailed: [
      {
        title: 'Record Thermal Efficiency',
        detail: 'Removing the hot cylinder head cuts wasted combustion heat loss, pushing diesel forms past 50% efficiency.',
      },
      {
        title: 'Clean Straight-Through Scavenging',
        detail: '12° crank offset creates asymmetric timing without needing any camshafts or valves.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Two Synchronized Crankshafts',
        detail: 'Requires heavy coupling gears or long shaft linkages to unite power from both ends.',
      },
      {
        title: 'High Thermal Load on Piston Crowns',
        detail: 'Piston crowns see intense heat on every 360° turn and need dedicated oil-cooling jets.',
      },
    ],
    whereUsed: [
      'Junkers Jumo 205 high-altitude diesel aircraft',
      'Napier Deltic (triangular 3-crank) naval & locomotive diesels',
      'Achates Power modern heavy-duty commercial truck engines',
    ],
    whatMakesItDifferent:
      'Has no cylinder head at all—two pistons collide head-to-head inside one long tube while a 12° crank lead orchestrates valveless uniflow breathing.',
  },
  gas_turbine: {
    engineType: 'Continuous-Flow Turboshaft / Jet Engine',
    cylinderOrRotorCount: 'Single Continuous Axial Spool',
    configuration: 'Inlet Fan + Axial Compressor + Annular Combustor + Turbine',
    operatingCycle: 'Continuous Brayton Cycle (All 4 Phases Run Simultaneously)',
    defaultFuelSystem: 'continuous_spray',
    defaultIgnition: 'continuous_flame',
    fuelSystemLabel: 'Continuous High-Pressure Fuel Spray Nozzles',
    ignitionLabel: 'Self-Sustaining Continuous Flame (Starter Igniter Only)',
    fuelAssumptionNote:
      'Uses continuous kerosene/jet-fuel atomizing nozzles inside an annular combustor—once lit at startup, combustion stays lit continuously.',
    typicalApplications: 'Jet airliners, helicopters, M1 Abrams tank, and power-grid turbines',
    keyFeatures: [
      'All four Brayton stages happen simultaneously in separate zones along one spinning spool.',
      'Alternating rotating blades and stationary stator vanes raise air pressure ~20:1 before burning.',
      'Roughly two-thirds of rear turbine work drives the front compressor; the rest produces jet thrust or shaft torque.',
    ],
    advantagesDetailed: [
      {
        title: 'Unrivaled Power-to-Weight Ratio',
        detail: 'Continuous airflow produces immense continuous output without heavy pistons or crankcases.',
      },
      {
        title: 'Zero Reciprocating Vibration',
        detail: 'Pure single-axis rotation runs smoothly up to 48,000 RPM.',
      },
      {
        title: 'Multi-Fuel Flexibility',
        detail: 'Steady combustor flames burn Jet-A, diesel, or hydrogen cleanly once tuned.',
      },
    ],
    disadvantagesDetailed: [
      {
        title: 'Slow Throttle Spool-Up & Poor Idle Economy',
        detail: 'Takes time to accelerate the spinning spool and burns high fuel even at low power.',
      },
      {
        title: 'Exotic Superalloy Costs',
        detail: 'Single-crystal nickel blades must survive blazing combustor gas at extreme centrifugal stress.',
      },
    ],
    whereUsed: [
      'Commercial & military jet aircraft (turbofan / turboprop)',
      'Helicopter turboshafts & M1 Abrams battle tank (AGT1500)',
      'Industrial electricity generation peaker plants',
    ],
    whatMakesItDifferent:
      'Never stops and starts in intermittent strokes—it breathes, squeezes, burns, and exhausts in one uninterrupted river along a single rotating shaft.',
  },
};

export function resolveEngineTechMeta(
  info: EngineInfoProfile,
  techId: EngineTechId
): {
  fuelLabel: string;
  ignitionLabel: string;
  inductionSummary: string;
  isDiesel: boolean;
} {
  if (techId === 'diesel') {
    return {
      fuelLabel: 'Common-Rail Diesel Direct Injection (CRDI)',
      ignitionLabel: 'Compression Ignition (~18:1 Hot Air — No Spark Plug)',
      inductionSummary: 'Pure air enters on intake; fuel sprays directly at TDC into ~600°C compressed air.',
      isDiesel: true,
    };
  }
  if (techId === 'turbo') {
    return {
      fuelLabel: `${info.fuelSystemLabel} + Turbo Boost`,
      ignitionLabel: info.ignitionLabel,
      inductionSummary: 'Exhaust-driven turbocharger packs dense, intercooled air into each cylinder.',
      isDiesel: false,
    };
  }
  if (techId === 'supercharger') {
    return {
      fuelLabel: `${info.fuelSystemLabel} + Belt Blower`,
      ignitionLabel: info.ignitionLabel,
      inductionSummary: 'Crank-driven supercharger forces instant pressurized intake boost from idle.',
      isDiesel: false,
    };
  }
  if (techId === 'hybrid') {
    return {
      fuelLabel: `${info.fuelSystemLabel} + E-Motor Assist`,
      ignitionLabel: info.ignitionLabel,
      inductionSummary: 'Electric motor-generator assists crankshaft torque and captures braking energy.',
      isDiesel: false,
    };
  }
  return {
    fuelLabel: info.fuelSystemLabel,
    ignitionLabel: info.ignitionLabel,
    inductionSummary: info.fuelAssumptionNote,
    isDiesel: false,
  };
}
