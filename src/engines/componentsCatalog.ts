import { EngineId } from './catalog';
import { ComponentInfo } from '../types/components';

export const ENGINE_COMPONENT_INFO: Record<string, ComponentInfo> = {
  rotor: {
    id: 'rotor',
    name: 'Triangular Rotor',
    whatItIs: 'A curved three-sided Reuleaux triangle that orbits inside the figure-8 housing.',
    whatItDoes: 'Each of its three flanks forms a moving combustion chamber that sweeps through intake, compression, power, and exhaust simultaneously.',
    interactsWith: 'Rides on the eccentric shaft lobe while its internal ring gear walks around the fixed stationary gear at 1/3 shaft speed.',
    accentColor: '#F59E0B',
  },
  apex_seals: {
    id: 'apex_seals',
    name: 'Spring-Loaded Apex Seals',
    whatItIs: 'Precision carbon-ceramic or metallic sealing strips at each of the rotor’s three tips.',
    whatItDoes: 'Press outward against the housing wall to keep high-pressure combustion gases from leaking into neighboring chambers.',
    interactsWith: 'Slide continuously along the epitrochoid housing liner, doing the same job piston rings do in a piston engine.',
    accentColor: '#FBBF24',
  },
  eccentric_shaft: {
    id: 'eccentric_shaft',
    name: 'Eccentric Output Shaft',
    whatItIs: 'The rotary engine’s equivalent of a crankshaft, featuring an off-center circular lobe.',
    whatItDoes: 'Converts the off-center orbital push of the rotor into smooth high-RPM rotational torque.',
    interactsWith: 'Spins three times faster than the rotor—completing one full shaft turn for every power pulse.',
    accentColor: '#CBD5E1',
  },
  stationary_gear: {
    id: 'stationary_gear',
    name: 'Phasing Gearset',
    whatItIs: 'A fixed outer gear bolted to the side housing meshing with a larger internal gear inside the rotor.',
    whatItDoes: 'Forces the rotor to trace the exact epitrochoid path so its three tips always graze the housing wall.',
    interactsWith: 'Maintains the strict 3:1 speed relationship between the eccentric shaft and the orbiting rotor.',
    accentColor: '#94A3B8',
  },
  spark_plug: {
    id: 'spark_plug',
    name: 'Spark Plug',
    whatItIs: 'A high-voltage ceramic-insulated electrode threaded into the combustion chamber roof.',
    whatItDoes: 'Fires a timed electrical arc across its gap to ignite the compressed air-fuel mixture at peak pressure.',
    interactsWith: 'Triggers the rapid expansion of hot gas that drives the piston or rotor through the power stroke.',
    accentColor: '#F97316',
  },
  intake_port: {
    id: 'intake_port',
    name: 'Intake Manifold & Port',
    whatItIs: 'The sculpted passage guiding fresh air and atomized fuel toward the cylinder or rotor chamber.',
    whatItDoes: 'Channels cool, dense air into the engine whenever suction is created during the intake phase.',
    interactsWith: 'Feeds past the intake valve (or peripheral/side port in a rotary) straight into the expanding chamber.',
    accentColor: '#38BDF8',
  },
  exhaust_port: {
    id: 'exhaust_port',
    name: 'Exhaust Manifold & Port',
    whatItIs: 'The heat-resistant header passage leading out of the combustion chamber.',
    whatItDoes: 'Scavenges spent, high-temperature exhaust gases out of the cylinder so a clean charge can enter next.',
    interactsWith: 'Opens right after the power stroke—and in turbocharged setups, spins the exhaust turbine wheel.',
    accentColor: '#FB7185',
  },
  piston: {
    id: 'piston',
    name: 'Machined Aluminum Piston',
    whatItIs: 'A cylindrical metal plunger fitted with compression and oil-control rings inside the cylinder bore.',
    whatItDoes: 'Moves up and down to draw in air, squeeze it tight, and catch the explosive push of combustion.',
    interactsWith: 'Transfers combustion force through its wrist pin into the connecting rod while piston rings seal the cylinder wall.',
    accentColor: '#E2E8F0',
  },
  connecting_rod: {
    id: 'connecting_rod',
    name: 'Forged I-Beam Connecting Rod',
    whatItIs: 'A rigid steel or titanium link joining the piston wrist pin to the spinning crankshaft throw.',
    whatItDoes: 'Swings side-to-side as it converts straight-line piston motion into circular crankshaft rotation.',
    interactsWith: 'Pivots on the piston pin at the small end and spins around the oiled crankpin journal at the big end.',
    accentColor: '#94A3B8',
  },
  crankshaft: {
    id: 'crankshaft',
    name: 'Counterweighted Crankshaft',
    whatItIs: 'The engine’s central backbone shaft with offset crankpins and heavy balance counterweights.',
    whatItDoes: 'Turns piston reciprocation into continuous rotational torque sent out to the transmission.',
    interactsWith: 'Carries every connecting rod, drives the timing belt/chain at the nose, and turns the flywheel at the tail.',
    accentColor: '#F59E0B',
  },
  intake_valve: {
    id: 'intake_valve',
    name: 'Poppet Intake Valve & Spring',
    whatItIs: 'A mushroom-shaped steel valve held closed by a coiled spring inside the cylinder head.',
    whatItDoes: 'Drops open during the intake stroke to admit fresh air-fuel mixture, then snaps shut to seal compression.',
    interactsWith: 'Pushed open by the spinning camshaft lobe and snapped shut by the helical valve spring.',
    accentColor: '#38BDF8',
  },
  exhaust_valve: {
    id: 'exhaust_valve',
    name: 'Poppet Exhaust Valve & Spring',
    whatItIs: 'A high-heat alloy poppet valve on the hot side of the cylinder head.',
    whatItDoes: 'Opens near the bottom of the power stroke so the rising piston can sweep burnt gases out.',
    interactsWith: 'Timed by the exhaust camshaft lobe to close cleanly before the next compression stroke begins.',
    accentColor: '#FB7185',
  },
  camshaft: {
    id: 'camshaft',
    name: '2:1 Overhead Camshaft',
    whatItIs: 'A rotating shaft studded with egg-shaped cam lobes positioned above the valves.',
    whatItDoes: 'Converts steady rotation into precisely timed downward pushes that open intake and exhaust valves.',
    interactsWith: 'Driven at exactly half crankshaft speed by the timing belt or chain so valves open once every two crank turns.',
    accentColor: '#FBBF24',
  },
  timing_belt: {
    id: 'timing_belt',
    name: 'Toothed Timing Drive',
    whatItIs: 'A cogged belt or roller chain linking the crankshaft sprocket to the camshaft gear.',
    whatItDoes: 'Locks crankshaft and camshaft rotation in a strict 2:1 ratio so pistons and valves never collide.',
    interactsWith: 'Wraps around the crank gear (1× speed) and larger 2×-tooth cam gears (0.5× speed).',
    accentColor: '#FBBF24',
  },
  flywheel: {
    id: 'flywheel',
    name: 'Inertia Flywheel',
    whatItIs: 'A heavy machined steel disc bolted to the rear end of the crankshaft.',
    whatItDoes: 'Stores rotational momentum between firing pulses to smooth out vibration and idle speed.',
    interactsWith: 'Provides the friction surface where the transmission’s clutch or torque converter bolts on.',
    accentColor: '#94A3B8',
  },
  reed_valve: {
    id: 'reed_valve',
    name: 'One-Way Reed Valve',
    whatItIs: 'Flexible spring-steel or carbon petals guarding the crankcase intake tract.',
    whatItDoes: 'Bends open under crankcase vacuum to let fresh fuel-air enter, then slams shut as pressure builds.',
    interactsWith: 'Allows a valveless 2-stroke engine to use the crankcase itself as a pre-compression pump.',
    accentColor: '#38BDF8',
  },
  transfer_port: {
    id: 'transfer_port',
    name: 'Scavenging Transfer Port',
    whatItIs: 'A curved passage cast into the cylinder wall linking the crankcase to the upper bore.',
    whatItDoes: 'Shoots fresh pressurized charge upward from the crankcase when uncovered by the descending piston.',
    interactsWith: 'Works alongside the exhaust port to push burnt gas out while refilling the cylinder in a single stroke.',
    accentColor: '#38BDF8',
  },
  master_rod: {
    id: 'master_rod',
    name: 'Master & Articulated Link Rods',
    whatItIs: 'One heavy master connecting rod carrying knuckle pins for the other four radial link rods.',
    whatItDoes: 'Allows all five radially arranged pistons to push on a single shared crankpin without colliding.',
    interactsWith: 'Centralizes every cylinder’s force onto one compact aircraft-style crankshaft throw.',
    accentColor: '#F59E0B',
  },
  crank_gears: {
    id: 'crank_gears',
    name: 'Coupled Twin-Crank Gears',
    whatItIs: 'Meshing spur gears linking the upper and lower boxer crankshafts to a central output gear.',
    whatItDoes: 'Synchronizes both stacked crankshafts and merges their power into a single drive shaft.',
    interactsWith: 'Forces upper and lower cranks to stay perfectly phased while canceling engine rocking vibration.',
    accentColor: '#F59E0B',
  },
  uniflow_chamber: {
    id: 'uniflow_chamber',
    name: 'Headless Shared Combustion Dome',
    whatItIs: 'A shared combustion pocket formed directly between two opposing piston crowns.',
    whatItDoes: 'Eliminates the traditional cylinder head—cutting heat loss and allowing straight-through uniflow scavenging.',
    interactsWith: 'Compressed simultaneously by both pistons while an off-phase exhaust crank opens exhaust ports slightly early.',
    accentColor: '#FBBF24',
  },
  inlet_fan: {
    id: 'inlet_fan',
    name: 'Inlet Fan & Intake Diffuser',
    whatItIs: 'Wide-chord curved fan blades at the mouth of the turbine engine.',
    whatItDoes: 'Draws in a continuous river of cold air and speeds it smoothly into the compressor core.',
    interactsWith: 'Bolted directly to the main central spool shaft spun by the rear turbine.',
    accentColor: '#38BDF8',
  },
  compressor: {
    id: 'compressor',
    name: 'Multi-Stage Axial Compressor',
    whatItIs: 'Alternating rows of spinning rotor airfoils and stationary stator vanes inside a narrowing duct.',
    whatItDoes: 'Squeezes incoming air to high pressure and temperature step-by-step before fuel is added.',
    interactsWith: 'Driven mechanically by the central shaft using roughly two-thirds of the rear turbine’s power.',
    accentColor: '#FBBF24',
  },
  combustor: {
    id: 'combustor',
    name: 'Annular Combustor',
    whatItIs: 'A continuous ring-shaped flame chamber wrapped around the central shaft.',
    whatItDoes: 'Mixes fuel with high-pressure air and burns it continuously at steady pressure instead of in pulses.',
    interactsWith: 'Feeds superheated, rapidly expanding gas directly into the turbine blades behind it.',
    accentColor: '#F97316',
  },
  turbine: {
    id: 'turbine',
    name: 'Power Turbine & Exhaust Nozzle',
    whatItIs: 'Heat-resistant superalloy airfoil wheels mounted at the hot rear of the engine.',
    whatItDoes: 'Extracts kinetic energy from the blazing exhaust stream to spin the compressor up front and create thrust.',
    interactsWith: 'Locked to the same central shaft as the compressor, forming a self-sustaining continuous Brayton loop.',
    accentColor: '#FB7185',
  },
};

