import { ComponentInfo } from '../types/components';
import { DrivetrainId } from './catalog';

export const DRIVETRAIN_COMPONENT_INFO: Record<string, ComponentInfo> = {
  power_unit: {
    id: 'power_unit',
    name: 'Power Unit & Output',
    whatItIs:
      'The engine and transmission output assembly (or front e-motor on dual-motor EVs) supplying torque into the driveline.',
    whatItDoes:
      'Converts combustion or electric current into rotational speed and torque scaled by throttle demand.',
    interactsWith: 'Propshaft (RWD/AWD/4WD) or front transaxle differential (FWD/EV).',
    accentColor: '#38BDF8',
  },
  propshaft: {
    id: 'propshaft',
    name: 'Driveshaft (Propshaft) & U-Joints',
    whatItIs:
      'A balanced longitudinal tubular shaft fitted with universal or constant-velocity joints running down the chassis centerline.',
    whatItDoes:
      'Transfers gearbox output rotation rearward along the vehicle to drive the rear differential pinion.',
    interactsWith: 'Transmission output, center diff / transfer case, and rear hypoid pinion.',
    accentColor: '#E5A93C',
  },
  center_diff: {
    id: 'center_diff',
    name: 'Center Differential',
    whatItIs:
      'A planetary or helical Torsen differential sitting between the front and rear driveshafts on full-time AWD vehicles.',
    whatItDoes:
      'Divides torque front-to-rear while allowing front tires to travel a wider cornering arc without driveline bind.',
    interactsWith: 'Front transaxle diff and rear propshaft.',
    accentColor: '#F59E0B',
  },
  transfer_case: {
    id: 'transfer_case',
    name: '2H / 4H / 4L Transfer Case',
    whatItIs:
      'A heavy-duty gear and chain distribution box bolted behind the transmission in part-time 4WD trucks.',
    whatItDoes:
      'Engages front-axle drive in 4H/4L and routes power through a 2.72:1 planetary reduction gearset in 4L.',
    interactsWith: 'Transmission output, front propshaft, and rear propshaft.',
    accentColor: '#FB923C',
  },
  front_diff: {
    id: 'front_diff',
    name: 'Front Axle Differential',
    whatItIs:
      'The ring gear, carrier, and spider gear assembly splitting power across the front steered axle.',
    whatItDoes:
      'Permits smooth outside-wheel overspeed in turns or shifts torque away from ice under LSD/Vectoring control.',
    interactsWith: 'Power unit / front propshaft and left & right front CV half-shafts.',
    accentColor: '#38BDF8',
  },
  rear_diff: {
    id: 'rear_diff',
    name: 'Rear Hypoid Differential',
    whatItIs:
      'An offset hypoid ring-and-pinion gearset housing internal spider bevel gears or clutch packs inside the rear axle.',
    whatItDoes:
      'Turns longitudinal propshaft motion 90° outward and governs Open, LSD, Locked, or Vectoring wheel split.',
    interactsWith: 'Rear propshaft pinion and left & right rear axle half-shafts.',
    accentColor: '#F59E0B',
  },
  half_shafts: {
    id: 'half_shafts',
    name: 'Axle Half-Shafts & CV Joints',
    whatItIs:
      'Splined steel output shafts with articulating constant-velocity joints running from each differential to the wheel hubs.',
    whatItDoes:
      'Carries independent left/right speed and final torque directly out to each tire even at steep steering angles.',
    interactsWith: 'Axle differential side gears and wheel hub bearings.',
    accentColor: '#A3E635',
  },
  wheels: {
    id: 'wheels',
    name: 'Tires & Road Contact Patches',
    whatItIs:
      'The rubber-to-road interface where available grip (Dry, Wet, or Ice) limits how much axle torque becomes forward push.',
    whatItDoes:
      'Translates axle torque into vehicle motion; exceeding surface grip triggers wheelspin or locked-turn tire scrub.',
    interactsWith: 'Axle half-shafts, steering knuckles, and road surface patches.',
    accentColor: '#34D399',
  },
};

export function getDrivetrainComponentIds(id: DrivetrainId): string[] {
  const base = ['power_unit'];
  if (id === 'fwd') {
    return [...base, 'front_diff', 'half_shafts', 'wheels'];
  }
  if (id === 'rwd') {
    return [...base, 'propshaft', 'rear_diff', 'half_shafts', 'wheels'];
  }
  if (id === 'awd') {
    return [...base, 'center_diff', 'propshaft', 'front_diff', 'rear_diff', 'half_shafts', 'wheels'];
  }
  if (id === 'part_time_4wd') {
    return [...base, 'transfer_case', 'propshaft', 'front_diff', 'rear_diff', 'half_shafts', 'wheels'];
  }
  return [...base, 'front_diff', 'rear_diff', 'half_shafts', 'wheels'];
}
