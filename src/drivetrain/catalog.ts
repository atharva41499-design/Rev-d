export type DrivetrainId =
  | 'fwd'
  | 'rwd'
  | 'awd'
  | 'part_time_4wd'
  | 'ev_dual_awd';

export type DiffType = 'open' | 'lsd' | 'locked' | 'torque_vectoring';

export type TransferCaseMode = '2H' | '4H' | '4L';

export type SurfaceType = 'dry' | 'wet' | 'ice';

export interface DrivetrainSequenceStep {
  step: number;
  title: string;
  detail: string;
}

export interface DrivetrainSpec {
  id: DrivetrainId;
  name: string;
  shortName: string;
  subtitle: string;
  finalDriveRatio: number;
  lowRangeRatio?: number;
  hasFrontDrive: boolean;
  hasRearDrive: boolean;
  hasCenterDiff: boolean;
  hasTransferCase: boolean;
  isElectric: boolean;
  maxInputRpm: number;
  idleRpm: number;
  supportedDiffs: DiffType[];
  defaultDiff: DiffType;
  whatItIs: string;
  operatingPrinciple: string;
  advantages: string;
  limitations: string;
  applications: string;
  weightBias: string;
  torqueRoutingSummary: string;
  handlingCharacter: string;
  tractionProfile: string;
  operatingSequence: DrivetrainSequenceStep[];
}

export const SURFACE_MU: Record<SurfaceType, number> = {
  dry: 1.0,
  wet: 0.56,
  ice: 0.14,
};

export const SURFACE_LABEL: Record<SurfaceType, string> = {
  dry: 'Dry Asphalt',
  wet: 'Wet Tarmac',
  ice: 'Black Ice',
};

export interface DiffSpecInfo {
  id: DiffType;
  label: string;
  shortLabel: string;
  summary: string;
}

export const DIFF_CATALOG: Record<DiffType, DiffSpecInfo> = {
  open: {
    id: 'open',
    label: 'Open Differential',
    shortLabel: 'Open',
    summary:
      'Splits torque 50/50 via free spider gears. Smooth in dry turns, but if one wheel hits ice, total axle grip drops to twice the slipping wheel.',
  },
  lsd: {
    id: 'lsd',
    label: 'Limited-Slip (LSD)',
    shortLabel: 'LSD',
    summary:
      'Clutch packs or helical Torsen gears resist speed differences, automatically transferring up to ~75% of torque away from a spinning wheel to the tire with grip.',
  },
  locked: {
    id: 'locked',
    label: 'Locked Differential',
    shortLabel: 'Locked',
    summary:
      'Mechanically couples left and right half-shafts 1:1. Unstoppable on split-ice or mud climbs, but forces outer/inner tire scrub when turning sharply on dry pavement.',
  },
  torque_vectoring: {
    id: 'torque_vectoring',
    label: 'Torque Vectoring',
    shortLabel: 'Vectoring',
    summary:
      'Active dual clutches or twin motors overdrive the outside wheel in corners to sharpen turn-in while instantly clamping wheelspin on ice.',
  },
};

