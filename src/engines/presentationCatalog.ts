import { EngineId, EngineTechId, StrokePhase } from './catalog';
import { normalizeAngle } from './kinematics';
import {
  ENGINE_INFO_CATALOG,
  EngineInfoProfile,
  resolveEngineTechMeta,
} from './engineInfoCatalog';

export type PresentationFlowCue =
  | 'intake_air'
  | 'fuel_spray'
  | 'compression_squeeze'
  | 'combustion_push'
  | 'exhaust_exit'
  | 'crank_spin'
  | 'scavenge_loop';

export interface PresentationCalloutAnchor {
  componentId: string;
  label: string;
  color: string;
}

export interface PresentationStep {
  id: string;
  stepNumber: number;
  title: string;
  phase: StrokePhase;
  startAngleDeg: number;
  endAngleDeg: number;
  highlightComponents: string[];
  callouts: PresentationCalloutAnchor[];
  flowCues: PresentationFlowCue[];
  whatsHappening: string;
  theMechanics: string;
  didYouKnow: string;
}

export interface EnginePresentationBundle {
  engineId: EngineId;
  techId: EngineTechId;
  steps: PresentationStep[];
  info: EngineInfoProfile;
  fuelLabel: string;
  ignitionLabel: string;
  isDiesel: boolean;
}

type StepSeed = Omit<PresentationStep, 'stepNumber'>;

