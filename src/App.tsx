import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  EngineId,
  EngineTechId,
  getEngineSpec,
} from './engines/catalog';
import { getEngineLiveSummary, normalizeAngle } from './engines/kinematics';
import { EngineAudioSynth } from './engines/audio';
import {
  getEnginePresentationData,
  getStepAtAngle,
} from './engines/presentationCatalog';
import {
  EngineStage,
  PresentationSpeed,
  SPEED_PRESETS,
  SpeedPreset,
} from './components/EngineStage';
import { EngineGuidePanel } from './components/EngineGuidePanel';
import { EngineSelectorBar, isTechCompatible } from './components/EngineSelectorBar';
import { TransmissionId } from './transmissions/catalog';
import {
  createInitialTransmissionState,
  stepTransmissionWithDrivetrain,
  TransmissionSimState,
} from './transmissions/kinematics';
import { TransmissionAudioSynth } from './transmissions/audio';
import { TransmissionLab } from './components/TransmissionLab';
import { WelcomeScreen } from './components/WelcomeScreen';
import { DrivetrainId } from './drivetrain/catalog';
import {
  createInitialDrivetrainState,
  DrivetrainSimState,
  stepDrivetrain,
} from './drivetrain/kinematics';
import { DrivetrainAudioSynth } from './drivetrain/audio';
import { DrivetrainLab } from './components/DrivetrainLab';

