import { TransmissionId } from './catalog';
import { ComponentInfo } from '../types/components';

export const TRANSMISSION_COMPONENT_INFO: Record<string, ComponentInfo> = {
  // Manual
  mt_clutch: {
    id: 'mt_clutch',
    name: 'Flywheel & Diaphragm Clutch',
    whatItIs: 'A clamping pressure plate and spring-loaded friction disc sandwiched against the engine flywheel.',
    whatItDoes: 'Smoothly connects or disconnects engine rotation from the gearbox input shaft when you press the clutch pedal.',
    interactsWith: 'Releases load off the input shaft so synchronizers can match speeds cleanly before shifting.',
    accentColor: '#38BDF8',
  },
  mt_input: {
    id: 'mt_input',
    name: 'Input Shaft & Drive Gear',
    whatItIs: 'The front shaft carrying power from the clutch disc straight into the gearbox.',
    whatItDoes: 'Spins the lower countershaft continuously whenever the clutch is engaged.',
    interactsWith: 'Meshes directly with the countershaft’s primary gear and holds the input end of the mainshaft.',
    accentColor: '#38BDF8',
  },
  mt_countershaft: {
    id: 'mt_countershaft',
    name: 'Countershaft (Layshaft)',
    whatItIs: 'A lower solid shaft machined with fixed gears of increasing sizes.',
    whatItDoes: 'Turns in the opposite direction to the input shaft, driving all forward speed gears on the upper shaft.',
    interactsWith: 'Keeps gears 1 through 4 in constant mesh so no gear teeth ever need to clash sideways.',
    accentColor: '#64748B',
  },
  mt_synchro: {
    id: 'mt_synchro',
    name: 'Synchronizer Sleeve & Brass Ring',
    whatItIs: 'A sliding splined collar paired with a friction cone ring riding on the output shaft.',
    whatItDoes: 'Matches the speed of a free-spinning gear to the output shaft, then locks it solidly in place.',
    interactsWith: 'Slid left or right by the shift fork when you move the gear lever.',
    accentColor: '#FBBF24',
  },
  mt_reverse: {
    id: 'mt_reverse',
    name: 'Reverse Idler Gear',
    whatItIs: 'A small third gear positioned between the countershaft and output shaft.',
    whatItDoes: 'Adds an extra gear mesh to flip the output shaft’s rotation backwards.',
    interactsWith: 'Engages only in Reverse, reversing torque direction without reversing the engine.',
    accentColor: '#FB7185',
  },

  // Automatic
  at_converter: {
    id: 'at_converter',
    name: 'Fluid Torque Converter',
    whatItIs: 'A sealed donut-shaped fluid coupling containing an impeller, turbine, stator, and lockup clutch.',
    whatItDoes: 'Transfers engine power through spinning ATF oil for smooth stops, multiplies launch torque, and locks solid at cruise.',
    interactsWith: 'Drives the planetary gearset’s input shaft smoothly without a foot-operated clutch.',
    accentColor: '#38BDF8',
  },
  at_sun: {
    id: 'at_sun',
    name: 'Central Sun Gear',
    whatItIs: 'The innermost 24-tooth gear at the center of the planetary gearset.',
    whatItDoes: 'Either drives the planet pinions (1st/Reverse), locks with the ring (3rd), or is held still (2nd/4th).',
    interactsWith: 'Meshes constantly with all four surrounding planet gears.',
    accentColor: '#FBBF24',
  },
  at_planets: {
    id: 'at_planets',
    name: 'Planet Carrier & Pinions',
    whatItIs: 'Four orbiting pinion gears mounted on a spider carrier frame.',
    whatItDoes: 'Walks around inside the ring gear while spinning on individual pins to output multiplied or overdrive torque.',
    interactsWith: 'Bridges the inner sun gear and outer ring gear simultaneously.',
    accentColor: '#CBD5E1',
  },
  at_ring: {
    id: 'at_ring',
    name: 'Internal Ring Gear',
    whatItIs: 'A large outer hoop lined with 72 internal gear teeth.',
    whatItDoes: 'Can be held stationary by hydraulic bands for 1st gear, driven for 2nd, or spun in overdrive in 4th.',
    interactsWith: 'Surrounds and meshes with the outer edges of all four planet gears.',
    accentColor: '#FB7185',
  },
  at_clutches: {
    id: 'at_clutches',
    name: 'Hydraulic Clutch Packs & Brake Bands',
    whatItIs: 'Pressurized multi-disc clutches and contracting bands controlled by the valve body.',
    whatItDoes: 'Clamp or release the sun, carrier, or ring gear in milliseconds to change ratios under full load.',
    interactsWith: 'Overlap smoothly during shifts so forward power never drops out.',
    accentColor: '#34D399',
  },

  // DCT
  dct_clutch_a: {
    id: 'dct_clutch_a',
    name: 'Clutch A (Odd Gears 1·3·5)',
    whatItIs: 'One half of the concentric dual-clutch assembly, connected to the solid inner input shaft.',
    whatItDoes: 'Transmits engine torque exclusively to odd-numbered gears (1st, 3rd, and 5th).',
    interactsWith: 'Cross-fades simultaneously with Clutch B during upshifts and downshifts.',
    accentColor: '#38BDF8',
  },
  dct_clutch_b: {
    id: 'dct_clutch_b',
    name: 'Clutch B (Even Gears 2·4·6)',
    whatItIs: 'The second concentric clutch, connected to the hollow outer input shaft.',
    whatItDoes: 'Transmits engine torque exclusively to even-numbered gears (2nd, 4th, and 6th).',
    interactsWith: 'Pre-selects the next ratio while Clutch A is carrying load, enabling sub-100ms shifts.',
    accentColor: '#F59E0B',
  },
  dct_shafts: {
    id: 'dct_shafts',
    name: 'Concentric Odd & Even Gearsets',
    whatItIs: 'Two independent gear trains sharing one output path inside a single housing.',
    whatItDoes: 'Allows the inactive gearset to slide its synchronizer into the next predicted gear ahead of time.',
    interactsWith: 'Merges onto the common output shaft through whichever clutch is clamped.',
    accentColor: '#34D399',
  },

  // CVT
  cvt_primary: {
    id: 'cvt_primary',
    name: 'Primary Variator Pulley',
    whatItIs: 'An engine-driven V-shaped cone pulley whose two halves slide closer together or farther apart.',
    whatItDoes: 'Squeezes the steel belt outward to a larger effective diameter for taller highway ratios, or opens wide for low launch ratios.',
    interactsWith: 'Moves inversely with the secondary pulley so belt tension stays rock-steady.',
    accentColor: '#38BDF8',
  },
  cvt_secondary: {
    id: 'cvt_secondary',
    name: 'Secondary Driven Pulley',
    whatItIs: 'The output V-cone pulley linked to the final drive and wheels.',
    whatItDoes: 'Adjusts its cone gap in opposite sync to the primary pulley to maintain constant belt length.',
    interactsWith: 'Delivers continuous, shift-shock-free torque multiplication across an infinite range of ratios.',
    accentColor: '#F59E0B',
  },
  cvt_belt: {
    id: 'cvt_belt',
    name: 'Segmented Steel Push-Belt',
    whatItIs: 'Hundreds of precision stamped steel blocks stacked onto layered maraging-steel bands.',
    whatItDoes: 'Pushes power in compression between the primary and secondary pulley cones without slipping.',
    interactsWith: 'Rides higher or lower along the tapered V-grooves as hydraulic clamping pressure changes.',
    accentColor: '#FDE68A',
  },

  // AMT
  amt_clutch_actuator: {
    id: 'amt_clutch_actuator',
    name: 'Electro-Hydraulic Clutch Actuator',
    whatItIs: 'A computer-controlled hydraulic slave piston mounted to the single dry clutch fork.',
    whatItDoes: 'Automatically disengages and modulates the clutch bite point with no foot pedal required.',
    interactsWith: 'Coordinates directly with engine throttle cut during every gear change.',
    accentColor: '#38BDF8',
  },
  amt_shift_tower: {
    id: 'amt_shift_tower',
    name: 'Robotic X-Y Shift Actuator',
    whatItIs: 'Twin electric/hydraulic solenoids perched atop the gearbox selector tower.',
    whatItDoes: 'Selects the gate and slides the synchronizer sleeve automatically through disengaging, shifting, and engaging phases.',
    interactsWith: 'Replaces the human hand on a traditional H-pattern shifter.',
    accentColor: '#F59E0B',
  },
  amt_gearset: {
    id: 'amt_gearset',
    name: '5-Speed Synchro Gearset',
    whatItIs: 'A lightweight manual-style constant-mesh gear train.',
    whatItDoes: 'Provides crisp mechanical efficiency (~96%) once the automated clutch locks back up.',
    interactsWith: 'Briefly interrupts torque during shifts while the single clutch opens to protect the synchros.',
    accentColor: '#CBD5E1',
  },

  // EV Drive
  ev_motor: {
    id: 'ev_motor',
    name: 'Permanent-Magnet Traction Motor',
    whatItIs: 'High-efficiency copper stator windings surrounding a spinning neodymium-magnet rotor.',
    whatItDoes: 'Creates maximum torque from 0 RPM—or acts as a generator during regenerative braking.',
    interactsWith: 'Bolted directly to the Stage 1 pinion with no clutch or torque converter needed.',
    accentColor: '#38BDF8',
  },
  ev_stage1: {
    id: 'ev_stage1',
    name: 'Stage 1 Helical Reduction (3.0:1)',
    whatItIs: 'A small high-speed motor pinion meshing with a larger angled-tooth intermediate gear.',
    whatItDoes: 'Drops blazing motor RPM (up to 16,000 RPM) by 3× while tripling torque silently.',
    interactsWith: 'Drives the Stage 2 pinion sharing the same intermediate shaft.',
    accentColor: '#CBD5E1',
  },
  ev_diff: {
    id: 'ev_diff',
    name: 'Stage 2 Bull Gear & Differential (9.0:1 Total)',
    whatItIs: 'A large final helical ring gear housing bevel spider gears for the left and right axles.',
    whatItDoes: 'Completes the 9.0:1 total torque multiplication and splits power smoothly to both wheels in turns.',
    interactsWith: 'Feeds braking momentum back into the motor during regen to recharge the battery.',
    accentColor: '#FBBF24',
  },
};

export function getTransmissionComponentIds(txId: TransmissionId): string[] {
  switch (txId) {
    case 'manual':
      return ['mt_clutch', 'mt_input', 'mt_countershaft', 'mt_synchro', 'mt_reverse'];
    case 'automatic':
      return ['at_converter', 'at_sun', 'at_planets', 'at_ring', 'at_clutches'];
    case 'dct':
      return ['dct_clutch_a', 'dct_clutch_b', 'dct_shafts'];
    case 'cvt':
      return ['cvt_primary', 'cvt_secondary', 'cvt_belt'];
    case 'amt':
      return ['amt_clutch_actuator', 'amt_shift_tower', 'amt_gearset'];
    case 'ev_drive':
      return ['ev_motor', 'ev_stage1', 'ev_diff'];
  }
}
