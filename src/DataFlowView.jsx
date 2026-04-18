import { useState, useEffect, useRef } from 'react'

// ─── Colour tokens ────────────────────────────────────────────────────────────

const C = {
  teal:  { bg: '#0d9488', border: '#134e4a', dot: '#2dd4bf', text: '#99f6e4', tint: '#0d1f1e', pill: '#134e4a' },
  blue:  { bg: '#1d4ed8', border: '#1e3a5f', dot: '#60a5fa', text: '#bfdbfe', tint: '#0d1629', pill: '#1e3a5f' },
  amber: { bg: '#b45309', border: '#451a03', dot: '#fbbf24', text: '#fde68a', tint: '#1c1200', pill: '#451a03' },
  coral: { bg: '#be123c', border: '#4c0519', dot: '#fb7185', text: '#fecdd3', tint: '#1a0510', pill: '#4c0519' },
}

// ─── Single unified flow ──────────────────────────────────────────────────────
// Step 0 shows all collection sources in parallel.
// Steps 1-9 are the shared pipeline that every source flows into identically.

const FLOW_STEPS = [
  {
    id: 'collection',
    layer: 'Data Collection',
    color: 'teal',
    layerLabel: 'Data Collection',
    module: 'Data Collection',
    isCollection: true,
    what: 'Data enters the pipeline from one of four sources. Each produces a different format and modality. From Unified Ingestion onwards the pipeline is identical for all of them — the differences shown here are the only point of divergence.',
    sources: [
      {
        title: 'MSME Head Rig',
        track: 'Factory / MSME Partners',
        description: 'Worker wears the rig for their shift. At shift end they dock the rig to the Factory Hub — a compact device installed by us at the factory. The Hub syncs, compresses, and uploads overnight.',
        format: 'MP4 + IMU binary log',
        props: ['30fps egocentric RGB', '200Hz IMU (accel + gyro)', 'Docked sync — no action by worker', 'Hub uploads via ethernet, Wi-Fi, or 4G SIM'],
      },
      {
        title: 'UMI Collection',
        track: 'Data Foundry',
        description: 'Operator uses the handheld UMI gripper to demonstrate the task. All sensors are hardware-synced at the point of capture.',
        format: 'Wrist video + scene RGB + depth + IMU',
        props: ['Wrist cam: 30fps close-up', 'External: 30fps RGB + 15fps depth', '200Hz IMU, hardware-synced', 'MCAP bag — all streams timestamped together'],
      },
      {
        title: 'Egocentric Studio',
        track: 'Data Foundry',
        description: 'Controlled studio session with head rig plus additional external cameras and depth sensors. Pre-calibrated environment for higher ground truth quality.',
        format: 'Head-rig video + 2x external RGB + depth',
        props: ['Head-rig: 30fps first-person', '2 external cameras: scene coverage', '15fps depth + point cloud', 'PTP hardware sync across all sensors'],
      },
      {
        title: 'Teleoperation Suite',
        track: 'Data Foundry',
        description: 'Human controls the leader arm; robot follower arm mirrors it. Data arrives already in robot joint coordinates — no kinematic retargeting needed.',
        format: 'ROS2 multi-modal stream',
        props: ['Joint angles: 50Hz — native robot format', 'Wrist + 2x external RGB: 30fps', '500Hz force/torque sensor', 'No retargeting needed at Transform step'],
      },
    ],
  },
  {
    id: 'ingest',
    layer: 'Software Stack', color: 'blue', layerLabel: 'Software Stack',
    module: 'Unified Ingestion',
    what: 'All four sources arrive here in different formats. The ingestion layer normalises everything to a common internal representation — raw MP4s from factory rigs, MCAP bags from the foundry, or ROS2 streams from teleoperation. Hardware timestamps are anchored to a global UTC clock. From this point the pipeline is identical regardless of source.',
    packet: {
      format: 'Indexed chunks + timestamps.json',
      props: ['Hardware-anchored UTC timestamps', 'Chunked into 1-min processable segments', 'Source type tagged in metadata', 'Queued for Sync & Align'],
      note: 'All four sources normalised to the same internal format from this step forward.',
    },
  },
  {
    id: 'sync',
    layer: 'Software Stack', color: 'blue', layerLabel: 'Software Stack',
    module: 'Sync & Align',
    what: 'Multi-sensor streams (foundry sources) have sub-millisecond offsets between sensors even with hardware sync — a camera takes 2ms to process a frame, an IMU reading arrives instantly. The aligner corrects all offsets so every data point corresponds to the same real-world moment. For single-camera sources (factory head rig), it stabilises video using IMU and corrects gyroscope bias drift.',
    packet: {
      format: 'Stabilised, aligned multi-stream',
      props: ['< 1ms timestamp jitter across all sensors', 'Video gyro-stabilised where applicable', 'IMU drift estimated and corrected', 'Unified UTC timeline applied to all streams'],
      note: 'Temporal mismatches that survive this step would cause the AI to learn wrong causal relationships.',
    },
  },
  {
    id: 'clean',
    layer: 'Software Stack', color: 'blue', layerLabel: 'Software Stack',
    module: 'Clean & Filter',
    what: 'Automated quality checks run on every episode: per-frame blur scoring, sensor dropout detection, motion anomaly detection (movements too fast to be physically real), and minimum episode length validation. Episodes failing any check are flagged for human review. Those that pass are trimmed and marked clean.',
    packet: {
      format: 'Filtered episode set',
      props: ['~10-15% frames removed (blur / fast motion)', '~85-92% of episodes pass automated QA', 'Episode boundaries trimmed to valid segments', 'Quality score recorded per episode'],
      note: 'Catching bad data here prevents it from degrading annotation quality and model training downstream.',
    },
  },
  {
    id: 'annotate',
    layer: 'Software Stack', color: 'blue', layerLabel: 'Software Stack',
    module: 'Auto-Annotate',
    what: 'A vision-language model reads each episode and labels task phases: reach, grasp, transport, place, release. Labels with confidence below 0.85 go to a human review queue. Once confirmed, episodes are segmented into 100-step action chunks — the format that modern robot policy architectures expect.',
    packet: {
      format: 'Episodes + annotations.json',
      props: ['Phases: reach / grasp / transport / place / release', '~88-93% auto-labelled (>= 0.85 confidence)', 'Remainder human-reviewed via HITL queue', 'Segmented into 100-step action chunks'],
      note: null,
    },
  },
  {
    id: 'transform',
    layer: 'Software Stack', color: 'blue', layerLabel: 'Software Stack',
    module: 'Transform & Package',
    what: 'For egocentric and UMI data, human hand trajectories are retargeted to the target robot\'s kinematic model — accounting for different arm proportions, joint limits, and workspace. Teleoperation data skips this step since it arrives in robot joint coordinates already. All data is then compressed and written simultaneously into RLDS, LeRobot, HDF5, and Zarr.',
    packet: {
      format: 'RLDS + LeRobot + HDF5 + Zarr',
      props: ['Kinematic retargeting applied (ego + UMI sources)', 'Teleop: no retargeting — already in joint space', 'H.265 video compression (~40-60% size reduction)', 'All 4 formats written in parallel'],
      note: 'After this step, data is in native robot coordinates and ready for any training framework.',
    },
  },
  {
    id: 'registry',
    layer: 'Storage', color: 'amber', layerLabel: 'Storage',
    module: 'Episode Registry',
    what: 'All processed episodes are committed to the versioned registry. A SHA-256 hash fingerprints the exact content — any change creates a new version, never overwrites. Full lineage is recorded: collection session IDs, hardware used, operator IDs, every processing step applied and when.',
    packet: {
      format: 'Registry entry — dataset v1.0',
      props: ['SHA-256 content fingerprint', 'Full lineage chain: session, rig, operator, steps', 'Immutable version snapshot', 'Tag and branch support for experiments'],
      note: null,
    },
  },
  {
    id: 'formats',
    layer: 'Storage', color: 'amber', layerLabel: 'Storage',
    module: 'Multi-Format Store',
    what: 'The dataset is written to cloud object storage in all four formats simultaneously, sharded into 50-episode chunks. A TensorFlow user, a PyTorch user, a HuggingFace user, and a JAX user can all access the exact same underlying data without any conversion work on their end.',
    packet: {
      format: 'S3-compatible object store — 4 formats',
      props: ['RLDS: 50 shards (TensorFlow / Google research)', 'LeRobot: 50 shards (HuggingFace ecosystem)', 'HDF5: 50 files (academic / robomimic)', 'Zarr: 50 chunks (diffusion policy workflows)'],
      note: null,
    },
  },
  {
    id: 'metadata',
    layer: 'Storage', color: 'amber', layerLabel: 'Storage',
    module: 'Metadata & Lineage',
    what: 'A dataset card is generated documenting the dataset completely: tasks covered, collection method, hardware used, environment, quality metrics, and known limitations. Calibration files, robot description files, and the 80/20 train/validation split are stored alongside every dataset.',
    packet: {
      format: 'dataset_card.md + calibration + splits',
      props: ['Dataset card (Markdown) — full documentation', 'Sensor calibration files (JSON)', 'URDF robot description snapshot', '80% train / 20% validation split'],
      note: 'Dataset is now fully documented. A customer can onboard with no back-and-forth.',
    },
  },
  {
    id: 'delivery',
    layer: 'Delivery', color: 'coral', layerLabel: 'Delivery',
    module: 'Delivery',
    what: 'Presigned CDN URLs go live for all shards. The dataset is registered in HuggingFace Hub. Customers stream data in parallel across machines — each downloading a different shard — keeping GPU clusters fully utilised. The Ops Dashboard shows both sides (customer and us) the same live delivery and quality metrics.',
    packet: {
      format: 'Live CDN endpoint + framework adapters',
      props: ['50 shards x ~24 MB, parallel download', 'PyTorch / tf.data / JAX / HuggingFace adapters', 'Ops Dashboard: quality, SLA, episode count live', 'Day-1 training-ready'],
      note: 'Training can start the moment the customer receives the endpoint. SLA tracked to the hour.',
    },
  },
]