export function getEngineComponentIds(engineId: EngineId): string[] {
  switch (engineId) {
    case 'wankel':
    case 'twin_rotor':
      return ['rotor', 'apex_seals', 'eccentric_shaft', 'stationary_gear', 'spark_plug', 'intake_port', 'exhaust_port'];
    case 'two_stroke':
      return ['piston', 'connecting_rod', 'crankshaft', 'reed_valve', 'transfer_port', 'exhaust_port', 'spark_plug'];
    case 'radial':
      return ['piston', 'master_rod', 'crankshaft', 'spark_plug', 'intake_port', 'exhaust_port'];
    case 'h_block':
      return ['piston', 'connecting_rod', 'crank_gears', 'spark_plug', 'intake_port', 'exhaust_port'];
    case 'opposed_piston':
      return ['piston', 'connecting_rod', 'crankshaft', 'uniflow_chamber', 'intake_port', 'exhaust_port', 'spark_plug'];
    case 'gas_turbine':
      return ['inlet_fan', 'compressor', 'combustor', 'turbine'];
    case 'four_stroke':
    case 'inline_3':
    case 'inline_4':
    case 'inline_5':
    case 'inline_6':
      return ['piston', 'connecting_rod', 'crankshaft', 'intake_valve', 'exhaust_valve', 'camshaft', 'timing_belt', 'spark_plug', 'flywheel'];
    default:
      return ['piston', 'connecting_rod', 'crankshaft', 'camshaft', 'intake_port', 'exhaust_port', 'spark_plug'];
  }
}