type LabTab = 'engine' | 'transmission' | 'drivetrain';
type AppView = 'welcome' | LabTab;

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('welcome');
  const activeTab: LabTab =
    activeView === 'transmission'
      ? 'transmission'
      : activeView === 'drivetrain'
        ? 'drivetrain'
        : 'engine';

  // Engine Lab preserved state
  const [engineId, setEngineId] = useState<EngineId>('wankel');
  const [techId, setTechId] = useState<EngineTechId>('na');
  const spec = useMemo(() => getEngineSpec(engineId), [engineId]);

  const [angleDeg, setAngleDeg] = useState<number>(105);
  const [rpm, setRpm] = useState<number>(spec.idleRpm);
  const [throttle, setThrottle] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speedPreset, setSpeedPreset] = useState<SpeedPreset>(SPEED_PRESETS[1]);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [engineSelectedPart, setEngineSelectedPart] = useState<string | null>(null);

  // Interactive Engine Presentation Mode state
  const [presentationActive, setPresentationActive] = useState<boolean>(false);
  const [presentationStepIdx, setPresentationStepIdx] = useState<number>(0);
  const [presentationSpeed, setPresentationSpeed] = useState<PresentationSpeed>(1);
  const [presentationJumpNonce, setPresentationJumpNonce] = useState<number>(0);

  const presentationBundle = useMemo(
    () => getEnginePresentationData(engineId, techId),
    [engineId, techId]
  );

  // Transmission Lab preserved state
  const [txId, setTxId] = useState<TransmissionId>('manual');
  const [txStateMap, setTxStateMap] = useState<Record<TransmissionId, TransmissionSimState>>(() => ({
    manual: createInitialTransmissionState('manual'),
    automatic: createInitialTransmissionState('automatic'),
    dct: createInitialTransmissionState('dct'),
    cvt: createInitialTransmissionState('cvt'),
    amt: createInitialTransmissionState('amt'),
    ev_drive: createInitialTransmissionState('ev_drive'),
  }));
  const [txPlaying, setTxPlaying] = useState<boolean>(true);
  const [txSpeedPreset, setTxSpeedPreset] = useState<SpeedPreset>(SPEED_PRESETS[1]);
  const [txShowLabels, setTxShowLabels] = useState<boolean>(true);
  const [txSelectedPart, setTxSelectedPart] = useState<string | null>(null);

  // Drivetrain Lab preserved state
  const [dtId, setDtId] = useState<DrivetrainId>('rwd');
  const [dtStateMap, setDtStateMap] = useState<Record<DrivetrainId, DrivetrainSimState>>(() => ({
    fwd: createInitialDrivetrainState('fwd'),
    rwd: createInitialDrivetrainState('rwd'),
    awd: createInitialDrivetrainState('awd'),
    part_time_4wd: createInitialDrivetrainState('part_time_4wd'),
    ev_dual_awd: createInitialDrivetrainState('ev_dual_awd'),
  }));
  const [dtPlaying, setDtPlaying] = useState<boolean>(true);
  const [dtSpeedPreset, setDtSpeedPreset] = useState<SpeedPreset>(SPEED_PRESETS[1]);
  const [dtShowLabels, setDtShowLabels] = useState<boolean>(true);
  const [dtSelectedPart, setDtSelectedPart] = useState<string | null>(null);

  // Unified Audio Toggle synced across tabs (only active tab plays sound)
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);

  const engineAudioRef = useRef<EngineAudioSynth | null>(null);
  if (!engineAudioRef.current) {
    engineAudioRef.current = new EngineAudioSynth();
  }
  const txAudioRef = useRef<TransmissionAudioSynth | null>(null);
  if (!txAudioRef.current) {
    txAudioRef.current = new TransmissionAudioSynth();
  }
  const dtAudioRef = useRef<DrivetrainAudioSynth | null>(null);
  if (!dtAudioRef.current) {
    dtAudioRef.current = new DrivetrainAudioSynth();
  }

  useEffect(() => {
    return () => {
      engineAudioRef.current?.disable();
      txAudioRef.current?.disable();
      dtAudioRef.current?.disable();
    };
  }, []);

  // Keep active lab audio synced when switching views/tabs
  useEffect(() => {
    if (!audioEnabled || activeView === 'welcome') {
      engineAudioRef.current?.disable();
      txAudioRef.current?.disable();
      dtAudioRef.current?.disable();
      return;
    }
    if (activeView === 'engine') {
      txAudioRef.current?.disable();
      dtAudioRef.current?.disable();
      engineAudioRef.current?.enable();
    } else if (activeView === 'transmission') {
      engineAudioRef.current?.disable();
      dtAudioRef.current?.disable();
      txAudioRef.current?.enable();
    } else {
      engineAudioRef.current?.disable();
      txAudioRef.current?.disable();
      dtAudioRef.current?.enable();
    }
  }, [activeView, audioEnabled]);

  const handleSelectEngine = useCallback(
    (nextId: EngineId) => {
      const nextSpec = getEngineSpec(nextId);
      const nextTech = isTechCompatible(nextSpec, techId) ? techId : 'na';
      setEngineId(nextId);
      setEngineSelectedPart(null);
      setRpm(nextSpec.idleRpm);
      setThrottle(0);
      if (presentationActive) {
        const nextBundle = getEnginePresentationData(nextId, nextTech);
        setPresentationStepIdx(0);
        setPresentationJumpNonce((n) => n + 1);
        setAngleDeg(nextBundle.steps[0]?.startAngleDeg ?? 0);
      } else {
        setAngleDeg(nextSpec.phases[0]?.angleDeg ?? 0);
      }
      if (!isTechCompatible(nextSpec, techId)) {
        setTechId('na');
      }
    },
    [techId, presentationActive]
  );

  const handleSyncHud = useCallback((nextAngle: number, nextRpm: number) => {
    setAngleDeg(nextAngle);
    setRpm(nextRpm);
  }, []);

  const handleStepAngle = useCallback(
    (deltaDeg: number) => {
      setIsPlaying(false);
      setAngleDeg((prev) => normalizeAngle(prev + deltaDeg, spec.cycleDegrees));
    },
    [spec.cycleDegrees]
  );

  const handleJumpToAngle = useCallback(
    (targetDeg: number) => {
      const norm = normalizeAngle(targetDeg, spec.cycleDegrees);
      if (presentationActive) {
        const stepIdx = getStepAtAngle(presentationBundle.steps, norm, spec.cycleDegrees);
        setPresentationStepIdx(stepIdx);
        setPresentationJumpNonce((n) => n + 1);
        setAngleDeg(presentationBundle.steps[stepIdx]?.startAngleDeg ?? norm);
        return;
      }
      setIsPlaying(false);
      setAngleDeg(norm);
    },
    [spec.cycleDegrees, presentationActive, presentationBundle.steps]
  );

  const handleResetEngine = useCallback(() => {
    setIsPlaying(true);
    setThrottle(0);
    setRpm(spec.idleRpm);
    setSpeedPreset(SPEED_PRESETS[1]);
    setAngleDeg(spec.phases[0]?.angleDeg ?? 0);
  }, [spec.idleRpm, spec.phases]);

  const handleStartPresentation = useCallback(() => {
    setPresentationActive(true);
    setPresentationStepIdx(0);
    setPresentationJumpNonce((n) => n + 1);
    setEngineSelectedPart(null);
    setIsPlaying(true);
    setThrottle(0);
    setAngleDeg(presentationBundle.steps[0]?.startAngleDeg ?? 0);
  }, [presentationBundle.steps]);

  const handleExitPresentation = useCallback(() => {
    setPresentationActive(false);
  }, []);

  const handleSelectPresentationStep = useCallback(
    (rawIdx: number) => {
      const steps = presentationBundle.steps;
      if (steps.length === 0) return;
      const safeIdx = ((rawIdx % steps.length) + steps.length) % steps.length;
      setPresentationStepIdx(safeIdx);
      setPresentationJumpNonce((n) => n + 1);
      setAngleDeg(steps[safeIdx].startAngleDeg);
    },
    [presentationBundle.steps]
  );

  const handleRestartPresentation = useCallback(() => {
    const startDeg = presentationBundle.steps[0]?.startAngleDeg ?? 0;
    setPresentationStepIdx(0);
    setPresentationJumpNonce((n) => n + 1);
    setIsPlaying(true);
    setAngleDeg(startDeg);
  }, [presentationBundle.steps]);

  // Transmission callbacks
  const handleSelectTransmission = useCallback((id: TransmissionId) => {
    setTxId(id);
    setTxSelectedPart(null);
  }, []);

  const handleSyncTxState = useCallback((next: TransmissionSimState) => {
    setTxStateMap((prev) => ({ ...prev, [next.id]: next }));
  }, []);

  const handleUpdateTxControl = useCallback(
    (patch: Partial<TransmissionSimState>) => {
      setTxStateMap((prev) => ({
        ...prev,
        [txId]: { ...prev[txId], ...patch },
      }));
    },
    [txId]
  );

  const handleStepTx = useCallback(
    (dir: 1 | -1) => {
      setTxPlaying(false);
      setTxStateMap((prev) => {
        const current = prev[txId];
        const stepped = stepTransmissionWithDrivetrain(
          current,
          dir * 0.04,
          txSpeedPreset.scale
        );
        return { ...prev, [txId]: stepped };
      });
    },
    [txId, txSpeedPreset.scale]
  );

  const handleResetTx = useCallback(() => {
    setTxPlaying(true);
    setTxSpeedPreset(SPEED_PRESETS[1]);
    setTxStateMap((prev) => ({
      ...prev,
      [txId]: createInitialTransmissionState(txId),
    }));
  }, [txId]);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => !prev);
  }, []);

  // Drivetrain callbacks
  const handleSelectDrivetrain = useCallback((id: DrivetrainId) => {
    setDtId(id);
    setDtSelectedPart(null);
  }, []);

  const handleSyncDtState = useCallback((next: DrivetrainSimState) => {
    setDtStateMap((prev) => ({ ...prev, [next.id]: next }));
  }, []);

  const handleUpdateDtControl = useCallback(
    (patch: Partial<DrivetrainSimState>) => {
      setDtStateMap((prev) => ({
        ...prev,
        [dtId]: { ...prev[dtId], ...patch },
      }));
    },
    [dtId]
  );

  const handleStepDt = useCallback(
    (dir: 1 | -1) => {
      setDtPlaying(false);
      setDtStateMap((prev) => {
        const current = prev[dtId];
        const stepped = stepDrivetrain(current, dir * 0.04, dtSpeedPreset.scale);
        return { ...prev, [dtId]: stepped };
      });
    },
    [dtId, dtSpeedPreset.scale]
  );

  const handleResetDt = useCallback(() => {
    setDtPlaying(true);
    setDtSpeedPreset(SPEED_PRESETS[1]);
    setDtStateMap((prev) => ({
      ...prev,
      [dtId]: createInitialDrivetrainState(dtId),
    }));
  }, [dtId]);

  const liveSummary = useMemo(
    () => getEngineLiveSummary(engineId, angleDeg),
    [engineId, angleDeg]
  );

  if (activeView === 'welcome') {
    return <WelcomeScreen onSelectLab={(lab) => setActiveView(lab)} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-slate-100">
      {/* 3-Zone Top Navigation Bar */}
      <header className="border-b border-slate-800/90 bg-[#0D131F]/95">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => setActiveView('welcome')}
            data-testid="header-brand-home"
            title="Return to REV'D. welcome screen"
            className="text-lg font-display font-bold tracking-tight text-slate-50 hover:text-[#E5A93C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93C] rounded px-1 -ml-1"
          >
            REV&apos;D.
          </button>

          {/* Zone 2: Main Lab Navigation */}
          <nav
            role="tablist"
            aria-label="Engineering labs"
            className="flex items-center gap-2 sm:gap-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'engine'}
              data-testid="tab-engine-lab"
              onClick={() => setActiveView('engine')}
              className={`px-3.5 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                activeTab === 'engine'
                  ? 'text-amber-300 border-amber-400'
                  : 'text-slate-400 border-transparent hover:text-slate-100 hover:border-slate-700'
              }`}
            >
              Engine Lab
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'transmission'}
              data-testid="tab-transmission-lab"
              onClick={() => setActiveView('transmission')}
              className={`px-3.5 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                activeTab === 'transmission'
                  ? 'text-amber-300 border-amber-400'
                  : 'text-slate-400 border-transparent hover:text-slate-100 hover:border-slate-700'
              }`}
            >
              Transmission Lab
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'drivetrain'}
              data-testid="tab-drivetrain-lab"
              onClick={() => setActiveView('drivetrain')}
              className={`px-3.5 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                activeTab === 'drivetrain'
                  ? 'text-amber-300 border-amber-400'
                  : 'text-slate-400 border-transparent hover:text-slate-100 hover:border-slate-700'
              }`}
            >
              Drivetrain Lab
            </button>
          </nav>

          {/* Zone 3: Single Primary Header Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleToggleAudio}
              aria-pressed={audioEnabled}
              data-testid="header-audio-btn"
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                audioEnabled
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {audioEnabled
                  ? 'Audio On'
                  : activeTab === 'transmission'
                    ? 'Gearbox Audio'
                    : activeTab === 'drivetrain'
                      ? 'Drivetrain Audio'
                      : 'Engine Audio'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Sandbox */}
      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4">
        {activeTab === 'engine' ? (
          <div data-testid="engine-lab">
            <EngineSelectorBar
              engineId={engineId}
              spec={spec}
              techId={techId}
              onSelectEngine={handleSelectEngine}
              onSelectTech={setTechId}
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8">
                <EngineStage
                  spec={spec}
                  engineId={engineId}
                  techId={techId}
                  angleDeg={angleDeg}
                  rpm={rpm}
                  throttle={throttle}
                  isPlaying={isPlaying}
                  speedPreset={speedPreset}
                  showLabels={showLabels}
                  liveSummary={liveSummary}
                  audioSynth={engineAudioRef.current}
                  onSyncHud={handleSyncHud}
                  onTogglePlay={() => setIsPlaying((p) => !p)}
                  onStepAngle={handleStepAngle}
                  onReset={handleResetEngine}
                  onSelectSpeed={setSpeedPreset}
                  onToggleLabels={() => setShowLabels((v) => !v)}
                  onThrottleChange={setThrottle}
                  selectedComponentId={engineSelectedPart}
                  onSelectComponent={setEngineSelectedPart}
                  presentationBundle={presentationBundle}
                  presentationActive={presentationActive}
                  presentationStepIdx={presentationStepIdx}
                  presentationSpeed={presentationSpeed}
                  presentationJumpNonce={presentationJumpNonce}
                  onStartPresentation={handleStartPresentation}
                  onExitPresentation={handleExitPresentation}
                  onSelectPresentationStep={handleSelectPresentationStep}
                  onRestartPresentation={handleRestartPresentation}
                  onChangePresentationSpeed={setPresentationSpeed}
                  onAutoAdvancePresentationStep={setPresentationStepIdx}
                />
              </div>
              <div className="lg:col-span-4">
                <EngineGuidePanel
                  spec={spec}
                  techId={techId}
                  angleDeg={angleDeg}
                  rpm={rpm}
                  liveSummary={liveSummary}
                  onJumpToAngle={handleJumpToAngle}
                  selectedComponentId={engineSelectedPart}
                  onSelectComponent={setEngineSelectedPart}
                  presentationActive={presentationActive}
                  onStartPresentation={handleStartPresentation}
                />
              </div>
            </div>
          </div>
        ) : activeTab === 'transmission' ? (
          <TransmissionLab
            selectedId={txId}
            simState={txStateMap[txId]}
            isPlaying={txPlaying}
            speedPreset={txSpeedPreset}
            showLabels={txShowLabels}
            audioSynth={txAudioRef.current}
            onSelectTransmission={handleSelectTransmission}
            onSyncState={handleSyncTxState}
            onTogglePlay={() => setTxPlaying((p) => !p)}
            onStepForward={handleStepTx}
            onReset={handleResetTx}
            onSelectSpeed={setTxSpeedPreset}
            onToggleLabels={() => setTxShowLabels((v) => !v)}
            onUpdateControl={handleUpdateTxControl}
            selectedComponentId={txSelectedPart}
            onSelectComponent={setTxSelectedPart}
          />
        ) : (
          <DrivetrainLab
            selectedId={dtId}
            simState={dtStateMap[dtId]}
            isPlaying={dtPlaying}
            speedPreset={dtSpeedPreset}
            showLabels={dtShowLabels}
            audioSynth={dtAudioRef.current}
            onSelectDrivetrain={handleSelectDrivetrain}
            onSyncState={handleSyncDtState}
            onTogglePlay={() => setDtPlaying((p) => !p)}
            onStepForward={handleStepDt}
            onReset={handleResetDt}
            onSelectSpeed={setDtSpeedPreset}
            onToggleLabels={() => setDtShowLabels((v) => !v)}
            onUpdateControl={handleUpdateDtControl}
            selectedComponentId={dtSelectedPart}
            onSelectComponent={setDtSelectedPart}
          />
        )}
      </main>
    </div>
  );
}
