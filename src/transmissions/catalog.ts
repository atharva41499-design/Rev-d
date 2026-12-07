export type TransmissionId = 'manual' | 'automatic' | 'dct' | 'cvt' | 'amt' | 'ev_drive';

export const MANUAL_RATIOS: Record<'R' | 'N' | '1' | '2' | '3' | '4', number> = {
  R: -3.45,
  N: 0,
  '1': 3.55,
  '2': 2.05,
  '3': 1.38,
  '4': 1.0,
};

export const EV_FINAL_RATIO = 9.0;

export interface TransmissionSequenceStep {
  step: number;
  title: string;
  detail: string;
}

export interface TransmissionSpec {
  id: TransmissionId;
  name: string;
  shortName: string;
  subtitle: string;
  whatItIs: string;
  operatingPrinciple: string;
  minInputRpm: number;
  maxInputRpm: number;
  operatingSequence: TransmissionSequenceStep[];
  mainComponents: string[];
  advantages: string;
  limitations: string;
  applications: string;
}

export const TRANSMISSION_CATALOG: TransmissionSpec[] = [
  {
    id: 'manual',
    name: 'Manual Synchromesh Gearbox',
    shortName: 'Manual (MT)',
    subtitle: 'Constant-mesh helical gears with sliding dog-clutch synchronizers',
    whatItIs:
      'A driver-operated mechanical gearbox where parallel input, counter, and output shafts remain in constant mesh. Sliding synchronizer collars lock one gear pair at a time to the output shaft.',
    operatingPrinciple:
      'Pressing the clutch disconnects engine torque so a brass synchronizer cone can match shaft speeds before the dog-teeth sleeve slides home without grinding.',
    minInputRpm: 800,
    maxInputRpm: 7500,
    operatingSequence: [
      {
        step: 1,
        title: 'Clutch Release',
        detail: 'Diaphragm spring lifts the friction disc off the flywheel, interrupting input torque.',
      },
      {
        step: 2,
        title: 'Cone Synchronization',
        detail: 'Sliding sleeve presses the brass baulk ring against the target gear cone to match speeds.',
      },
      {
        step: 3,
        title: 'Dog-Teeth Lockup',
        detail: 'Sleeve splines slide across the dog teeth, rigidly coupling the selected ratio to the output shaft.',
      },
      {
        step: 4,
        title: 'Torque Delivery',
        detail: 'Releasing the clutch clamps the disc back to the flywheel, multiplying torque through the countershaft.',
      },
    ],
    mainComponents: ['Flywheel & clutch disc', 'Input shaft', 'Countershaft (layshaft)', 'Brass synchro rings', 'Reverse idler gear'],
    advantages: 'Highest mechanical efficiency (~97%), full driver control, light weight, and simple durability.',
    limitations: 'Power is briefly interrupted on every shift and stop-and-go traffic demands frequent clutch work.',
    applications: 'Enthusiast sports cars, commercial trucks, motorcycles, and motorsport sequential boxes.',
  },
  {
    id: 'automatic',
    name: 'Torque-Converter Planetary Automatic',
    shortName: 'Automatic (AT)',
    subtitle: 'Fluid torque converter driving a Ravigneaux / Simpson planetary gearset',
    whatItIs:
      'A self-shifting hydraulic transmission pairing a fluid torque converter with an epicyclic planetary gearset—sun gear, planet carrier, and outer ring gear—controlled by hydraulic bands and clutches.',
    operatingPrinciple:
      'Locking or driving different combinations of Sun, Carrier, and Ring gears changes the Willis gear ratio seamlessly under full engine load without ever disconnecting power.',
    minInputRpm: 700,
    maxInputRpm: 6800,
    operatingSequence: [
      {
        step: 1,
        title: 'Fluid Coupling & Torque Multiplication',
        detail: 'Impeller throws ATF oil into the turbine while the stator redirects flow for smooth launch torque.',
      },
      {
        step: 2,
        title: 'Planetary Ratio Selection',
        detail: 'Hydraulic clutch packs hold the ring or sun gear stationary so planet pinions orbit at the chosen ratio.',
      },
      {
        step: 3,
        title: 'Powershift Handover',
        detail: 'Overlapping clutch pressure transfers load from one planetary element to the next with zero torque gap.',
      },
      {
        step: 4,
        title: 'Torque Converter Lockup (TCC)',
        detail: 'At cruising speeds, an internal lockup clutch mechanically bridges impeller to turbine for zero fluid slip.',
      },
    ],
    mainComponents: ['Fluid torque converter', 'Sun gear', 'Planet carrier & pinions', 'Outer ring gear', 'Hydraulic valve body'],
    advantages: 'Smooth launches in traffic, zero torque interruption during shifts, and huge torque capacity.',
    limitations: 'Slightly heavier with minor hydraulic pumping and converter losses compared to manual boxes.',
    applications: 'Passenger sedans, luxury cruisers, heavy-duty pickups, and off-road SUVs.',
  },
  {
    id: 'dct',
    name: 'Dual-Clutch Transmission (DCT)',
    shortName: 'Dual-Clutch (DCT)',
    subtitle: 'Concentric odd/even input shafts with pre-selected next gear',
    whatItIs:
      'Effectively two manual gearboxes inside one housing: Clutch A drives an inner solid shaft holding odd gears (1, 3, 5), while Clutch B drives a hollow outer shaft holding even gears (2, 4, 6).',
    operatingPrinciple:
      'While you accelerate in one gear, the inactive shaft pre-engages the next gear using its synchronizer. Shifting simply swaps Clutch A and Clutch B in milliseconds.',
    minInputRpm: 800,
    maxInputRpm: 8500,
    operatingSequence: [
      {
        step: 1,
        title: 'Active Shaft Drive',
        detail: 'Either Clutch A (odd gears) or Clutch B (even gears) clamps tight to transmit engine power.',
      },
      {
        step: 2,
        title: 'Next-Gear Preselection',
        detail: 'Mechatronic shift forks quietly lock the next expected gear on the unloaded standby shaft.',
      },
      {
        step: 3,
        title: 'Millisecond Clutch Cross-Fade',
        detail: 'Outgoing clutch releases as incoming clutch clamps simultaneously—maintaining unbroken forward thrust.',
      },
      {
        step: 4,
        title: 'Standby Ready',
        detail: 'The newly freed shaft immediately prepares the following ratio for rapid up- or down-shifts.',
      },
    ],
    mainComponents: ['Concentric twin clutches', 'Inner odd-gear shaft', 'Outer hollow even-gear shaft', 'Mechatronic forks'],
    advantages: 'Sub-100ms shift speeds, mechanical gear efficiency, and zero interruption under full throttle.',
    limitations: 'Complex mechatronics, heavier dual-clutch pack, and occasional low-speed creep hesitation.',
    applications: 'Porsche PDK, VW/Audi DSG, Ferrari F1 DCT, and modern performance hatchbacks.',
  },
  {
    id: 'cvt',
    name: 'Continuously Variable Transmission (CVT)',
    shortName: 'CVT Pulley',
    subtitle: 'Stepless variable-diameter cone pulleys linked by a steel push-belt',
    whatItIs:
      'A stepless transmission replacing fixed toothed gears with two pairs of hydraulic V-cone sheaves joined by a high-strength steel push-belt or chain.',
    operatingPrinciple:
      'Squeezing the primary pulley cones forces the belt outward to a larger radius while the secondary pulley opens proportionally—keeping belt length constant while varying ratio smoothly.',
    minInputRpm: 1000,
    maxInputRpm: 6500,
    operatingSequence: [
      {
        step: 1,
        title: 'Low-Ratio Launch (2.60:1)',
        detail: 'Primary pulley opens wide (small radius) while secondary clamps narrow (large radius) for strong launch.',
      },
      {
        step: 2,
        title: 'Hydraulic Sheave Actuation',
        detail: 'High-pressure oil shifts the movable cone halves smoothly without discrete gear steps.',
      },
      {
        step: 3,
        title: 'Optimal Engine Sweet-Spot',
        detail: 'Ratio adapts continuously so the engine holds peak torque or peak fuel-economy RPM as road speed climbs.',
      },
      {
        step: 4,
        title: 'Tall Overdrive Cruise (0.48:1)',
        detail: 'Primary pulley closes tight (large radius) to spin the output shaft faster than the engine.',
      },
    ],
    mainComponents: ['Primary variator cones', 'Secondary variator cones', 'Segmented steel push-belt', 'Hydraulic clamping pistons'],
    advantages: 'Infinite gear ratios keep engines at peak efficiency with completely shift-shock-free acceleration.',
    limitations: 'Steel belt friction limits extreme torque capacity and creates a steady-RPM drone under hard throttle.',
    applications: 'Hybrids, compact commuter sedans, snowmobiles, and side-by-side UTVs.',
  },
  {
    id: 'amt',
    name: 'Automated Manual Transmission (AMT)',
    shortName: 'Automated Manual',
    subtitle: 'Electro-hydraulic actuators automating a single dry-clutch gearbox',
    whatItIs:
      'A conventional single-clutch manual gearbox fitted with computer-controlled electric or hydraulic actuators that operate the clutch fork and gearshift linkages automatically.',
    operatingPrinciple:
      'When a shift is commanded, the ECU cuts throttle, actuates the clutch open, slides the synchro collar to the next gear, and re-engages the clutch cleanly.',
    minInputRpm: 800,
    maxInputRpm: 7200,
    operatingSequence: [
      {
        step: 1,
        title: 'Torque Cut & Clutch Open',
        detail: 'TCU momentarily lifts throttle and commands the clutch actuator to disengage the flywheel.',
      },
      {
        step: 2,
        title: 'X-Y Gate Selection',
        detail: 'Electro-hydraulic shift actuators move the selector finger out of the current gate and into the target gear.',
      },
      {
        step: 3,
        title: 'Synchronizer Engagement',
        detail: 'Actuator force pushes the sleeve across the synchro ring to lock the new ratio.',
      },
      {
        step: 4,
        title: 'Controlled Clutch Re-Clamp',
        detail: 'Clutch actuator modulates bite point to restore power smoothly and resume acceleration.',
      },
    ],
    mainComponents: ['Single dry clutch', 'Electro-hydraulic clutch actuator', 'X-Y shift robotics', 'Standard synchro gearset'],
    advantages: 'Low manufacturing cost, compact weight, and manual-level cruising fuel economy.',
    limitations: 'Noticeable pause in acceleration during shifts because only one clutch serves all gears.',
    applications: 'City cars, heavy commercial semi-trucks (Volvo I-Shift), and single-clutch supercars.',
  },
  {
    id: 'ev_drive',
    name: 'EV Single-Speed Reduction Drive',
    shortName: 'EV Single-Speed',
    subtitle: 'Two-stage helical reduction gearset with regenerative power reversal',
    whatItIs:
      'An ultra-clean fixed-ratio two-stage helical gear drive directly coupling a high-RPM electric traction motor to the differential—with no clutch, no torque converter, and no shifting.',
    operatingPrinciple:
      'Because an electric motor produces full torque from 0 RPM and spins efficiently past 16,000 RPM, a fixed 9.0:1 reduction gear covers every road speed from crawl to highway, and reverses power flow during regen.',
    minInputRpm: 0,
    maxInputRpm: 16000,
    operatingSequence: [
      {
        step: 1,
        title: 'Instant Zero-RPM Motor Torque',
        detail: 'Inverter energizes stator windings to turn the rotor pinion immediately without idling or slipping a clutch.',
      },
      {
        step: 2,
        title: 'Stage 1 Helical Reduction (3.0:1)',
        detail: 'Small motor pinion drives a larger intermediate counter gear to triple torque and quiet gear whine.',
      },
      {
        step: 3,
        title: 'Stage 2 Final Reduction (3.0:1 → 9.0:1)',
        detail: 'Intermediate pinion drives the large differential ring gear, multiplying motor torque 9× to the axles.',
      },
      {
        step: 4,
        title: 'Bidirectional Regenerative Braking',
        detail: 'During coasting/braking, wheel momentum drives the motor backwards electrically to recharge the battery.',
      },
    ],
    mainComponents: ['Motor rotor pinion', 'Intermediate helical gearset', 'Differential bull gear', 'Bidirectional inverter'],
    advantages: 'Fewest moving parts, instantaneous throttle response, >98% drivetrain efficiency, and energy recovery.',
    limitations: 'Very high highway motor RPM can taper top-end efficiency compared to 2-speed EV gearboxes.',
    applications: 'Battery electric vehicles (Tesla Model 3/Y, Rivian, Hyundai Ioniq, Lucid Air).',
  },
];

export function getTransmissionSpec(id: TransmissionId): TransmissionSpec {
  return TRANSMISSION_CATALOG.find((t) => t.id === id) ?? TRANSMISSION_CATALOG[0];
}