export const DRIVETRAIN_CATALOG: DrivetrainSpec[] = [
  {
    id: 'fwd',
    name: 'Front-Wheel Drive (FWD)',
    shortName: 'Transverse Transaxle & CV Half-Shafts',
    subtitle: 'Front Steer & Drive · 3.94:1 Final Drive',
    finalDriveRatio: 3.94,
    hasFrontDrive: true,
    hasRearDrive: false,
    hasCenterDiff: false,
    hasTransferCase: false,
    isElectric: false,
    maxInputRpm: 7200,
    idleRpm: 850,
    supportedDiffs: ['open', 'lsd', 'locked'],
    defaultDiff: 'open',
    whatItIs:
      'A compact transverse layout where engine, transaxle, and front differential sit directly between the front steered wheels.',
    operatingPrinciple:
      'Power flows straight from the transaxle ring gear into a front differential and through constant-velocity (CV) half-shafts that flex smoothly as the front wheels steer up to 35 degrees.',
    advantages:
      'Maximizes cabin space, reduces weight and drivetrain friction losses, and puts engine mass over the driven tires for snow traction.',
    limitations:
      'Front tires share steering, braking, and acceleration grip—hard throttle on uneven surfaces can pull the steering wheel (torque steer) or cause understeer.',
    applications: 'Compact hatchbacks, hot hatches, everyday sedans, front-drive rally builds.',
    weightBias: '62% Front / 38% Rear',
    torqueRoutingSummary: 'Transverse Gearbox → Front Diff → CV Half-Shafts (100% Front)',
    handlingCharacter: 'Predictable straight-line stability; tends toward throttle-on understeer at the limit.',
    tractionProfile: 'Engine weight presses front tires into snow; rear axle rolls freely.',
    operatingSequence: [
      {
        step: 1,
        title: 'Transaxle Ring & Pinion',
        detail: 'Output pinion turns the helical front final-drive ring gear inside the compact transaxle case.',
      },
      {
        step: 2,
        title: 'Front Differential Carrier',
        detail: 'Spider gears equalize left/right axle torque while permitting outer-wheel overspeed during turns.',
      },
      {
        step: 3,
        title: 'Articulating CV Half-Shafts',
        detail: 'Constant-velocity joints transmit smooth rotary motion across steep front steering angles.',
      },
      {
        step: 4,
        title: 'Trailing Rear Axle',
        detail: 'Rear hubs carry zero driveline torque and roll freely to stabilize the chassis.',
      },
    ],
  },
  {
    id: 'rwd',
    name: 'Rear-Wheel Drive (RWD)',
    shortName: 'Longitudinal Propshaft & Hypoid Rear Axle',
    subtitle: 'Pure Front Steer · 3.73:1 Hypoid Final Drive',
    finalDriveRatio: 3.73,
    hasFrontDrive: false,
    hasRearDrive: true,
    hasCenterDiff: false,
    hasTransferCase: false,
    isElectric: false,
    maxInputRpm: 7500,
    idleRpm: 850,
    supportedDiffs: ['open', 'lsd', 'locked', 'torque_vectoring'],
    defaultDiff: 'lsd',
    whatItIs:
      'The classic balanced sports layout sending engine power down a central driveshaft to a dedicated rear hypoid differential.',
    operatingPrinciple:
      'Front wheels steer cleanly with zero driveline forces. A spinning propshaft enters the rear pumpkin via a 90° hypoid pinion and ring gear, splitting torque across rear half-shafts.',
    advantages:
      'Near-50/50 weight balance, zero torque steer, and natural rear weight transfer under acceleration that presses rear tires harder into the asphalt.',
    limitations:
      'Requires a heavy central driveshaft tunnel and loses launch traction sooner on slick winter surfaces without weight over the rear axle.',
    applications: 'Sports coupes, drifting machines, muscle cars, grand tourers, RWD trucks.',
    weightBias: '51% Front / 49% Rear',
    torqueRoutingSummary: 'Longitudinal Engine → Propshaft → 90° Hypoid Rear Diff (100% Rear)',
    handlingCharacter: 'Zero torque steer; pure steering turn-in with throttle-adjustable oversteer balance.',
    tractionProfile: 'Rear squat boosts dry-asphalt launches; lighter rear loses grip faster on ice.',
    operatingSequence: [
      {
        step: 1,
        title: 'Central Propshaft & U-Joints',
        detail: 'Spins longitudinally from gearbox tailhousing toward the rear differential pinion.',
      },
      {
        step: 2,
        title: '90° Hypoid Ring & Pinion',
        detail: 'Turns longitudinal driveshaft rotation 90 degrees outward with a 3.73:1 torque multiplication.',
      },
      {
        step: 3,
        title: 'Rear Differential Action',
        detail: 'Routes drive to both rear wheels—or locks up under LSD/Locker control when one side slips.',
      },
      {
        step: 4,
        title: 'Unencumbered Front Steer',
        detail: 'Front tires dedicate 100% of their contact patch to crisp steering turn-in and braking.',
      },
    ],
  },
  {
    id: 'awd',
    name: 'Full-Time AWD (Center Diff)',
    shortName: 'Symmetrical Center Differential · 3-Diff Routing',
    subtitle: 'Active F/R Split · 3.90:1 Final Drive',
    finalDriveRatio: 3.9,
    hasFrontDrive: true,
    hasRearDrive: true,
    hasCenterDiff: true,
    hasTransferCase: false,
    isElectric: false,
    maxInputRpm: 7400,
    idleRpm: 850,
    supportedDiffs: ['open', 'lsd', 'locked', 'torque_vectoring'],
    defaultDiff: 'lsd',
    whatItIs:
      'An all-weather all-wheel-drive architecture using three differentials (front, center, and rear) to drive all four tires continuously on dry pavement.',
    operatingPrinciple:
      'The center differential splits power between front and rear propshafts while absorbing front-to-rear wheel speed differences in sharp corners without binding.',
    advantages:
      'Seamless all-surface grip on dry, wet, and snowy tarmac with zero manual mode switching and crisp corner exit drive.',
    limitations:
      'Added rotational mass and driveline drag across three gearboxes reduces peak efficiency compared with 2WD.',
    applications: 'Rally-bred sedans, performance estates, luxury all-weather grand tourers.',
    weightBias: '54% Front / 46% Rear',
    torqueRoutingSummary: 'Engine → Center Diff → Dual Propshafts → Front & Rear Axle Diffs',
    handlingCharacter: 'Neutral all-weather poise; absorbs front/rear turn radius mismatch smoothly on dry tarmac.',
    tractionProfile: 'Automatically shifts bias toward the grippier axle on wet tarmac or snow.',
    operatingSequence: [
      {
        step: 1,
        title: 'Center Planetary / Torsen Diff',
        detail: 'Divides gearbox torque between front and rear driveshafts and biases toward the grippier axle.',
      },
      {
        step: 2,
        title: 'Front & Rear Propshafts',
        detail: 'Simultaneously spin front transaxle and rear hypoid differentials.',
      },
      {
        step: 3,
        title: 'Three-Way Speed Compensation',
        detail: 'Center diff resolves front/rear arc differences while axle diffs resolve left/right turn speeds.',
      },
      {
        step: 4,
        title: 'Four-Corner Traction',
        detail: 'Distributes thrust across all four contact patches for maximum launch and wet-road stability.',
      },
    ],
  },
  {
    id: 'part_time_4wd',
    name: 'Part-Time 4WD (Transfer Case)',
    shortName: '2H / 4H / 4L Mechanical Transfer Case',
    subtitle: '2.72:1 Low-Range Reduction · 4.10:1 Axle Ratio',
    finalDriveRatio: 4.1,
    lowRangeRatio: 2.72,
    hasFrontDrive: true,
    hasRearDrive: true,
    hasCenterDiff: false,
    hasTransferCase: true,
    isElectric: false,
    maxInputRpm: 6500,
    idleRpm: 750,
    supportedDiffs: ['open', 'lsd', 'locked'],
    defaultDiff: 'locked',
    whatItIs:
      'A rugged off-road system featuring a chain/gear-driven transfer case with selectable 2H highway, 4H locked, and 4L crawler low-range.',
    operatingPrinciple:
      'In 2H only the rear shaft drives. Selecting 4H locks front and rear driveshafts together 50/50. Selecting 4L routes power through a 2.72:1 planetary reduction for huge rock-crawling torque.',
    advantages:
      'Brute mechanical durability and multiplied low-range crawling torque that climbs steep loose grades no open AWD system can survive.',
    limitations:
      'With no center differential, driving 4H/4L on dry high-grip pavement during tight turns binds the driveline between front and rear axles.',
    applications: 'Body-on-frame off-roaders, trail rigs, heavy-duty pickup trucks, overland explorers.',
    weightBias: '55% Front / 45% Rear',
    torqueRoutingSummary: 'Transfer Case (2H/4H/4L) → Locked Front & Rear Propshafts → Heavy Axles',
    handlingCharacter: 'Locked 4H/4L scrubs in tight dry turns; 2H disconnects front drive for clean highway turns.',
    tractionProfile: '2.72:1 4L low-range crawls steep mud & split-ice grades effortlessly.',
    operatingSequence: [
      {
        step: 1,
        title: '2H Rear-Drive Cruise',
        detail: 'Front output disconnects at the transfer case for quiet, low-drag highway driving.',
      },
      {
        step: 2,
        title: '4H Locked Transfer',
        detail: 'Dog collar rigidly couples front and rear propshafts 1:1 for loose snow, gravel, and sand.',
      },
      {
        step: 3,
        title: '4L Planetary Low-Range',
        detail: 'Engages 2.72:1 reduction gearset inside the transfer case—nearly tripling wheel torque.',
      },
      {
        step: 4,
        title: 'Axle Lockers Engaged',
        detail: 'Locking axle differentials forces all four tires to pull in unison even with wheels lifted.',
      },
    ],
  },
  {
    id: 'ev_dual_awd',
    name: 'Dual-Motor EV AWD (e-Axles)',
    shortName: 'Twin Independent e-Axles & Software Vectoring',
    subtitle: 'Zero Mechanical Propshaft · 9.0:1 e-Reduction',
    finalDriveRatio: 9.0,
    hasFrontDrive: true,
    hasRearDrive: true,
    hasCenterDiff: false,
    hasTransferCase: false,
    isElectric: true,
    maxInputRpm: 16000,
    idleRpm: 0,
    supportedDiffs: ['open', 'lsd', 'torque_vectoring'],
    defaultDiff: 'torque_vectoring',
    whatItIs:
      'A modern electric powertrain placing dedicated drive motors directly on the front and rear axles with millisecond electronic torque balancing.',
    operatingPrinciple:
      'Instead of a central driveshaft or mechanical transfer case, dual inverters apportion power front-to-rear by software—cutting slip instantaneously and harvesting regenerative braking.',
    advantages:
      'Instant millisecond traction control, flat cabin floor with zero propshaft tunnel, and independent front/rear torque vectoring.',
    limitations:
      'Single-motor per axle still relies on differential action (or brake-based vectoring) between left and right tires unless dual-motor rear is fitted.',
    applications: 'Performance electric sedans, electric rally crossovers, dual-motor EV SUVs.',
    weightBias: '49% Front / 51% Rear (Low Skate)',
    torqueRoutingSummary: 'Underbody Battery → Twin Inverters → Independent Front & Rear e-Axles',
    handlingCharacter: 'Ultra-low center of gravity; rear-biased launch & software-vectored corner exit.',
    tractionProfile: '2ms electronic inverter modulation cuts ice wheelspin before mechanical tires hop.',
    operatingSequence: [
      {
        step: 1,
        title: 'Dual Inverter Modulation',
        detail: 'Front and rear SiC inverters synthesize instantaneous 3-phase current with zero shaft lag.',
      },
      {
        step: 2,
        title: 'Electronic F/R Torque Split',
        detail: 'Shifts torque rearward on hard launches and forward during regenerative braking.',
      },
      {
        step: 3,
        title: '9.0:1 Helical e-Axle Reduction',
        detail: 'Steps down high-speed rotor spin directly into each axle differential carrier.',
      },
      {
        step: 4,
        title: 'Millisecond Slip Clamping',
        detail: 'Detects ice slip within 2 milliseconds and redirects torque to high-grip tires.',
      },
    ],
  },
];

export function getDrivetrainSpec(id: DrivetrainId): DrivetrainSpec {
  return DRIVETRAIN_CATALOG.find((d) => d.id === id) ?? DRIVETRAIN_CATALOG[1];
}