// ─── Playback controls ────────────────────────────────────────────────────────

function PlaybackControls({ isPlaying, setIsPlaying, stepIndex, onStepChange, totalSteps }) {
  return (
    <div className="df-controls">
      <button className="df-ctrl-btn" onClick={() => onStepChange(Math.max(0, stepIndex - 1))} disabled={stepIndex === 0}>
        Prev
      </button>
      <button className="df-ctrl-btn df-ctrl-play" onClick={() => setIsPlaying(p => !p)}>
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <button className="df-ctrl-btn" onClick={() => onStepChange(Math.min(totalSteps - 1, stepIndex + 1))} disabled={stepIndex === totalSteps - 1}>
        Next
      </button>
      <span className="df-ctrl-progress">Step {stepIndex + 1} of {totalSteps}</span>
    </div>
  )
}

// ─── Step tracker (left sidebar) ──────────────────────────────────────────────

function StepTracker({ stepIndex, onStepChange }) {
  return (
    <div className="df-tracker">
      {FLOW_STEPS.map((step, i) => {
        const status = i < stepIndex ? 'done' : i === stepIndex ? 'active' : 'upcoming'
        const c = C[step.color]
        return (
          <button
            key={step.id}
            className={`df-step df-step--${status}`}
            style={{ '--c-dot': c.dot, '--c-border': c.border, '--c-tint': c.tint }}
            onClick={() => onStepChange(i)}
          >
            <div className="df-step-track">
              <div className="df-step-dot">
                {status === 'done' && <span className="df-step-check">✓</span>}
              </div>
              {i < FLOW_STEPS.length - 1 && (
                <div className="df-step-line" style={{
                  background: status === 'done' ? c.dot : '#30363d',
                  opacity: status === 'done' ? 0.45 : 1,
                }} />
              )}
            </div>
            <div className="df-step-info">
              <span className="df-step-layer" style={{ color: c.dot }}>{step.layerLabel}</span>
              <span className="df-step-name">{step.module}</span>
            </div>
          </button>
        )
      })}
    </div>
  )
}

