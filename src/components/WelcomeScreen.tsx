import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface WelcomeScreenProps {
  onSelectLab: (lab: 'engine' | 'transmission' | 'drivetrain') => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSelectLab }) => {
  const prefersReducedMotion = useReducedMotion();

  const fadeBackdrop = prefersReducedMotion
    ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
    : {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.45, ease: EASE_OUT_EXPO },
      };

  const stepMotion = (delay: number, yOffset = 14) =>
    prefersReducedMotion
      ? { initial: { opacity: 1, y: 0 }, animate: { opacity: 1, y: 0 } }
      : {
          initial: { opacity: 0, y: yOffset },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: EASE_OUT_EXPO },
        };

  return (
    <motion.div
      {...fadeBackdrop}
      data-testid="welcome-screen"
      className="min-h-screen w-full bg-[#090C12] text-[#EEF2F7] flex flex-col items-center justify-center px-5 py-12 sm:px-8"
    >
      <div className="w-full max-w-[440px] sm:max-w-[520px] rounded-3xl border border-slate-800/75 bg-[#0C1018] px-6 py-12 sm:px-10 sm:py-14 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
        {/* Brand & Tagline */}
        <div className="flex flex-col items-center text-center">
          <motion.h1
            {...stepMotion(0.2, 14)}
            className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white select-none"
          >
            REV&apos;D.
          </motion.h1>

          <motion.p
            {...stepMotion(0.48, 10)}
            className="mt-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.2em] text-[#E5A93C]"
          >
            LET CURIOSITY DRIVE.
          </motion.p>
        </div>

        {/* Three Minimal Lab Entry Cards */}
        <div className="mt-10 sm:mt-12 flex flex-col gap-3.5">
          <motion.button
            {...stepMotion(0.72, 14)}
            type="button"
            onClick={() => onSelectLab('engine')}
            data-testid="welcome-enter-engine"
            className="group w-full text-left rounded-2xl border border-slate-800 bg-[#0F141F] px-6 py-5 transition-colors duration-200 hover:border-[#E5A93C]/65 hover:bg-[#131927] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93C]"
          >
            <span className="block font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-50">
              Engine Lab
            </span>
            <span className="mt-1 block text-sm text-slate-400">
              Explore engines.
            </span>
            <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#E5A93C] transition-transform duration-200 group-hover:translate-x-1">
              ENTER <span aria-hidden="true">&rarr;</span>
            </span>
          </motion.button>

          <motion.button
            {...stepMotion(0.94, 14)}
            type="button"
            onClick={() => onSelectLab('transmission')}
            data-testid="welcome-enter-transmission"
            className="group w-full text-left rounded-2xl border border-slate-800 bg-[#0F141F] px-6 py-5 transition-colors duration-200 hover:border-[#E5A93C]/65 hover:bg-[#131927] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93C]"
          >
            <span className="block font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-50">
              Transmission Lab
            </span>
            <span className="mt-1 block text-sm text-slate-400">
              Explore transmissions.
            </span>
            <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#E5A93C] transition-transform duration-200 group-hover:translate-x-1">
              ENTER <span aria-hidden="true">&rarr;</span>
            </span>
          </motion.button>

          <motion.button
            {...stepMotion(1.16, 14)}
            type="button"
            onClick={() => onSelectLab('drivetrain')}
            data-testid="welcome-enter-drivetrain"
            className="group w-full text-left rounded-2xl border border-slate-800 bg-[#0F141F] px-6 py-5 transition-colors duration-200 hover:border-[#E5A93C]/65 hover:bg-[#131927] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93C]"
          >
            <span className="block font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-50">
              Drivetrain Lab
            </span>
            <span className="mt-1 block text-sm text-slate-400">
              Explore differentials, torque routing & traction.
            </span>
            <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#E5A93C] transition-transform duration-200 group-hover:translate-x-1">
              ENTER <span aria-hidden="true">&rarr;</span>
            </span>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};