const PRESENTATION_SEEDS: Record<EngineId, StepSeed[]> = {
  four_stroke: [
    {
      id: 'intake',
      title: 'Intake Stroke',
      phase: 'intake',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['intake_valve', 'intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'AIR + FUEL IN', color: '#38BDF8' },
        { componentId: 'intake_valve', label: 'INTAKE VALVE OPEN', color: '#38BDF8' },
        { componentId: 'piston', label: 'PISTON MOVES DOWN', color: '#CBD5E1' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'The piston drops down and sucks fresh air and fuel into the empty cylinder.',
      theMechanics:
        'The 2:1 camshaft lobe pushes the intake valve open while the exhaust valve seals shut. As the piston drops toward bottom dead center, suction pulls air mixed with fuel mist past the open valve.',
      didYouKnow:
        'At highway cruise speed, this intake valve snaps open and shut over 30 times every second.',
    },
    {
      id: 'compression',
      title: 'Compression Stroke',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'intake_valve', 'exhaust_valve'],
      callouts: [
        { componentId: 'intake_valve', label: 'VALVES SEALED SHUT', color: '#FBBF24' },
        { componentId: 'piston', label: 'PISTON SQUEEZES UP', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'Both valves lock shut while the rising piston squeezes the trapped air-fuel mixture tight.',
      theMechanics:
        'With intake and exhaust valves held closed by coiled springs, the crankshaft pushes the piston upward—shrinking chamber volume roughly 10:1 so pressure and temperature surge before ignition.',
      didYouKnow:
        'In a petrol engine, squeezing the mixture too hot causes knock; diesel engines intentionally squeeze pure air ~18:1 until it glows hot enough to ignite fuel on contact.',
    },
    {
      id: 'power',
      title: 'Power / Combustion',
      phase: 'power',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['spark_plug', 'piston', 'connecting_rod', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'SPARK IGNITION', color: '#F97316' },
        { componentId: 'connecting_rod', label: 'FORCE TO CRANK', color: '#F59E0B' },
        { componentId: 'crankshaft', label: 'CRANK ROTATES', color: '#FBBF24' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'A spark lights the squeezed fuel-air charge, slamming the piston down to spin the crankshaft.',
      theMechanics:
        'Near top dead center the spark plug fires. Rapidly expanding hot gas pushes the piston downward, and the forged connecting rod converts that straight push into rotational torque on the crankshaft.',
      didYouKnow:
        'This single 180° power stroke is the only one of the four strokes that actually produces pushing force—the flywheel carries the engine through the other three.',
    },
    {
      id: 'exhaust',
      title: 'Exhaust Stroke',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_valve', 'exhaust_port', 'camshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_valve', label: 'EXHAUST VALVE OPEN', color: '#FB7185' },
        { componentId: 'exhaust_port', label: 'BURNT GAS OUT', color: '#FB7185' },
        { componentId: 'camshaft', label: '2 CRANK REVS COMPLETE', color: '#FBBF24' },
      ],
      flowCues: ['exhaust_exit'],
      whatsHappening: 'The exhaust valve opens and the rising piston sweeps spent smoke out so a fresh cycle can start.',
      theMechanics:
        'The exhaust cam lobe opens the exhaust valve as the piston rises one final time. Once it reaches the top at 720° (two full crankshaft revolutions), the exhaust valve closes and Intake starts again.',
      didYouKnow:
        'A conventional 4-stroke engine always takes 2 full crankshaft turns (720°) and 1 full camshaft turn (360°) to complete all four steps.',
    },
  ],

  two_stroke: [
    {
      id: 'compression',
      title: 'Upward Movement & Compression',
      phase: 'compression',
      startAngleDeg: 245,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'reed_valve'],
      callouts: [
        { componentId: 'piston', label: 'SEALS PORTS & COMPRESSES', color: '#FBBF24' },
        { componentId: 'reed_valve', label: 'REED OPENS: CRANKCASE INTAKE', color: '#38BDF8' },
      ],
      flowCues: ['compression_squeeze', 'intake_air', 'fuel_spray'],
      whatsHappening: 'As the piston rises to squeeze fuel-air above it, suction underneath pulls fresh mixture into the crankcase.',
      theMechanics:
        'Climbing past the cylinder wall ports seals the upper combustion dome for compression. At the same time, low pressure beneath the piston bends open the one-way reed valve, drawing carburetted air-fuel-oil mist into the crankcase.',
      didYouKnow:
        'A 2-stroke piston acts as a double-sided pump—working above and below its crown simultaneously.',
    },
    {
      id: 'power',
      title: 'Combustion & Power',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 125,
      highlightComponents: ['spark_plug', 'piston', 'connecting_rod', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'SPARK EVERY TURN', color: '#F97316' },
        { componentId: 'piston', label: 'PRE-COMPRESSES CRANKCASE', color: '#38BDF8' },
        { componentId: 'crankshaft', label: '360° POWER PULSE', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Ignition blasts the piston downward to turn the crankshaft while squeezing fresh mixture underneath.',
      theMechanics:
        'The spark plug fires right before top dead center. High-pressure gas drives the piston down, turning the crank—while the piston’s underside slams the reed valve shut and pressurizes the waiting charge in the crankcase.',
      didYouKnow:
        'Because it fires every single crankshaft revolution instead of every second turn, a 2-stroke packs huge punch for its tiny size.',
    },
    {
      id: 'exhaust',
      title: 'Exhaust & Transfer Scavenging',
      phase: 'exhaust',
      startAngleDeg: 125,
      endAngleDeg: 245,
      highlightComponents: ['exhaust_port', 'transfer_port', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'EXHAUST OPENS FIRST', color: '#FB7185' },
        { componentId: 'transfer_port', label: 'TRANSFER PUSHES EXHAUST OUT', color: '#38BDF8' },
      ],
      flowCues: ['exhaust_exit', 'scavenge_loop'],
      whatsHappening: 'Fresh pressurized mixture shoots up the transfer port, pushing burnt exhaust gas straight out the exhaust port.',
      theMechanics:
        'Near the bottom of the stroke, the piston uncovers the higher exhaust port to drop cylinder pressure, then uncovers the side transfer port. Fresh crankcase charge sweeps upward in a loop—overlapping exhaust and intake in just 1 crankshaft turn (360°).',
      didYouKnow:
        'This overlap lets dirt bikes run with zero valves or camshafts, though tuned expansion-chamber exhaust pipes are needed to bounce escaping fuel back in.',
    },
  ],

  wankel: [
    {
      id: 'intake',
      title: 'Intake Chamber Expands',
      phase: 'intake',
      startAngleDeg: 660,
      endAngleDeg: 990,
      highlightComponents: ['intake_port', 'rotor', 'apex_seals'],
      callouts: [
        { componentId: 'intake_port', label: 'PERIPHERAL INTAKE PORT', color: '#38BDF8' },
        { componentId: 'rotor', label: 'CHAMBER 1 EXPANDS', color: '#38BDF8' },
        { componentId: 'apex_seals', label: 'APEX SEALS SLIDE', color: '#FBBF24' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'As the triangular rotor orbits, one flank opens wide past the intake port and draws in air and fuel.',
      theMechanics:
        'Watch Chamber 1 on the left side: the rotor’s tip sweeps past the open intake port while the gap between rotor face and figure-8 housing grows, pulling fresh mixture inside with zero intake valves.',
      didYouKnow:
        'While Chamber 1 breathes in, the other two flanks of the very same rotor are compressing and exhausting simultaneously!',
    },
    {
      id: 'compression',
      title: 'Compression in the Waist',
      phase: 'compression',
      startAngleDeg: 990,
      endAngleDeg: 105,
      highlightComponents: ['rotor', 'apex_seals'],
      callouts: [
        { componentId: 'rotor', label: 'VOLUME SHRINKS AT WAIST', color: '#FBBF24' },
        { componentId: 'apex_seals', label: 'SEALED CRESCENT POCKET', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'The rotor traps the air-fuel pocket and squeezes it tightly against the narrow pinched side of the housing.',
      theMechanics:
        'Once the trailing apex seal passes the intake opening, spring-loaded carbon-ceramic apex seals isolate Chamber 1 and compress the trapped mixture into a slim crescent along the right waist.',
      didYouKnow:
        'Apex seals do the exact sealing job that piston rings do inside a conventional cylinder.',
    },
    {
      id: 'power',
      title: 'Combustion & Expansion',
      phase: 'power',
      startAngleDeg: 105,
      endAngleDeg: 390,
      highlightComponents: ['spark_plug', 'rotor', 'eccentric_shaft', 'stationary_gear'],
      callouts: [
        { componentId: 'spark_plug', label: 'TWIN SPARK PLUGS FIRE', color: '#F97316' },
        { componentId: 'eccentric_shaft', label: 'SHAFT SPINS 3× ROTOR', color: '#F59E0B' },
        { componentId: 'stationary_gear', label: 'PHASING GEARSET', color: '#CBD5E1' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Twin spark plugs fire the crescent pocket, pushing the off-center rotor flank to spin the output shaft.',
      theMechanics:
        'Leading and trailing spark plugs ignite the long crescent chamber cleanly. Expanding gas pushes the rotor’s curved flank off-center around the eccentric lobe—spinning the output shaft three times faster than the rotor.',
      didYouKnow:
        'Because one rotor rev equals 3 eccentric shaft revs (1,080°), every full shaft turn delivers a power pulse!',
    },
    {
      id: 'exhaust',
      title: 'Exhaust Sweep',
      phase: 'exhaust',
      startAngleDeg: 390,
      endAngleDeg: 660,
      highlightComponents: ['exhaust_port', 'rotor', 'apex_seals'],
      callouts: [
        { componentId: 'exhaust_port', label: 'EXHAUST PORT UNCOVERED', color: '#FB7185' },
        { componentId: 'rotor', label: 'ROTARY SWEEP OUT', color: '#FB7185' },
      ],
      flowCues: ['exhaust_exit'],
      whatsHappening: 'The orbiting rotor tip uncovers the exhaust port and sweeps burnt gas straight out of the housing.',
      theMechanics:
        'No exhaust valve or camshaft opens—the leading apex seal itself uncovers the bottom-left exhaust port so shrinking chamber volume pushes spent gas cleanly out before Chamber 1 returns to intake.',
      didYouKnow:
        'A single-rotor Wankel achieves all four phases using only two primary moving pieces: the rotor and the eccentric shaft.',
    },
  ],

  twin_rotor: [
    {
      id: 'intake',
      title: 'Rotor 1 Intake / Rotor 2 Compression',
      phase: 'intake',
      startAngleDeg: 660,
      endAngleDeg: 990,
      highlightComponents: ['intake_port', 'rotor', 'apex_seals'],
      callouts: [
        { componentId: 'intake_port', label: 'ROTOR 1 DRAWS CHARGE', color: '#38BDF8' },
        { componentId: 'rotor', label: '180° PHASED ROTORS', color: '#CBD5E1' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'While Rotor 1 breathes in fresh mixture, Rotor 2 on the opposite throw squeezes its chamber tight.',
      theMechanics:
        'Two triangular rotors ride on eccentric lobes placed 180° apart. Their opposing orbital motion balances radial shaking forces naturally across the central shaft.',
      didYouKnow:
        'Mazda’s famous 13B twin-rotor delivers a combustion pulse every 180° of shaft rotation—matching a 4-cylinder piston engine.',
    },
    {
      id: 'compression',
      title: 'Rotor 1 Squeezes / Rotor 2 Fires',
      phase: 'compression',
      startAngleDeg: 990,
      endAngleDeg: 105,
      highlightComponents: ['rotor', 'apex_seals', 'eccentric_shaft'],
      callouts: [
        { componentId: 'rotor', label: 'R1 COMPRESSES / R2 POWERS', color: '#FBBF24' },
        { componentId: 'eccentric_shaft', label: 'BALANCED ECCENTRIC LOAD', color: '#F59E0B' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'Rotor 1 pinches its pocket against the housing waist just as Rotor 2 delivers its opposite power impulse.',
      theMechanics:
        'Six working chambers across two housings run staggered phases simultaneously, keeping torque flowing smoothly without heavy piston flywheels.',
      didYouKnow:
        'Each rotor spins at just one-third of tachometer RPM—so at 9,000 RPM on the dash, the rotors themselves turn at only 3,000 RPM.',
    },
    {
      id: 'power',
      title: 'Rotor 1 Ignites (180° Cadence)',
      phase: 'power',
      startAngleDeg: 105,
      endAngleDeg: 390,
      highlightComponents: ['spark_plug', 'rotor', 'eccentric_shaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'ROTOR 1 TWIN SPARK', color: '#F97316' },
        { componentId: 'eccentric_shaft', label: 'FIRING EVERY 180° SHAFT', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Twin spark plugs fire Rotor 1 just half a shaft turn after Rotor 2, sustaining relentless rotary pull.',
      theMechanics:
        'Expanding gas pushes Rotor 1’s flank while Rotor 2’s flank finishes its expansion—producing silky, vibration-free high-RPM acceleration.',
      didYouKnow:
        'The 4-rotor Mazda 787B screamed to victory at the 1991 24 Hours of Le Mans using this exact modular rotor principle.',
    },
    {
      id: 'exhaust',
      title: 'Alternating Peripheral Exhaust',
      phase: 'exhaust',
      startAngleDeg: 390,
      endAngleDeg: 660,
      highlightComponents: ['exhaust_port', 'rotor', 'stationary_gear'],
      callouts: [
        { componentId: 'exhaust_port', label: 'HIGH-ENERGY EXHAUST', color: '#FB7185' },
        { componentId: 'stationary_gear', label: '3:1 PHASING GEAR', color: '#CBD5E1' },
      ],
      flowCues: ['exhaust_exit'],
      whatsHappening: 'Hot exhaust pulses shoot straight out the uncovered peripheral ports, ready to spin twin turbochargers.',
      theMechanics:
        'Because there are no exhaust valves blocking flow, fast exhaust pulses exit directly from both housings into the exhaust manifold.',
      didYouKnow:
        'Twin-rotor engines produce notably hotter exhaust than piston engines because combustion repeats every single shaft turn in the same housing zone.',
    },
  ],

  boxer: [
    {
      id: 'intake',
      title: 'Right Power / Left Intake',
      phase: 'intake',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['intake_port', 'spark_plug', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'LEFT INTAKE & AIR-FUEL', color: '#38BDF8' },
        { componentId: 'spark_plug', label: 'RIGHT BANK FIRES', color: '#F97316' },
        { componentId: 'piston', label: 'OPPOSED OUTWARD PUNCH', color: '#CBD5E1' },
      ],
      flowCues: ['intake_air', 'fuel_spray', 'combustion_push'],
      whatsHappening: 'Both horizontal pistons punch outward together—the right cylinder fires while the left breathes in.',
      theMechanics:
        'Opposing crank throws push the left and right pistons away from the center crankshaft simultaneously. Left intake valves open to pull air and fuel in while expanding gas drives the right piston outward.',
      didYouKnow:
        'It is called a "boxer" because opposing pistons punch toward and away from each other like a boxer’s gloves.',
    },
    {
      id: 'compression',
      title: 'Left Compresses / Right Exhausts',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'exhaust_port'],
      callouts: [
        { componentId: 'piston', label: 'PISTONS CONVERGE INWARD', color: '#FBBF24' },
        { componentId: 'exhaust_port', label: 'RIGHT EXHAUST OUT', color: '#FB7185' },
      ],
      flowCues: ['compression_squeeze', 'exhaust_exit'],
      whatsHappening: 'Both pistons travel inward toward the center—squeezing the left charge while pushing right exhaust out.',
      theMechanics:
        'As both pistons mirror each other moving inward, their horizontal inertia forces cancel out across the split aluminum crankcase, keeping vibration minimal without balance shafts.',
      didYouKnow:
        'Sticking cylinders flat sideways drops the engine’s center of gravity way down for confident motorcycle and sports-car cornering.',
    },
    {
      id: 'power',
      title: 'Left Fires / Right Intakes',
      phase: 'power',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['spark_plug', 'piston', 'connecting_rod', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'LEFT SPARK IGNITES (360°)', color: '#F97316' },
        { componentId: 'crankshaft', label: 'BALANCED CRANK TORQUE', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'intake_air', 'crank_spin'],
      whatsHappening: 'Exactly one turn after the right cylinder, the left cylinder ignites and punches both pistons outward again.',
      theMechanics:
        'Alternating power strokes every 360° give the Flat-Twin an even firing cadence while the right head opens its intake valve to begin its next cycle.',
      didYouKnow:
        'BMW has built Flat-Twin boxer motorcycles continuously since the 1923 R32—over a century of air- and liquid-cooled evolution.',
    },
    {
      id: 'exhaust',
      title: 'Left Exhausts / Right Compresses',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'exhaust_port', label: 'LEFT EXHAUST CLEARS', color: '#FB7185' },
        { componentId: 'piston', label: 'RIGHT SQUEEZES FOR NEXT TURN', color: '#FBBF24' },
      ],
      flowCues: ['exhaust_exit', 'compression_squeeze'],
      whatsHappening: 'Both pistons converge inward once more—clearing left exhaust while preparing the right cylinder to fire.',
      theMechanics:
        'Reaching 720° completes two crankshaft revolutions across both horizontal cylinder banks with continuous primary force cancellation.',
      didYouKnow:
        'In aircraft and motorcycles, hanging both cylinder heads out into the breeze makes air cooling naturally uniform.',
    },
  ],

  radial: [
    {
      id: 'power',
      title: 'Master Cylinder #1 Fires (0°)',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 144,
      highlightComponents: ['spark_plug', 'master_rod', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'spark_plug', label: 'CYL #1 FIRES (TOP)', color: '#F97316' },
        { componentId: 'master_rod', label: 'MASTER & 4 LINK RODS', color: '#F59E0B' },
        { componentId: 'crankshaft', label: 'SINGLE SHARED THROW', color: '#FBBF24' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Top Cylinder #1 fires and pushes the master rod, turning the single central crankshaft throw.',
      theMechanics:
        'Five pistons radiate around one shared crankpin. Cylinder #1 holds the heavy Master Connecting Rod, while four articulated link rods pivot on knuckle pins around its big-end hub.',
      didYouKnow:
        'Using one single crank throw makes a radial crankshaft short, light, and nearly unbreakable inside propeller airplanes.',
    },
    {
      id: 'compression',
      title: 'Star Skip: Cylinder #3 Fires (144°)',
      phase: 'compression',
      startAngleDeg: 144,
      endAngleDeg: 288,
      highlightComponents: ['master_rod', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'piston', label: 'EVERY 2ND CYL FIRES (1-3-5-2-4)', color: '#FBBF24' },
        { componentId: 'crankshaft', label: '144° FIRING INTERVAL', color: '#F59E0B' },
      ],
      flowCues: ['compression_squeeze', 'combustion_push'],
      whatsHappening: 'Instead of firing neighbor #2, spark skips across the star to Cylinder #3 every 144°.',
      theMechanics:
        'Because each cylinder runs a 720° 4-stroke cycle, an odd cylinder count (5) lets ignition hop over every second cylinder—giving smooth 144° power intervals around the ring.',
      didYouKnow:
        'Nearly all 4-stroke single-row radial engines have an odd number of cylinders (3, 5, 7, or 9) specifically so they can fire every second cylinder.',
    },
    {
      id: 'intake',
      title: 'Cyl #5 Fires & Star Breathing (288°)',
      phase: 'intake',
      startAngleDeg: 288,
      endAngleDeg: 432,
      highlightComponents: ['intake_port', 'piston', 'master_rod'],
      callouts: [
        { componentId: 'intake_port', label: 'RADIAL INTAKE & EXHAUST', color: '#38BDF8' },
        { componentId: 'master_rod', label: 'ARTICULATING KNUCKLES', color: '#F59E0B' },
      ],
      flowCues: ['intake_air', 'fuel_spray', 'combustion_push'],
      whatsHappening: 'Cylinder #5 fires next while other cylinders around the circle open overhead valves to draw air and fuel.',
      theMechanics:
        'A central cam ring actuates pushrods up each finned cylinder head so every piston cleanly runs intake, compression, power, and exhaust around the star.',
      didYouKnow:
        'Before starting a parked radial plane, pilots often turn the propeller by hand to make sure oil hasn’t pooled in the bottom cylinders.',
    },
    {
      id: 'exhaust',
      title: 'Cyl #2 & #4 Complete 1-3-5-2-4 (432°–720°)',
      phase: 'exhaust',
      startAngleDeg: 432,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'COLLECTOR RING EXHAUST', color: '#FB7185' },
        { componentId: 'crankshaft', label: 'CONTINUOUS PROP TORQUE', color: '#FBBF24' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Cylinders #2 and #4 finish the 1-3-5-2-4 star wave while spent gases sweep out into the exhaust ring.',
      theMechanics:
        'With five evenly spaced 144° firings per 720° cycle, the propeller itself acts as the flywheel—keeping thrust steady and cooling air flowing across every cylinder fin.',
      didYouKnow:
        'Even if one cylinder is damaged, radial aircraft often limp safely home because every cylinder sits exposed around the hub.',
    },
  ],

  inline_3: [
    {
      id: 'power',
      title: 'Cyl #1 Power & 120° Crank Start',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 240,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'CYL #1 FIRES (0°)', color: '#F97316' },
        { componentId: 'crankshaft', label: '120° CRANK THROWS', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Cylinder #1 fires to kick off the 1-2-3 beat while Cylinders #2 and #3 trail 120° behind on the crank.',
      theMechanics:
        'Three crankpins spaced 120° apart mean only one piston reaches top dead center at a time, leaving clean 240° gaps between firing pulses.',
      didYouKnow:
        'Because no two exhaust valves overlap, turbo Inline-3 engines spool up remarkably quickly with minimal exhaust backpressure.',
    },
    {
      id: 'compression',
      title: 'Cyl #2 Power & #3 Compression',
      phase: 'compression',
      startAngleDeg: 240,
      endAngleDeg: 480,
      highlightComponents: ['piston', 'connecting_rod', 'intake_valve'],
      callouts: [
        { componentId: 'piston', label: 'CYL #2 FIRES (240°)', color: '#FBBF24' },
        { componentId: 'intake_valve', label: 'CYL #1 BREATHES FRESH AIR', color: '#38BDF8' },
      ],
      flowCues: ['compression_squeeze', 'intake_air', 'fuel_spray'],
      whatsHappening: 'Cylinder #2 ignites 240° after #1 as Cylinder #3 squeezes upward toward ignition.',
      theMechanics:
        'While end pistons #1 and #3 move opposite each other, a small counter-rotating balance shaft often cancels the gentle rocking motion across the block.',
      didYouKnow:
        'Hot hatches like the Toyota GR Corolla extract 300 horsepower from just three cylinders.',
    },
    {
      id: 'intake',
      title: 'Cyl #3 Power & Intake Charge',
      phase: 'intake',
      startAngleDeg: 480,
      endAngleDeg: 600,
      highlightComponents: ['intake_valve', 'piston', 'camshaft'],
      callouts: [
        { componentId: 'camshaft', label: 'DOHC VALVETRAIN', color: '#38BDF8' },
        { componentId: 'piston', label: 'CYL #3 FIRES (480°)', color: '#F97316' },
      ],
      flowCues: ['intake_air', 'fuel_spray', 'combustion_push'],
      whatsHappening: 'Cylinder #3 fires at 480° while the earlier cylinders open intake valves to reload fresh air and fuel.',
      theMechanics:
        'Direct injectors atomize fuel straight into each chamber as overhead cams sequence the twelve poppet valves cleanly across all three cylinders.',
      didYouKnow:
        'Inline-3 engines share the exact firing beat of half a smooth Inline-6—giving them a throaty, musical triple growl.',
    },
    {
      id: 'exhaust',
      title: 'Clean Exhaust Scavenging',
      phase: 'exhaust',
      startAngleDeg: 600,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_valve', 'crankshaft', 'flywheel'],
      callouts: [
        { componentId: 'exhaust_valve', label: 'NON-OVERLAPPING EXHAUST', color: '#FB7185' },
        { componentId: 'flywheel', label: 'SMOOTHS 60° TORQUE GAP', color: '#94A3B8' },
      ],
      flowCues: ['exhaust_exit'],
      whatsHappening: 'Cylinder #3 finishes clearing exhaust cleanly as flywheel momentum brings #1 back to the top.',
      theMechanics:
        'Each 180° power stroke finishes before the next fires at 240°, so exhaust pulses never collide inside the header.',
      didYouKnow:
        'Fewer pistons mean fewer friction-generating rings—helping 3-cylinders sip less fuel at city speeds.',
    },
  ],

  inline_4: [
    {
      id: 'power',
      title: 'All 4 Strokes At Once: Cyl #1 Fires',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'CYL #1 FIRES (0°)', color: '#F97316' },
        { componentId: 'piston', label: 'OUTER #1/#4 & INNER #2/#3', color: '#CBD5E1' },
      ],
      flowCues: ['combustion_push', 'intake_air', 'crank_spin'],
      whatsHappening: 'Cylinder #1 fires while the other three cylinders run exhaust, compression, and intake at the exact same instant.',
      theMechanics:
        'On a flat-plane 180° crankshaft, outer pistons #1 & #4 always rise and fall together while inner pistons #2 & #3 move opposite them—delivering one power stroke every 180° in 1-3-4-2 order.',
      didYouKnow:
        'Inline-4 engines power more cars worldwide than any other engine layout ever invented.',
    },
    {
      id: 'compression',
      title: '1-3-4-2 Cadence: Cyl #3 Fires (180°)',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['timing_belt', 'camshaft', 'piston'],
      callouts: [
        { componentId: 'timing_belt', label: '2:1 TOOTHED TIMING BELT', color: '#FBBF24' },
        { componentId: 'camshaft', label: 'DOHC VALVES IN SYNC', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze', 'combustion_push'],
      whatsHappening: 'Cylinder #3 fires next at 180° while the toothed timing belt keeps overhead cams locked at half crank speed.',
      theMechanics:
        'Firing 1-3-4-2 spreads combustion loads evenly down the block instead of slamming adjacent ends back-to-back.',
      didYouKnow:
        'That cogged timing belt guarantees pistons and open valves never collide—a broken belt on an interference engine causes instant valve bends.',
    },
    {
      id: 'intake',
      title: 'Second Crank Turn: Cyl #4 Fires (360°)',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_valve', 'piston', 'connecting_rod'],
      callouts: [
        { componentId: 'intake_valve', label: 'CYL #1 DRAWS FRESH MIX', color: '#38BDF8' },
        { componentId: 'connecting_rod', label: 'CYL #4 DRIVES CRANK', color: '#F97316' },
      ],
      flowCues: ['intake_air', 'fuel_spray', 'combustion_push'],
      whatsHappening: 'As Cylinder #1 drops to inhale fresh air and fuel, Cylinder #4 ignites to keep pushing the crankshaft.',
      theMechanics:
        'With 180° between firings, there is zero dead gap in crank torque—handing off push cleanly from cylinder to cylinder.',
      didYouKnow:
        'Above ~2.0 liters, Inline-4s pick up a natural vertical buzz because rods tilt sideways slightly differently at TDC vs BDC.',
    },
    {
      id: 'exhaust',
      title: 'Cyl #2 Finishes 1-3-4-2 & Flywheel Smoothing',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_valve', 'flywheel', 'crankshaft'],
      callouts: [
        { componentId: 'exhaust_valve', label: '4-INTO-1 EXHAUST EXIT', color: '#FB7185' },
        { componentId: 'flywheel', label: 'FLYWHEEL INERTIA', color: '#94A3B8' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Cylinder #2 fires last while exhaust flows out the header and the heavy flywheel smooths rotation.',
      theMechanics:
        'At 720° all four cylinders have finished all four strokes, feeding steady torque through the bolted flywheel into the transmission.',
      didYouKnow:
        'A light flywheel makes an Inline-4 rev snap-fast; a heavier flywheel makes city starts smooth and easy.',
    },
  ],

  inline_5: [
    {
      id: 'power',
      title: '36° Torque Overlap: Cyl #1 Fires',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 144,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'CYL #1 FIRES (0°)', color: '#F97316' },
        { componentId: 'crankshaft', label: '72° CRANK PINS', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Cylinder #1 fires while the previous cylinder is still pushing—giving 36° of overlapping power.',
      theMechanics:
        'Five cylinders across 720° fire every 144°. Since every power stroke lasts 180°, two cylinders push together for 36° at every handoff.',
      didYouKnow:
        'Audi’s rally-dominating Quattro Group B cars made the 5-cylinder warble legendary across snow and gravel.',
    },
    {
      id: 'compression',
      title: 'Cyl #2 & #4 Cascade (144°–288°)',
      phase: 'compression',
      startAngleDeg: 144,
      endAngleDeg: 432,
      highlightComponents: ['piston', 'camshaft', 'connecting_rod'],
      callouts: [
        { componentId: 'piston', label: '1-2-4-5-3 CADENCE', color: '#FBBF24' },
        { componentId: 'camshaft', label: '20-VALVE DOHC HEAD', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze', 'combustion_push'],
      whatsHappening: 'Cylinders #2 and #4 fire in quick succession down the 72° crankpins.',
      theMechanics:
        'Spacing five throws at 72° cancels vertical primary and secondary piston shaking forces cleanly without bulky twin balance shafts.',
      didYouKnow:
        'An Inline-5 is effectively one full bank of an exotic Lamborghini or Formula 1 V10 engine.',
    },
    {
      id: 'intake',
      title: 'Cyl #5 Fires & Odd Breathing (432°)',
      phase: 'intake',
      startAngleDeg: 432,
      endAngleDeg: 576,
      highlightComponents: ['intake_valve', 'piston', 'timing_belt'],
      callouts: [
        { componentId: 'intake_valve', label: 'FIVE STAGGERED INTAKES', color: '#38BDF8' },
        { componentId: 'timing_belt', label: '2:1 TIMING DRIVE', color: '#FBBF24' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Cylinder #5 ignites at 432° while intake strokes stagger unevenly down the intake manifold.',
      theMechanics:
        'Five staggered intake gulps and exhaust pulses every two turns excite rich fifth-order sound waves.',
      didYouKnow:
        'Its compact block is just short enough to fit sideways under the hood of compact hot hatches.',
    },
    {
      id: 'exhaust',
      title: 'Cyl #3 Finishes 1-2-4-5-3 (576°–720°)',
      phase: 'exhaust',
      startAngleDeg: 576,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_valve', 'flywheel', 'crankshaft'],
      callouts: [
        { componentId: 'exhaust_valve', label: '5-INTO-1 HEADER HOWL', color: '#FB7185' },
        { componentId: 'flywheel', label: 'CONTINUOUS THRUST', color: '#94A3B8' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Cylinder #3 fires at 576° as spent gases merge out the 5-into-1 exhaust header.',
      theMechanics:
        'Two full crank revolutions complete the five-cylinder cycle with zero torque drop-outs.',
      didYouKnow:
        'Commercial vans also love 5-cylinder diesels for strong mid-range pull without V6 packaging width.',
    },
  ],

  inline_6: [
    {
      id: 'power',
      title: 'Mirror Symmetry: Cyl #1 Fires (0°)',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: '60° POWER OVERLAP', color: '#F97316' },
        { componentId: 'crankshaft', label: 'MIRRORED 120° CRANK', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Cylinder #1 fires while front and rear pistons mirror each other—canceling engine vibration completely.',
      theMechanics:
        'Cylinders #1 & #6, #2 & #5, and #3 & #4 move in exact front-to-back mirror pairs on a 7-bearing crankshaft, eliminating both shaking forces and rocking couples.',
      didYouKnow:
        'Because it cancels both primary and secondary vibrations naturally, an Inline-6 is smooth enough to balance a coin on edge at idle.',
    },
    {
      id: 'compression',
      title: '1-5-3-6-2-4 Seamless Cadence',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'camshaft', 'timing_belt'],
      callouts: [
        { componentId: 'piston', label: 'FIRES EVERY 120° CRANK', color: '#FBBF24' },
        { componentId: 'camshaft', label: '24-VALVE SINGLE HEAD', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze', 'combustion_push'],
      whatsHappening: 'Cylinders #5 and #3 fire just 120° apart so power overlaps smoothly without a ripple.',
      theMechanics:
        'Six cylinders across 720° deliver 60° of combustion overlap at every single handoff—giving an unmistakable silky, turbine-like surge.',
      didYouKnow:
        'Heavy semi-trucks favor Inline-6 diesels because 7 main bearings can handle enormous boost for over a million miles.',
    },
    {
      id: 'intake',
      title: 'Rear Half Fires: Cyl #6 (360°)',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_valve', 'piston', 'connecting_rod'],
      callouts: [
        { componentId: 'intake_valve', label: 'CROSS-FLOW INTAKE', color: '#38BDF8' },
        { componentId: 'piston', label: 'CYL #6 MIRRORS #1', color: '#F97316' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Cylinder #6 fires at the second turn while #1 draws in cool air and direct-injected fuel.',
      theMechanics:
        'All six intakes sit cleanly on one side of a single cylinder head while exhaust exits the other side—keeping plumbing uncluttered.',
      didYouKnow:
        'Legendary icons like the BMW M3, Toyota Supra 2JZ, and Nissan Skyline GT-R all owe their high-RPM poise to Inline-6 symmetry.',
    },
    {
      id: 'exhaust',
      title: 'Cyl #2 & #4 Finish 1-5-3-6-2-4',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_valve', 'flywheel', 'crankshaft'],
      callouts: [
        { componentId: 'exhaust_valve', label: 'CLEAN TWIN-SCROLL EXIT', color: '#FB7185' },
        { componentId: 'flywheel', label: 'SMOOTH OUTPUT SHAFT', color: '#94A3B8' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Cylinders #2 and #4 wrap up the cycle as exhaust merges cleanly in pairs of three.',
      theMechanics:
        'Front three cylinders (1-2-3) and rear three (4-5-6) never overlap exhaust within their trio, ideal for twin-scroll turbocharging.',
      didYouKnow:
        'The only major drawback of an Inline-6 is its long front-to-back length—requiring a longer hood than a V6.',
    },
  ],

  v_twin: [
    {
      id: 'power',
      title: 'Cyl #1 Fires on Shared Crankpin (0°)',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'connecting_rod', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'CYL #1 FIRES (0°)', color: '#F97316' },
        { componentId: 'crankshaft', label: 'ONE SHARED CRANKPIN', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'The left/rear cylinder fires first, driving a single crankpin shared by both V-angled connecting rods.',
      theMechanics:
        'Because both rods ride side-by-side on one shared crankpin inside a 45° V, the engine stays super narrow while generating strong low-end torque.',
      didYouKnow:
        'Deep cooling fins on both barrels shed heat straight into passing air without needing a heavy radiator.',
    },
    {
      id: 'compression',
      title: 'Central V-Valley Intake & Compression',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 315,
      highlightComponents: ['intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'CENTRAL V INTAKE TRACT', color: '#38BDF8' },
        { componentId: 'piston', label: 'CYL #2 COMPRESSES TO TDC', color: '#FBBF24' },
      ],
      flowCues: ['intake_air', 'fuel_spray', 'compression_squeeze'],
      whatsHappening: 'Cool air and fuel drop down the central V-valley while the second piston compresses toward top dead center.',
      theMechanics:
        'Sitting between the 45° cylinders, a single throttle body feeds short intake tracts into both cylinder heads.',
      didYouKnow:
        'Look closely at the crankpin: Cylinder #2 reaches top dead center 45° sooner than a full turn—at 315° instead of 360°!',
    },
    {
      id: 'intake',
      title: 'Cyl #2 Fires Just 315° Later',
      phase: 'intake',
      startAngleDeg: 315,
      endAngleDeg: 495,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: '315° QUICK SECOND BANG', color: '#F97316' },
        { componentId: 'crankshaft', label: 'UNEVEN 315° / 405° BEAT', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Cylinder #2 fires only 315° after Cylinder #1—creating the famous quick double-thump of a cruiser motorcycle.',
      theMechanics:
        'Because both rods share one throw 45° apart, power intervals alternate 315° and 405° rather than an even 360°/360°.',
      didYouKnow:
        'That 315°/405° uneven timing is what creates the iconic "potato-potato" idle rhythm of classic 45° V-Twins.',
    },
    {
      id: 'exhaust',
      title: '405° Coasting Gap & Exhaust Exit',
      phase: 'exhaust',
      startAngleDeg: 495,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'SWEPT EXHAUST HEADERS', color: '#FB7185' },
        { componentId: 'crankshaft', label: '405° FLYWHEEL COAST', color: '#94A3B8' },
      ],
      flowCues: ['exhaust_exit'],
      whatsHappening: 'After both bangs, a longer 405° coasting pause lets exhaust clear out before Cylinder #1 fires again.',
      theMechanics:
        'Heavy crankshaft flywheels carry momentum cleanly across the 405° gap while swept pipes route hot exhaust away from the rider.',
      didYouKnow:
        'A 90° L-Twin (like Ducati uses) spaces firing to 270°/450° while achieving near-perfect primary mechanical balance.',
    },
  ],

  v6: [
    {
      id: 'power',
      title: '60° Even-Fire: Left Bank #1 Fires (0°)',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'EVEN 120° FIRING', color: '#F97316' },
        { componentId: 'crankshaft', label: '60° V6 GEOMETRY', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Left Bank #1 fires first, followed smoothly 120° later by Right Bank #2 across the 60° V.',
      theMechanics:
        'Setting the two 3-cylinder banks at 60° matches the 120° crank throw spacing—giving even 1-2-3-4-5-6 firing every third of a turn.',
      didYouKnow:
        'A V6 is roughly half the length of an Inline-6, letting designers fit six cylinders sideways in front-wheel-drive cars too.',
    },
    {
      id: 'compression',
      title: 'Alternating Bank Compression (180°–360°)',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'camshaft'],
      callouts: [
        { componentId: 'piston', label: 'BANKS ALTERNATE L-R-L-R', color: '#FBBF24' },
        { componentId: 'camshaft', label: 'QUAD CAMSHAFTS', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze', 'combustion_push'],
      whatsHappening: 'Left and right cylinder banks alternate compression and firing every 120° for silky 60° overlap.',
      theMechanics:
        'Four overhead camshafts—two per cylinder head—open 24 valves cleanly while the short, stiff block resists bending under load.',
      didYouKnow:
        'Modern Formula 1 hybrid cars use compact 1.6L V6 turbo engines spinning up to 15,000 RPM.',
    },
    {
      id: 'intake',
      title: 'Central Valley Plenum Feed (360°)',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'VALLEY PLENUM FEEDS BOTH BANKS', color: '#38BDF8' },
        { componentId: 'piston', label: 'DIRECT FUEL INJECTION', color: '#38BDF8' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'A central air plenum sitting inside the 60° V splits cool intake air evenly down into both cylinder heads.',
      theMechanics:
        'Short, straight intake runners drop from the valley into both banks, while direct injectors mist fuel cleanly inside each cylinder.',
      didYouKnow:
        'Some modern twin-turbo V6s flip intake and exhaust—placing glowing turbos inside a "hot-V" valley for instant boost.',
    },
    {
      id: 'exhaust',
      title: 'Dual Outward Exhaust Headers (540°–720°)',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'DUAL BANK HEADERS', color: '#FB7185' },
        { componentId: 'crankshaft', label: 'OVERLAPPING 120° TORQUE', color: '#F59E0B' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Three cylinders on each outer bank clear exhaust cleanly every 240° out twin headers.',
      theMechanics:
        'At 720°, all six cylinders have fired in perfect alternation, keeping torque overlapping without dead spots.',
      didYouKnow:
        'A 90° V6 (made by chopping 2 cylinders off a V8) needs split crankpins to avoid uneven firing—whereas 60° is naturally even.',
    },
  ],

  v8: [
    {
      id: 'power',
      title: '90° Quarter-Turn Firing: Constant Torque',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'FIRES EVERY 90° TURN', color: '#F97316' },
        { componentId: 'crankshaft', label: '2 CYLINDERS PUSH AT ONCE', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'A cylinder fires every quarter-turn of the crankshaft—so two pistons always push together.',
      theMechanics:
        'With eight cylinders across 720°, combustion repeats every 90°. Before a piston finishes half of its 180° power stroke, the next cylinder is already igniting.',
      didYouKnow:
        'A 90° V8 is roughly as short as an Inline-4, yet delivers twice as many power impulses per revolution.',
    },
    {
      id: 'compression',
      title: 'Cross-Plane 90° Crank Balance (180°)',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['crankshaft', 'piston', 'connecting_rod'],
      callouts: [
        { componentId: 'crankshaft', label: '0°-90°-270°-180° CROSS-PLANE', color: '#FBBF24' },
        { componentId: 'connecting_rod', label: 'BOB-WEIGHT COUNTERBALANCED', color: '#CBD5E1' },
      ],
      flowCues: ['compression_squeeze', 'crank_spin'],
      whatsHappening: 'Cross-plane crank throws sit at 90° angles to cancel buzzing vibrations across both V8 banks.',
      theMechanics:
        'Unlike a flat-plane crank, cross-plane pins sit in two perpendicular planes with heavy counterweights—erasing secondary shaking forces for effortless smoothness.',
      didYouKnow:
        'Ferrari uses light "flat-plane" V8 cranks for 8,500+ RPM screams, while American muscle & luxury V8s use cross-plane cranks for smoothness and rumble.',
    },
    {
      id: 'intake',
      title: 'Valley Intake Plenum & 8-Cyl Breathing',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston', 'camshaft'],
      callouts: [
        { componentId: 'intake_port', label: 'CENTRAL VALLEY PLENUM', color: '#38BDF8' },
        { componentId: 'camshaft', label: '8-CYLINDER VALVETRAIN', color: '#FBBF24' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Fresh air pours from the central valley plenum into all eight cylinders in rapid succession.',
      theMechanics:
        'Eight intake ports feed straight down from the valley while direct/port injection delivers precisely metered fuel to each cylinder.',
      didYouKnow:
        'Because two banks share a single central intake valley, V8s are compact enough to fit inside relatively narrow engine bays.',
    },
    {
      id: 'exhaust',
      title: '1-8-4-3-6-5-7-2 & Classic V8 Rumble',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'UNEQUAL BANK EXHAUST RUMBLE', color: '#FB7185' },
        { componentId: 'crankshaft', label: '720° CYCLE COMPLETE', color: '#F59E0B' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Back-to-back firings on the same bank send unequal exhaust pulses down dual headers, creating the V8 rumble.',
      theMechanics:
        'Look at firing order 1-8-4-3-6-5-7-2: cylinders #8 & #4 on the right bank and #5 & #7 on the left bank fire 90° apart—giving cross-plane V8s their signature burble.',
      didYouKnow:
        'Linking left and right headers with an X-pipe or H-pipe evens out those pulses and boosts top-end horsepower.',
    },
  ],

  v10: [
    {
      id: 'power',
      title: '72° Firing: 2.5× Torque Overlap',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'FIRES EVERY 72° CRANK', color: '#F97316' },
        { componentId: 'crankshaft', label: '2–3 PISTONS DRIVE AT ONCE', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'A cylinder fires every 72°—so up to three pistons push the crankshaft at the very same instant.',
      theMechanics:
        'Joining two 5-cylinder banks in a 90° V packs ten cylinders onto one crank, keeping power overlap continuous for lightning-fast supercar acceleration.',
      didYouKnow:
        'Early 2000s Formula 1 V10s spun past 19,000 RPM—firing over 1,580 times every second!',
    },
    {
      id: 'compression',
      title: 'Split-Pin Crank Equalizes 90° Banks',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['crankshaft', 'piston', 'connecting_rod'],
      callouts: [
        { componentId: 'crankshaft', label: '18° SPLIT CRANKPINS', color: '#FBBF24' },
        { componentId: 'piston', label: '1-6-5-10-2-7-3-8-4-9', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'Offsetting shared crankpins by 18° turns a 90° V-angle into smooth, even 72° firing intervals.',
      theMechanics:
        'Normally a 90° V10 would alternate 90° and 54° gaps; splitting each shared throw by 18° guarantees every bang lands exactly 72° apart.',
      didYouKnow:
        'The Dodge Viper V10 is a rare odd-fire pushrod V10, whereas Lamborghini & Lexus LFA V10s rev past 8,700 RPM with DOHC heads.',
    },
    {
      id: 'intake',
      title: 'Dual 5-Cylinder Plenums Breathe',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston', 'camshaft'],
      callouts: [
        { componentId: 'intake_port', label: 'DUAL 5-CYL PLENUMS', color: '#38BDF8' },
        { componentId: 'camshaft', label: '40 VALVES / 4 CAMS', color: '#38BDF8' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Ten individual throttle tracts gulp cool air into both five-cylinder banks at high speed.',
      theMechanics:
        'Each bank acts like its own high-breathing Inline-5 manifold with equal-length runners and sequential fuel injection.',
      didYouKnow:
        'Yamaha tuned the Lexus LFA’s V10 intake and titanium muffler with acoustic engineers to sound like a Formula 1 symphony.',
    },
    {
      id: 'exhaust',
      title: '5-into-1 Exhaust Shriek',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: '5-INTO-1 TUBULAR HEADERS', color: '#FB7185' },
        { componentId: 'crankshaft', label: 'HIGH-RPM HARMONICS', color: '#F59E0B' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Five rapid exhaust pulses per bank merge smoothly, creating the piercing V10 howl.',
      theMechanics:
        'Even 144° spacing along each 5-cylinder bank creates fifth-order sound pressure waves that scream above 6,000 RPM.',
      didYouKnow:
        'A V10 is shorter and lighter than a V12, making it easier to balance weight inside mid-engine supercars.',
    },
  ],

  v12: [
    {
      id: 'power',
      title: '60° Firing: 3 Pistons Push At Once',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'FIRES EVERY 60° CRANK', color: '#F97316' },
        { componentId: 'crankshaft', label: '3× CONTINUOUS OVERLAP', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Twelve cylinders fire every 60°—so three pistons are always pushing the crankshaft together without a pause.',
      theMechanics:
        'Imagine two perfectly balanced Inline-6 engines bolted onto one 6-throw crankshaft at 60°. Because 60° equals half of 120°, every bang hits cleanly without split pins.',
      didYouKnow:
        'A 60° V12 has zero primary shaking, zero secondary shaking, and zero rocking couples—pure mechanical perfection.',
    },
    {
      id: 'compression',
      title: 'Balanced Alternation Across Banks (180°)',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'connecting_rod', 'camshaft'],
      callouts: [
        { componentId: 'piston', label: 'MIRRORED FRONT & REAR PAIRS', color: '#FBBF24' },
        { componentId: 'camshaft', label: '48 VALVES / 4 CAMS', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'Opposite cylinders mirror each other down both banks while compression smoothly hands off every 60°.',
      theMechanics:
        'Smaller individual pistons mean lighter reciprocating mass, letting flagship naturally aspirated V12s scream cleanly toward 9,000+ RPM.',
      didYouKnow:
        'Gordon Murray’s T.50 V12 spins all the way to 12,100 RPM thanks to ultra-light titanium rods and valves.',
    },
    {
      id: 'intake',
      title: 'Twin 6-Cylinder High-Flow Breathing',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'TWIN AIRBOX INDUCTION', color: '#38BDF8' },
        { componentId: 'piston', label: 'DIRECT HIGH-PRESSURE FUEL', color: '#38BDF8' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Dual airboxes feed twelve straight vertical intake ports as high-pressure injectors atomize fuel.',
      theMechanics:
        'Sixty degrees between banks leaves room for straight down-draft intake runners that maximize cylinder filling at extreme revs.',
      didYouKnow:
        'Rolls-Royce V12s tune this exact same layout for dead-silent whisper cruising instead of 9,000 RPM shrieks.',
    },
    {
      id: 'exhaust',
      title: '6-into-1 Symphony & Cycle Completion',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: '6-INTO-1 EQUAL HEADERS', color: '#FB7185' },
        { componentId: 'crankshaft', label: 'RIPPLE-FREE OUTPUT', color: '#F59E0B' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Six evenly spaced exhaust pulses per bank merge into equal-length collectors for turbine-smooth flow.',
      theMechanics:
        'Completing 720° means all twelve cylinders have fired cleanly with zero vibration and uninterrupted crankshaft torque.',
      didYouKnow:
        'Ferrari’s legendary Colombo and modern F140 V12s have defined grand-touring hypercars for over 75 years.',
    },
  ],

  w12: [
    {
      id: 'power',
      title: '60° Firing Inside a V8-Length Block',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: '12 CYLINDERS FIRE EVERY 60°', color: '#F97316' },
        { componentId: 'crankshaft', label: 'V8-LENGTH CRANKSHAFT', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Twelve cylinders fire every 60°, packed into a compact engine no longer than a standard V8.',
      theMechanics:
        'Instead of putting six cylinders in a single straight line, each W12 bank zig-zags six bores in a narrow 15° VR6 stagger—saving nearly 25% length.',
      didYouKnow:
        'Bentley built over 100,000 W12 engines specifically so all-wheel-drive coupes wouldn’t need giant front overhangs.',
    },
    {
      id: 'compression',
      title: 'Four Staggered Cylinder Rows',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'camshaft'],
      callouts: [
        { componentId: 'piston', label: 'TWIN 15° VR6 BANKS', color: '#FBBF24' },
        { componentId: 'camshaft', label: '2 WIDE CYLINDER HEADS', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'Two zig-zagging VR6 banks share just two wide cylinder heads while compressing smoothly at 60°.',
      theMechanics:
        'Four cams sit across only two wide cylinder heads (instead of four separate heads), keeping valvetrain packaging tight.',
      didYouKnow:
        'Each VR6 bank has one shared cylinder head spanning two slightly angled rows of pistons underneath.',
    },
    {
      id: 'intake',
      title: 'Central Valley Feed & Dual Injection',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'CROSS-FLOW VR INTAKE', color: '#38BDF8' },
        { componentId: 'piston', label: 'DIRECT + PORT INJECTION', color: '#38BDF8' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Pressurized air pours down through the central valley into alternating staggered ports.',
      theMechanics:
        'Twin turbochargers feed cool air centrally while inner and outer bores receive tailored port and direct fuel sprays.',
      didYouKnow:
        'Because inner and outer rows sit at slightly different distances across the head, engineers carefully tune intake port shapes to match.',
    },
    {
      id: 'exhaust',
      title: 'Outer Twin-Turbo Exhaust',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'OUTER TURBO MANIFOLDS', color: '#FB7185' },
        { componentId: 'crankshaft', label: 'EFFORTLESS 60° TORQUE', color: '#F59E0B' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Smooth 60° exhaust waves exit the outer sides of the wide heads to spin twin turbochargers.',
      theMechanics:
        'Twelve cylinders deliver silky, silent highway power at barely 1,500 RPM.',
      didYouKnow:
        'Bentley even shuts off an entire 6-cylinder bank under light highway cruising to save fuel.',
    },
  ],

  w16: [
    {
      id: 'power',
      title: '45° Firing: 4 Pistons Push At Once',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'FIRES EVERY 45° CRANK', color: '#F97316' },
        { componentId: 'crankshaft', label: '4 PISTONS PUSHING AT ONCE', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'A cylinder fires every 45°—keeping four out of sixteen pistons driving the crankshaft simultaneously.',
      theMechanics:
        'Two staggered 15° VR8 banks mounted at 90° join onto one 8-throw forged crankshaft, producing colossal, continuous hypercar thrust.',
      didYouKnow:
        'At 300 mph in a Bugatti Chiron, the W16 swallows over 60,000 liters of air every single minute!',
    },
    {
      id: 'compression',
      title: 'Quad-Row Staggered VR8 Packing',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'connecting_rod', 'camshaft'],
      callouts: [
        { componentId: 'piston', label: '16 BORES IN 8-CYL LENGTH', color: '#FBBF24' },
        { componentId: 'camshaft', label: '64 VALVES TOTAL', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'Sixteen pistons in four staggered rows compress dense boosted air under 64 valves.',
      theMechanics:
        'Staggering eight bores per bank keeps the crankshaft short enough to survive 1,600 horsepower without dangerous whip.',
      didYouKnow:
        'It takes 10 separate radiators inside the Chiron just to cool the W16’s oil, coolant, and turbo air.',
    },
    {
      id: 'intake',
      title: 'Quad-Turbo 64-Valve Induction',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'QUAD-TURBO AIR SUPPLY', color: '#38BDF8' },
        { componentId: 'piston', label: 'HIGH-FLOW INJECTORS', color: '#38BDF8' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Pressurized air from four turbochargers rushes into all 16 cylinders through 32 intake valves.',
      theMechanics:
        'Two-stage turbocharging wakes two turbos at low RPM and brings all four online at high revs for relentless acceleration.',
      didYouKnow:
        'Thirty-two fuel injectors feed the W16 at full throttle—emptying a 100-liter fuel tank in under 9 minutes at top speed.',
    },
    {
      id: 'exhaust',
      title: '8-Cylinder-Per-Bank Exhaust Surge',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'DRIVES 4 TURBOCHARGERS', color: '#FB7185' },
        { componentId: 'crankshaft', label: 'SEAMLESS 45° OUTPUT', color: '#F59E0B' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Immense exhaust energy pours out both wide heads to keep all four turbochargers spinning.',
      theMechanics:
        'Titanium exhaust manifolds route 16 rapid pulses cleanly out the rear diffuser while the dry-sump system circulates oil.',
      didYouKnow:
        'The W16 remains the only 16-cylinder production hypercar engine of the modern era.',
    },
  ],

  flat_four: [
    {
      id: 'power',
      title: 'Opposed Pairs: Cyl #1 Fires (0°)',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'CYL #1 FIRES (0°)', color: '#F97316' },
        { componentId: 'piston', label: '180° OPPOSED BALANCE', color: '#CBD5E1' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Four horizontal cylinders sit in two opposed pairs, firing every 180° with zero vertical vibration.',
      theMechanics:
        'Unlike a Flat-Twin, pairing two opposed boxer twins 180° apart cancels both sideways shaking and yaw rocking couples.',
      didYouKnow:
        'The original Volkswagen Beetle, Porsche 356, and rally-winning Subaru Impreza WRX all run Flat-Four boxers.',
    },
    {
      id: 'compression',
      title: '1-3-2-4 Boxer Cadence (180°)',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'connecting_rod', 'camshaft'],
      callouts: [
        { componentId: 'piston', label: 'CYL #3 FIRES (180°)', color: '#FBBF24' },
        { componentId: 'camshaft', label: 'TWIN LOW-SLUNG HEADS', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze', 'combustion_push'],
      whatsHappening: 'Opposite right and left cylinders punch in and out symmetrically while firing 1-3-2-4.',
      theMechanics:
        'Two low cylinder heads sit level with the front axles, dropping the car’s center of gravity far below an upright Inline-4.',
      didYouKnow:
        'Subaru’s classic unequal-length exhaust header caused left and right exhaust pulses to overlap asymmetrically—creating the famous "boxer rumble."',
    },
    {
      id: 'intake',
      title: 'Left Bank Ignition & Intake (360°)',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'SPIDER INTAKE CROSSOVER', color: '#38BDF8' },
        { componentId: 'piston', label: 'CYL #2 FIRES (360°)', color: '#F97316' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Upper-left Cylinder #2 fires at 360° while top intake runners distribute fresh air-fuel to both sides.',
      theMechanics:
        'Crossover intake manifolds sit neatly atop the split crankcase, dropping dense mixture down into all four horizontal ports.',
      didYouKnow:
        'Because its block is only two cylinders long, a Flat-Four leaves plenty of room for symmetrical all-wheel-drive front axles.',
    },
    {
      id: 'exhaust',
      title: 'Cyl #4 Finishes 1-3-2-4 (540°–720°)',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'UNDER-SLUNG 4-INTO-1', color: '#FB7185' },
        { componentId: 'crankshaft', label: 'BALANCED PRIMARY & SECONDARY', color: '#F59E0B' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Cylinder #4 completes the 1-3-2-4 firing sequence as under-slung headers carry exhaust rearward.',
      theMechanics:
        'With every opposing pair canceling inertia forces, the Flat-Four spins eagerly without heavy balance shafts.',
      didYouKnow:
        'Subaru even built the world’s first production passenger-car Boxer Diesel using this exact 4-cylinder architecture.',
    },
  ],

  flat_six: [
    {
      id: 'power',
      title: '120° Boxer Overlap: Cyl #1 Fires',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'spark_plug', label: 'FIRES EVERY 120° CRANK', color: '#F97316' },
        { componentId: 'crankshaft', label: '60° POWER OVERLAP', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Six flat cylinders fire every 120°, blending six-cylinder smoothness with a razor-low center of gravity.',
      theMechanics:
        'Three pistons on each side punch symmetrically on six dedicated crank throws, canceling all shaking forces and rocking couples inherently.',
      didYouKnow:
        'Porsche 911 GT3 Flat-Sixes rev smoothly all the way to 9,000 RPM from behind the rear axle!',
    },
    {
      id: 'compression',
      title: 'Symmetrical Mirror Balance (180°)',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'connecting_rod', 'camshaft'],
      callouts: [
        { componentId: 'piston', label: '1-6-2-4-3-5 BALANCE', color: '#FBBF24' },
        { componentId: 'camshaft', label: 'DRY-SUMP OILING', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'Banks alternate smoothly every 120° while dry-sump scavenge pumps keep oil flowing under cornering Gs.',
      theMechanics:
        'Because horizontal cylinders don’t drain oil straight downward like vertical blocks, scavenge pumps pull oil out of both heads.',
      didYouKnow:
        'Honda’s Gold Wing touring motorcycle also uses a silky 1,833 cc Flat-Six tucked low under the frame.',
    },
    {
      id: 'intake',
      title: 'Low-Deck Induction & Direct Fueling',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'DUAL RESONANCE PLENUMS', color: '#38BDF8' },
        { componentId: 'piston', label: 'LOW CENTER OF GRAVITY', color: '#CBD5E1' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Twin resonance plenums feed cool air straight into both flat cylinder banks.',
      theMechanics:
        'High-pressure direct fuel injectors mist fuel inside each dome while variable valve timing maximizes mid-range and top-end power.',
      didYouKnow:
        'Lying flat lets the entire engine sit below the rear window line—improving both rear visibility and chassis agility.',
    },
    {
      id: 'exhaust',
      title: 'Equal-Length 3-into-1 Bank Exhaust',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crankshaft', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'TWIN 3-INTO-1 HEADERS', color: '#FB7185' },
        { componentId: 'crankshaft', label: 'ZERO SHAKING FORCES', color: '#F59E0B' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Three evenly spaced pulses per side exit twin headers, creating the signature crisp Flat-Six howl.',
      theMechanics:
        'Completing 720° finishes 1-6-2-4-3-5 ignition with pure balance across every RPM.',
      didYouKnow:
        'Small twin-engine propeller planes like Cessnas and Pipers also rely on air-cooled Flat-Sixes for smooth reliability.',
    },
  ],

  h_block: [
    {
      id: 'power',
      title: 'Upper Crankshaft Fires & Drives Gearset',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 180,
      highlightComponents: ['spark_plug', 'piston', 'crank_gears'],
      callouts: [
        { componentId: 'spark_plug', label: 'UPPER BANK FIRES (0°)', color: '#F97316' },
        { componentId: 'crank_gears', label: 'COUPLED TWIN-CRANK GEARS', color: '#F59E0B' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'The upper opposed bank fires first, sending torque into the central coupling gears linking both crankshafts.',
      theMechanics:
        'An H-Block stacks two independent Flat-Twin engines one above the other. Heavy spur gears at the front/rear lock both crankshafts in sync and merge power onto one output gear.',
      didYouKnow:
        'The mighty WWII Napier Sabre stacked two flat-12s into a 24-cylinder H-block making 3,500 horsepower!',
    },
    {
      id: 'compression',
      title: 'Lower Crankshaft Fires (180° Offset)',
      phase: 'compression',
      startAngleDeg: 180,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'crank_gears', 'connecting_rod'],
      callouts: [
        { componentId: 'piston', label: 'LOWER BANK FIRES (180°)', color: '#FBBF24' },
        { componentId: 'crank_gears', label: 'PHASED GEAR MERGE', color: '#F59E0B' },
      ],
      flowCues: ['compression_squeeze', 'combustion_push'],
      whatsHappening: 'Just 180° later, the lower opposed bank fires into the same central gearset for steady combined output.',
      theMechanics:
        'Two short crankshafts are far stiffer than one long 4-cylinder crank—resisting torsional whip inside compact aircraft cowlings.',
      didYouKnow:
        'Counter-rotating the upper and lower cranks cancels torque reaction so a plane won’t roll sideways when you slam the throttle!',
    },
    {
      id: 'intake',
      title: 'Stacked Dual-Bank Breathing (360°)',
      phase: 'intake',
      startAngleDeg: 360,
      endAngleDeg: 540,
      highlightComponents: ['intake_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'SHARED INTAKE RISERS', color: '#38BDF8' },
        { componentId: 'piston', label: 'HALF INLINE-4 LENGTH', color: '#CBD5E1' },
      ],
      flowCues: ['intake_air', 'fuel_spray'],
      whatsHappening: 'Both stacked horizontal banks breathe cool air and fuel from shared central risers.',
      theMechanics:
        'With four pistons squeezed into the axial length of just two, the crankcase stays extraordinarily compact front-to-back.',
      didYouKnow:
        'BRM even raced a 3.0-liter H-16 engine in 1966 Formula 1—essentially two flat-8s stacked and geared together.',
    },
    {
      id: 'exhaust',
      title: 'Unified Output Torque (540°–720°)',
      phase: 'exhaust',
      startAngleDeg: 540,
      endAngleDeg: 720,
      highlightComponents: ['exhaust_port', 'crank_gears', 'piston'],
      callouts: [
        { componentId: 'exhaust_port', label: 'OUTER BANK EXHAUSTS', color: '#FB7185' },
        { componentId: 'crank_gears', label: 'CENTRAL OUTPUT SHAFT', color: '#FBBF24' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Exhaust sweeps out all four outer heads while the central output gear spins smoothly.',
      theMechanics:
        'Every 180° across the 720° cycle, upper and lower banks trade firing duties cleanly through the central reduction gearset.',
      didYouKnow:
        'Its trade-off is tall height and heavy coupling gears—which is why flat boxers and V-engines eventually became more common in cars.',
    },
  ],

  opposed_piston: [
    {
      id: 'power',
      title: 'Headless Expansion (0°)',
      phase: 'power',
      startAngleDeg: 0,
      endAngleDeg: 135,
      highlightComponents: ['spark_plug', 'uniflow_chamber', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'uniflow_chamber', label: 'NO CYLINDER HEAD!', color: '#F97316' },
        { componentId: 'piston', label: 'BOTH PISTONS PUSH OUT', color: '#F59E0B' },
        { componentId: 'crankshaft', label: 'DUAL CRANKSHAFTS', color: '#CBD5E1' },
      ],
      flowCues: ['combustion_push', 'crank_spin'],
      whatsHappening: 'Combustion ignites between two opposing piston crowns, blasting both pistons outward at once.',
      theMechanics:
        'Because there is no metal cylinder head absorbing heat, far more thermal energy pushes the pistons straight into two synchronized crankshafts.',
      didYouKnow:
        'Removing the cylinder head and head gasket helps opposed-piston diesel engines shatter 50% thermal efficiency!',
    },
    {
      id: 'exhaust',
      title: '12° Exhaust Crank Lead (135°–215°)',
      phase: 'exhaust',
      startAngleDeg: 135,
      endAngleDeg: 215,
      highlightComponents: ['exhaust_port', 'piston', 'crankshaft'],
      callouts: [
        { componentId: 'exhaust_port', label: 'EXHAUST CRANK LEADS +12°', color: '#FB7185' },
        { componentId: 'piston', label: 'BLOWDOWN BEFORE INTAKE', color: '#FB7185' },
      ],
      flowCues: ['exhaust_exit'],
      whatsHappening: 'The right exhaust crank runs 12° ahead of the left crank so exhaust ports open first.',
      theMechanics:
        'Notice the right piston uncovers the exhaust ports early, dropping pressure cleanly before the left intake piston uncovers intake ports.',
      didYouKnow:
        'A simple 12° gear phase offset creates asymmetric breathing without a single camshaft or poppet valve!',
    },
    {
      id: 'intake',
      title: 'Straight-Through Uniflow Scavenging',
      phase: 'intake',
      startAngleDeg: 215,
      endAngleDeg: 290,
      highlightComponents: ['intake_port', 'exhaust_port', 'piston'],
      callouts: [
        { componentId: 'intake_port', label: 'SWIRLING UNIFLOW INTAKE', color: '#38BDF8' },
        { componentId: 'exhaust_port', label: 'EXHAUST SWEPT OUT RIGHT', color: '#FB7185' },
      ],
      flowCues: ['intake_air', 'scavenge_loop', 'exhaust_exit'],
      whatsHappening: 'Cool air enters from the left and sweeps burnt exhaust straight out the right end in one direction.',
      theMechanics:
        'Unlike loop-scavenged 2-strokes where gases turn in a U-bend, uniflow scavenging flushes the cylinder end-to-end cleanly.',
      didYouKnow:
        'The Junkers Jumo 205 aero diesel used this exact uniflow layout for record-breaking long-range flights in the 1930s.',
    },
    {
      id: 'compression',
      title: 'Head-to-Head Compression (290°–360°)',
      phase: 'compression',
      startAngleDeg: 290,
      endAngleDeg: 360,
      highlightComponents: ['piston', 'uniflow_chamber', 'connecting_rod'],
      callouts: [
        { componentId: 'uniflow_chamber', label: 'SHARED POCKET SQUEEZED', color: '#FBBF24' },
        { componentId: 'piston', label: '1 CRANK REV CYCLE (360°)', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze', 'fuel_spray'],
      whatsHappening: 'Both pistons rush back toward the middle, squeezing air between their crowns in a single 360° crank turn.',
      theMechanics:
        'The right piston closes exhaust slightly early for supercharging effect, then both crowns meet at inner dead center for ignition.',
      didYouKnow:
        'Napier built a wild 3-crank triangle version called the Deltic with 18 cylinders and 36 pistons for fast naval boats and trains!',
    },
  ],

  gas_turbine: [
    {
      id: 'intake',
      title: 'Stage 1: Continuous Inlet Suction',
      phase: 'intake',
      startAngleDeg: 0,
      endAngleDeg: 90,
      highlightComponents: ['inlet_fan'],
      callouts: [
        { componentId: 'inlet_fan', label: 'WIDE INLET FAN BLADES', color: '#38BDF8' },
      ],
      flowCues: ['intake_air'],
      whatsHappening: 'Spinning front fan blades pull a giant, steady river of cold air straight into the engine core.',
      theMechanics:
        'Unlike piston engines that gulp air in stop-and-go strokes, a Brayton gas turbine breathes continuously—all four stages happen simultaneously at different stations along one shaft.',
      didYouKnow:
        'A large airliner turbofan sucks in over a ton of cold air every single second at takeoff!',
    },
    {
      id: 'compression',
      title: 'Stage 2: Multi-Stage Axial Compressor',
      phase: 'compression',
      startAngleDeg: 90,
      endAngleDeg: 180,
      highlightComponents: ['compressor'],
      callouts: [
        { componentId: 'compressor', label: 'ROTOR + STATOR SQUEEZE (~20:1)', color: '#FBBF24' },
      ],
      flowCues: ['compression_squeeze'],
      whatsHappening: 'Rows of spinning and stationary airfoil blades squeeze the air tighter and hotter as the tunnel narrows.',
      theMechanics:
        'Rotating rotor blades accelerate air while stationary stator vanes slow it down and convert velocity into high pressure—stacking stage after stage up to 20–40:1.',
      didYouKnow:
        'Even before a drop of fuel burns, squeezing air this hard heats it past 450°C!',
    },
    {
      id: 'power',
      title: 'Stage 3: Annular Combustor & Power Turbine',
      phase: 'power',
      startAngleDeg: 180,
      endAngleDeg: 270,
      highlightComponents: ['combustor', 'turbine'],
      callouts: [
        { componentId: 'combustor', label: 'CONTINUOUS FUEL SPRAY & FLAME', color: '#F97316' },
        { componentId: 'turbine', label: 'DRIVES SHAFT & COMPRESSOR', color: '#FB7185' },
      ],
      flowCues: ['fuel_spray', 'combustion_push', 'crank_spin'],
      whatsHappening: 'Fuel sprays steadily into a continuous flame, and blazing hot gas spins the rear turbine wheel.',
      theMechanics:
        'No spark plug fires repeatedly—an igniter lights the annular combustor once at startup, and continuous spray keeps burning steadily. Expanding gas spins the rear turbine, which turns the front compressor via the central spool.',
      didYouKnow:
        'Roughly two-thirds of the turbine’s power goes just to driving the front air compressor—the remaining third makes thrust or shaft torque!',
    },
    {
      id: 'exhaust',
      title: 'Stage 4: Jet Exhaust & Continuous Loop',
      phase: 'exhaust',
      startAngleDeg: 270,
      endAngleDeg: 360,
      highlightComponents: ['turbine', 'inlet_fan'],
      callouts: [
        { componentId: 'turbine', label: 'HIGH-VELOCITY JET NOZZLE', color: '#FB7185' },
        { componentId: 'inlet_fan', label: 'SELF-SUSTAINING SPOOL', color: '#38BDF8' },
      ],
      flowCues: ['exhaust_exit', 'crank_spin'],
      whatsHappening: 'Hot exhaust blasts out the narrowed rear nozzle to generate thrust while keeping the central spool spinning.',
      theMechanics:
        'Because combustion never stops, gas turbines deliver smooth, vibration-free rotation up to 48,000 RPM without pistons, valves, or reciprocating weight.',
      didYouKnow:
        'The M1 Abrams battle tank actually uses a 1,500-horsepower Honeywell AGT1500 gas turbine instead of a diesel piston engine!',
    },
  ],
};

function applyTechAdaptations(
  seed: StepSeed,
  engineId: EngineId,
  techId: EngineTechId,
  info: EngineInfoProfile
): StepSeed {
  if (techId === 'na') return seed;

  const updated: StepSeed = {
    ...seed,
    callouts: seed.callouts.map((c) => ({ ...c })),
    flowCues: [...seed.flowCues],
    highlightComponents: [...seed.highlightComponents],
  };

  if (techId === 'diesel') {
    if (seed.phase === 'intake') {
      // Diesel draws PURE AIR only (no fuel mixed into intake)
      updated.flowCues = updated.flowCues.filter((c) => c !== 'fuel_spray');
      updated.callouts = updated.callouts.map((c) =>
        c.componentId === 'intake_port' || c.componentId === 'intake_valve'
          ? { ...c, label: c.componentId === 'intake_port' ? 'PURE AIR ONLY (NO FUEL)' : 'INTAKE: PURE AIR IN' }
          : c
      );
      updated.whatsHappening =
        'Pure air (with no fuel yet) rushes past the intake opening as the piston moves down.';
      updated.theMechanics = `${updated.theMechanics} In Diesel compression-ignition mode, only clean air enters during Intake—fuel stays inside the high-pressure common-rail injector until top dead center.`;
    } else if (seed.phase === 'compression') {
      updated.callouts = updated.callouts.map((c) =>
        c.componentId === 'piston' || c.componentId === 'uniflow_chamber'
          ? { ...c, label: 'PURE AIR SQUEEZED 18:1 (~600°C)' }
          : c
      );
      updated.whatsHappening =
        'The rising piston squeezes pure air roughly 18:1 until friction and pressure heat it past 600°C.';
      updated.theMechanics =
        'Unlike petrol engines that risk knock at high compression, Diesel engines purposely squeeze pure air to extreme ~18:1 pressure so it becomes glowing hot before any fuel arrives.';
    } else if (seed.phase === 'power') {
      if (!updated.flowCues.includes('fuel_spray')) {
        updated.flowCues.push('fuel_spray');
      }
      updated.callouts = updated.callouts.map((c) =>
        c.componentId === 'spark_plug'
          ? { ...c, label: 'CRDI DIESEL AUTO-IGNITION', color: '#FBBF24' }
          : c
      );
      updated.whatsHappening =
        'High-pressure diesel fuel sprays directly into the superheated air and bursts into flame on contact—no spark plug needed!';
      updated.theMechanics =
        'At top dead center, the common-rail direct injector (CRDI) blasts fine diesel mist at 2,000+ bar straight into the ~600°C compressed air. The fuel auto-ignites instantaneously, driving the piston down with massive low-RPM torque.';
    }
    return updated;
  }

  if (techId === 'turbo') {
    if (seed.phase === 'intake') {
      updated.whatsHappening = `${seed.whatsHappening} (Forced in under turbo boost pressure!)`;
      updated.theMechanics = `${updated.theMechanics} An exhaust-driven turbocharger compressor wheel packs denser, intercooled air into the cylinder for extra power.`;
    } else if (seed.phase === 'exhaust') {
      updated.theMechanics = `${updated.theMechanics} Hot exhaust gas exits straight into the turbocharger’s turbine wheel, recovering wasted heat energy to spool intake boost.`;
    }
  } else if (techId === 'supercharger') {
    if (seed.phase === 'intake') {
      updated.whatsHappening = `${seed.whatsHappening} (Pressurized instantly by the belt-driven supercharger!)`;
      updated.theMechanics = `${updated.theMechanics} Mechanically driven straight off the crankshaft nose, the supercharger blower forces dense air in with zero lag from idle.`;
    }
  } else if (techId === 'hybrid') {
    if (seed.phase === 'power') {
      updated.theMechanics = `${updated.theMechanics} In Parallel Hybrid mode, an electric motor-generator coupled to the crankshaft adds instant electric torque alongside combustion.`;
    }
  }

  void engineId;
  void info;
  return updated;
}

export function getEnginePresentationData(
  engineId: EngineId,
  techId: EngineTechId
): EnginePresentationBundle {
  const info = ENGINE_INFO_CATALOG[engineId] ?? ENGINE_INFO_CATALOG.four_stroke;
  const techMeta = resolveEngineTechMeta(info, techId);
  const seeds = PRESENTATION_SEEDS[engineId] ?? PRESENTATION_SEEDS.four_stroke;

  const steps: PresentationStep[] = seeds.map((seed, idx) => {
    const adapted = applyTechAdaptations(seed, engineId, techId, info);
    return {
      ...adapted,
      stepNumber: idx + 1,
    };
  });

  return {
    engineId,
    techId,
    steps,
    info,
    fuelLabel: techMeta.fuelLabel,
    ignitionLabel: techMeta.ignitionLabel,
    isDiesel: techMeta.isDiesel,
  };
}

export function getStepSpanDeg(step: PresentationStep, cycleDegrees: number): number {
  const raw = normalizeAngle(step.endAngleDeg - step.startAngleDeg, cycleDegrees);
  return raw === 0 ? cycleDegrees : raw;
}

export function getStepProgress(
  step: PresentationStep,
  angleDeg: number,
  cycleDegrees: number
): number {
  const norm = normalizeAngle(angleDeg, cycleDegrees);
  const span = getStepSpanDeg(step, cycleDegrees);
  const offset = normalizeAngle(norm - step.startAngleDeg, cycleDegrees);
  if (offset > span) return 0;
  return Math.max(0, Math.min(1, offset / span));
}

export function getStepAtAngle(
  steps: PresentationStep[],
  angleDeg: number,
  cycleDegrees: number
): number {
  const norm = normalizeAngle(angleDeg, cycleDegrees);
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const span = getStepSpanDeg(step, cycleDegrees);
    const offset = normalizeAngle(norm - step.startAngleDeg, cycleDegrees);
    if (offset < span) return i;
  }
  return 0;
}

export function getPresentationDegPerSec(
  cycleDegrees: number,
  speedMultiplier: 0.5 | 1 | 2
): number {
  const baseDegPerSec =
    cycleDegrees >= 1080 ? 96 : cycleDegrees >= 720 ? 68 : 42;
  return baseDegPerSec * speedMultiplier;
}