// ─── Collection step — MSME vs Data Foundry split ─────────────────────────────

const TEAL   = { dot: '#2dd4bf', border: '#134e4a', tint: '#0d1f1e', pill: '#134e4a', text: '#99f6e4' }
const INDIGO = { dot: '#818cf8', border: '#1e1b4b', tint: '#0e0d1a', pill: '#1e1b4b', text: '#c7d2fe' }

function CollectionDetail({ step, animKey }) {
  const c = C[step.color]
  const msme = step.sources[0]
  const foundry = step.sources.slice(1)

  return (
    <div className="df-detail">
      <div key={animKey} className="df-detail-content">
        <div className="df-detail-header">
          <span className="df-detail-badge" style={{ background: c.bg }}>Data Collection</span>
          <h2 className="df-detail-module">Where data enters the pipeline</h2>
        </div>
        <p className="df-detail-what">{step.what}</p>

        <div className="df-coll-split">

          {/* ── Factory / MSME Partners ───────────────────────────────────────── */}
          <div className="df-coll-track df-coll-track--teal">
            <div className="df-coll-track-head">
              <span className="df-coll-track-label">Factory / MSME Partners</span>
              <span className="df-coll-track-sub">Scale egocentric data through India's manufacturing network</span>
            </div>
            <div
              className="df-coll-featured"
              style={{ '--c-tint': TEAL.tint, '--c-border': TEAL.border, '--c-text': TEAL.text, '--c-pill': TEAL.pill }}
            >
              <div className="df-coll-feat-head">
                <span className="df-coll-feat-dot" style={{ background: TEAL.dot }} />
                <strong className="df-coll-feat-title">{msme.title}</strong>
              </div>
              <p className="df-coll-feat-desc">{msme.description}</p>
              <code className="df-coll-feat-format">{msme.format}</code>
              <ul className="df-coll-feat-props">
                {msme.props.map(p => <li key={p}>{p}</li>)}
              </ul>
            </div>
          </div>

          {/* ── Data Foundry ──────────────────────────────────────────────────── */}
          <div className="df-coll-track df-coll-track--indigo">
            <div className="df-coll-track-head">
              <span className="df-coll-track-label">Data Foundry</span>
              <span className="df-coll-track-sub">Controlled multi-modal collection — any format, to spec</span>
            </div>
            <div className="df-coll-stack">
              {foundry.map(s => (
                <div
                  key={s.title}
                  className="df-coll-compact"
                  style={{ '--c-tint': INDIGO.tint, '--c-border': INDIGO.border }}
                >
                  <div className="df-coll-compact-head">
                    <span className="df-coll-compact-dot" style={{ background: INDIGO.dot }} />
                    <span className="df-coll-compact-title">{s.title}</span>
                    <span className="df-coll-compact-tag">{s.format}</span>
                  </div>
                  <ul className="df-coll-compact-props">
                    {s.props.map(p => <li key={p}>{p}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

// ─── Standard step detail ─────────────────────────────────────────────────────

function StepDetail({ step, animKey }) {
  const c = C[step.color]
  if (step.isCollection) return <CollectionDetail step={step} animKey={animKey} />
  return (
    <div className="df-detail">
      <div key={animKey} className="df-detail-content">
        <div className="df-detail-header">
          <span className="df-detail-badge" style={{ background: c.bg }}>{step.layerLabel}</span>
          <h2 className="df-detail-module">{step.module}</h2>
        </div>
        <p className="df-detail-what">{step.what}</p>
        <div
          className="df-packet"
          style={{ '--c-border': c.border, '--c-tint': c.tint, '--c-dot': c.dot, '--c-text': c.text, '--c-pill': c.pill }}
        >
          <p className="df-packet-eyebrow">Data at this stage</p>
          <div className="df-packet-format-row">
            <span className="df-packet-format-label">Format</span>
            <code className="df-packet-format-val">{step.packet.format}</code>
          </div>
          <ul className="df-packet-props">
            {step.packet.props.map(p => <li key={p}>{p}</li>)}
          </ul>
          {step.packet.note && (
            <div className="df-packet-note">
              <span className="df-packet-note-label">Note</span>
              <span>{step.packet.note}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main view ────────────────────────────────────────────────────────────────

export default function DataFlowView() {
  const [stepIndex, setStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [animKey, setAnimKey] = useState(0)
  const intervalRef = useRef(null)
  const totalSteps = FLOW_STEPS.length

  useEffect(() => {
    if (!isPlaying) { clearInterval(intervalRef.current); return }
    intervalRef.current = setInterval(() => {
      setStepIndex(i => {
        const next = i + 1
        if (next >= totalSteps) { setIsPlaying(false); return i }
        setAnimKey(k => k + 1)
        return next
      })
    }, 2800)
    return () => clearInterval(intervalRef.current)
  }, [isPlaying, totalSteps])

  function handleStepChange(i) {
    setStepIndex(i)
    setAnimKey(k => k + 1)
    setIsPlaying(false)
  }

  return (
    <div className="df-root">
      <div className="df-intro">
        <p className="df-intro-text">
          Follow a dataset through every stage of the pipeline — from collection to a training-ready endpoint.
          The collection step shows how all four source types differ; everything after it is a shared workflow.
        </p>
      </div>

      <PlaybackControls
        isPlaying={isPlaying}
        setIsPlaying={setIsPlaying}
        stepIndex={stepIndex}
        onStepChange={handleStepChange}
        totalSteps={totalSteps}
      />

      <div className="df-panel">
        <StepTracker stepIndex={stepIndex} onStepChange={handleStepChange} />
        <StepDetail step={FLOW_STEPS[stepIndex]} animKey={animKey} />
      </div>
    </div>
  )
}
