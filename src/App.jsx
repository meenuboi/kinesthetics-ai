import { useState } from 'react'
import DataFlowView from './DataFlowView'
import './App.css'

// ─── Pipeline data ────────────────────────────────────────────────────────────

const PIPELINE = [
  {
    id: 'collection',
    label: 'Data Collection',
    sublabel: 'Ops moat',
    color: 'teal',
    moat: 'ops',
    moatText:
      'Our ops moat is two-sided. We partner with factories and MSMEs across India, giving workers lightweight head rigs to capture egocentric data at scale as part of their regular workday. At each partner site we install a Factory Hub — a compact device workers dock their rigs to at shift end. The Hub compresses, encrypts, and uploads footage automatically via ethernet, Wi-Fi, or 4G SIM failover. Our field ops team visits each site monthly to rotate rigs, run diagnostics, and handle any episodes that failed to upload. Zero burden on the factory beyond the dock. In parallel, we run dedicated data foundries that manufacture custom datasets to spec — teleoperation, UMI, or egocentric — with full multi-modal sensor coverage. Both tracks feed into the same unified pipeline.',
    tracks: [
      {
        id: 'factory',
        label: 'Factory / MSME Partners',
        sublabel: 'Scale egocentric data through India\'s manufacturing network',
        nodes: [
          {
            title: 'Worker Head Rigs',
            tagline: 'Lightweight head-mounted rigs given to MSME factory workers',
            description:
              'We supply compact camera rigs to workers at our MSME partner factories. Workers wear them during their regular shifts — no special training, no disruption to their work. The rig captures first-person video and motion data continuously. At the end of each shift, the worker docks the rig into a Factory Hub — a small device we permanently install at the site. The Hub handles everything from there: it compresses the footage, encrypts it, and uploads it to our pipeline automatically via ethernet, or Wi-Fi, with a 4G SIM as fallback if neither is available. Our field ops team visits each factory monthly to rotate batteries, collect any episodes that could not upload, and run hardware diagnostics. The factory needs to do nothing beyond the dock.',
            terms: [
              { term: 'Egocentric data', def: 'Video from the wearer\'s point of view — captures natural human manipulation exactly as it happens, hands and objects together.' },
              { term: 'MSME', def: 'Micro, Small & Medium Enterprises — India\'s millions of small factories and workshops. A largely untapped source of real-world manipulation data.' },
              { term: 'Head rig', def: 'A lightweight camera mount worn on the head. Records what the worker sees without interrupting their actual job.' },
              { term: 'Factory Hub', def: 'A compact device permanently installed at each partner factory. Workers dock their rigs at shift end; the Hub auto-compresses, encrypts, and uploads footage via ethernet, Wi-Fi, or 4G SIM — no IT involvement from the factory.' },
            ],
          },
        ],
      },
      {
        id: 'foundry',
        label: 'Data Foundry',
        sublabel: 'Controlled multi-modal collection — any format, to spec',
        nodes: [
          {
            title: 'Teleoperation Suite',
            tagline: 'Robot arm + leader arm + full sensor array',
            description:
              'The operator holds a leader arm and moves naturally; a robot follower arm mirrors every movement. All sensors fire simultaneously: wrist cameras, external RGB, depth, IMU, and force sensors. Because the recording is already in robot joint coordinates, it\'s the cleanest and most direct format for training manipulation policies.',
            terms: [
              { term: 'Leader / follower arms', def: 'A matched arm pair: the human holds the leader and moves it; the robot follower copies every movement. Both sides are recorded simultaneously.' },
              { term: 'Joint coordinates', def: 'The exact angle of every robot joint at each moment — the native format robot training algorithms expect.' },
              { term: 'Force sensor', def: 'Measures how hard the robot is pressing or gripping — essential for tasks where feel matters as much as position.' },
            ],
          },
          {
            title: 'UMI Collection',
            tagline: 'Handheld gripper captures manipulation anywhere — no robot required',
            description:
              'The UMI (Universal Manipulation Interface) is a portable handheld device with a wrist camera and precise motion sensors. Paired with external cameras and an IMU cluster, it captures rich multi-modal data in any real-world environment — factory floor, kitchen, warehouse.',
            terms: [
              { term: 'UMI (Universal Manipulation Interface)', def: 'An open-source handheld device for capturing manipulation data. Like a smart handle with a camera and motion tracker.' },
              { term: 'Multi-modal', def: 'Capturing multiple types of data at once — video, depth, motion, force. Each adds information the others can\'t provide alone.' },
            ],
          },
          {
            title: 'Egocentric Studio',
            tagline: 'Head rigs in a controlled environment with full sensor coverage',
            description:
              'Workers wear head rigs in our studio, supplemented by multiple external cameras, depth sensors, and a synchronized IMU cluster. Controlled environment enables precise calibration and richer ground truth — higher quality per episode than factory collection.',
            terms: [
              { term: 'Ground truth', def: 'Data we know is accurate, measured under controlled conditions. In a studio we can verify every measurement.' },
              { term: 'Calibration', def: 'Mathematically correcting for imperfections in each camera and sensor — so all sensors can be combined without distortion.' },
            ],
          },
        ],
      },
    ],
    flow: 'Raw video and sensor streams from both tracks',
  },
  {
    id: 'software',
    label: 'Software Stack',
    sublabel: 'Workflow moat',
    color: 'blue',
    moat: 'software',
    moatText:
      'The second side of our moat is the unified pipeline that stitches all collection modalities into one seamless workflow. Whether data comes from a factory worker\'s head rig or a full teleoperation suite, it flows through the same ingestion, sync, cleaning, annotation, and packaging steps — no custom code per modality, no manual handoffs between stages.',
    nodes: [
      {
        title: 'Unified Ingestion',
        tagline: 'One entry point for all data, regardless of source or format',
        description: 'Data arrives in very different shapes: raw MP4 files from factory head rigs, multi-modal ROS2 sensor streams from the foundry. This stage accepts all of it, normalises to a common internal format, and queues it for downstream processing.',
        terms: [
          { term: 'ROS2 / MCAP', def: 'ROS2 is the universal communication standard all robots use internally. MCAP is a file format for recording robot sensor streams with precise timestamps.' },
          { term: 'Message queue', def: 'A buffer that holds incoming data until downstream steps are ready to process it — prevents data loss when processing is momentarily slow.' },
        ],
      },
      {
        title: 'Sync & Align',
        tagline: 'Every sensor stream lined up to the exact same timeline',
        description: 'Foundry data comes from multiple sensors with tiny offsets. This stage corrects all offsets using hardware timestamps, so every data point corresponds to the same real-world moment. For factory egocentric streams, it stabilises video and aligns motion data.',
        terms: [
          { term: 'Hardware timestamps', def: 'Time labels written by the sensor chip at the exact moment of capture — more precise than software timestamps.' },
          { term: 'Temporal alignment', def: 'Ensuring data from different sensors captured at the same moment shares the same timestamp. Like syncing audio and video tracks in a film.' },
        ],
      },
      {
        title: 'Clean & Filter',
        tagline: 'Automatically catch and remove bad data before training',
        description: 'Automated checks run on every episode: blur scoring on each frame, dropout detection on sensor streams, motion anomaly detection, and minimum episode length validation. Bad episodes are flagged for review or discarded.',
        terms: [
          { term: 'Blur detection', def: 'An algorithm that scores each frame for sharpness. Blurry frames confuse AI models and are filtered out.' },
          { term: 'Anomaly detection', def: 'Finding data points that are statistically unusual — movements too fast to be real, sensor values outside normal ranges.' },
        ],
      },
      {
        title: 'Auto-Annotate',
        tagline: 'AI labels what\'s happening in every episode — humans review edge cases',
        description: 'Large vision-language AI models read video frames to automatically identify and label task phases. Confident labels are written directly; uncertain ones go to a human review queue. Episodes are then segmented into action chunks.',
        terms: [
          { term: 'Vision-language model', def: 'An AI that understands both images and text — reads a video frame and describes what\'s happening. Used to generate annotations automatically.' },
          { term: 'HITL (Human-in-the-Loop)', def: 'When the auto-annotator is uncertain, a human reviews and corrects the label. Keeps quality high without labelling everything manually.' },
        ],
      },
      {
        title: 'Transform & Package',
        tagline: 'Convert motion data to robot format, then export in any format',
        description: 'For egocentric and UMI data, human hand motions are mathematically converted into equivalent robot arm motions. The data is then compressed and packaged into whichever format the customer\'s training code expects.',
        terms: [
          { term: 'Kinematic retargeting', def: 'Converting how a human arm moved into equivalent motions for a specific robot arm — accounting for different joint structures and proportions.' },
          { term: 'RLDS / LeRobot / HDF5 / Zarr', def: 'The main robotics training data formats. We output all four simultaneously — whichever the customer uses, it just works.' },
        ],
      },
    ],
    flow: 'Cleaned, annotated, robot-ready training episodes',
  },
  {
    id: 'storage',
    label: 'Storage',
    sublabel: 'Versioned dataset registry',
    color: 'amber',
    nodes: [
      {
        title: 'Episode Registry',
        tagline: 'Every training example versioned, indexed, and fully traced',
        description: 'Every processed episode is logged with a unique ID, version number, and full lineage. Re-processing creates a new version — the old one is never overwritten. Teams can always return to exactly what they trained on.',
        terms: [
          { term: 'Versioning', def: 'Every change creates a new numbered version. Nothing is deleted — any previous version can always be referenced.' },
          { term: 'Lineage', def: 'A complete audit trail: which session, which rig, which operator, every processing step applied.' },
        ],
      },
      {
        title: 'Multi-Format Store',
        tagline: 'Same data, available in every format robotics teams already use',
        description: 'We output to all major formats simultaneously — RLDS, LeRobot, HDF5, Zarr. The customer\'s existing training code works with our data unchanged, in whichever format their pipeline expects.',
        terms: [
          { term: 'RLDS', def: 'Google\'s robotics dataset format, used by the Open-X Embodiment project.' },
          { term: 'LeRobot / HDF5 / Zarr', def: 'HuggingFace\'s format; scientific format for academic workflows; cloud-native format for diffusion policy.' },
        ],
      },
      {
        title: 'Metadata & Lineage',
        tagline: 'The context that turns a pile of files into a usable dataset',
        description: 'Calibration files, robot description files, collection environment details, per-episode quality scores, and train/test splits are stored alongside every dataset. This documentation is what makes a dataset day-1 usable.',
        terms: [
          { term: 'Dataset card', def: 'A standardised document describing the dataset: tasks covered, collection method, known limitations, and usage guidance.' },
          { term: 'Train/test split', def: 'A pre-defined division into training and test data. Pre-defining ensures all customers evaluate to the same standard.' },
        ],
      },
    ],
    flow: 'Versioned dataset bundles, fully documented',
  },
  {
    id: 'delivery',
    label: 'Delivery',
    sublabel: 'Day-1 training-ready',
    color: 'coral',
    nodes: [
      {
        title: 'Dataset Streaming API',
        tagline: 'Fast, parallel delivery to any training cluster',
        description: 'Customers get an API endpoint. Their training machines stream data in parallel — each machine downloading a different shard simultaneously — keeping GPUs constantly fed. Served from a global CDN.',
        terms: [
          { term: 'Shard', def: 'A chunk of the dataset. Splitting into shards lets multiple machines each download a different piece simultaneously.' },
          { term: 'CDN', def: 'A global network of servers that cache data close to where users are — dramatically faster downloads.' },
        ],
      },
      {
        title: 'Framework Adapters',
        tagline: 'One line of code to load our data in any AI training tool',
        description: 'Pre-built connectors for PyTorch, TensorFlow, JAX, and HuggingFace. The customer\'s existing training script loads data natively — no custom parsing, no format conversion.',
        terms: [
          { term: 'PyTorch / TensorFlow / JAX', def: 'The three main deep learning frameworks. Our adapters handle all three so customers don\'t have to write custom loaders.' },
        ],
      },
      {
        title: 'Ops Dashboard',
        tagline: 'Live view of collection progress, data quality, and SLA status',
        description: 'A shared dashboard for the customer and our ops team: episodes collected vs. target, quality pass rates, sensor health alerts, and delivery SLA tracking. Both sides see the same numbers.',
        terms: [
          { term: 'SLA', def: 'A formal delivery commitment — e.g., 500 quality episodes in 5 business days. The dashboard shows whether we\'re on pace.' },
        ],
      },
    ],
    flow: null,
  },
]

// ─── Colour tokens ────────────────────────────────────────────────────────────

const C = {
  teal:  { bg: '#0d9488', border: '#134e4a', dot: '#2dd4bf', text: '#99f6e4', tint: '#0d1f1e', pill: '#134e4a' },
  blue:  { bg: '#1d4ed8', border: '#1e3a5f', dot: '#60a5fa', text: '#bfdbfe', tint: '#0d1629', pill: '#1e3a5f' },
  amber: { bg: '#b45309', border: '#451a03', dot: '#fbbf24', text: '#fde68a', tint: '#1c1200', pill: '#451a03' },
  coral: { bg: '#be123c', border: '#4c0519', dot: '#fb7185', text: '#fecdd3', tint: '#1a0510', pill: '#4c0519' },
}

// ─── Expandable node card (for split/track layer) ─────────────────────────────

function ExpandableNode({ title, tagline, description, terms, color, id, openId, setOpenId }) {
  const isOpen = openId === id
  const c = C[color]
  return (
    <article
      className={`pnode${isOpen ? ' pnode--open' : ''}`}
      style={{ '--c-dot': c.dot, '--c-border': c.border, '--c-tint': c.tint, '--c-pill': c.pill, '--c-text': c.text }}
    >
      <button className="pnode-face" onClick={() => setOpenId(isOpen ? null : id)} aria-expanded={isOpen}>
        <span className="pnode-dot" />
        <span className="pnode-title">{title}</span>
        <span className="pnode-tagline">{tagline}</span>
        <span className="pnode-toggle" aria-hidden="true">{isOpen ? '−' : '+'}</span>
      </button>
      <div className="pnode-body">
        <div className="pnode-inner">
          <p className="pnode-desc">{description}</p>
          {terms.length > 0 && (
            <div className="pnode-glossary">
              <p className="gloss-label">Terms explained</p>
              <dl className="gloss-list">
                {terms.map(({ term, def }) => (
                  <div key={term} className="gloss-row">
                    <dt className="gloss-term">{term}</dt>
                    <dd className="gloss-def">{def}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

// ─── Flow chain node (horizontal connected layout) ────────────────────────────

function FlowChainNode({ node, color, isActive, onClick }) {
  const c = C[color]
  return (
    <button
      className={`fc-node${isActive ? ' fc-node--active' : ''}`}
      style={{ '--c-dot': c.dot, '--c-border': c.border, '--c-tint': c.tint }}
      onClick={onClick}
      aria-pressed={isActive}
    >
      <span className="fc-node-dot" />
      <span className="fc-node-title">{node.title}</span>
      <span className="fc-node-tagline">{node.tagline}</span>
    </button>
  )
}

// ─── Flow chain layer (software / storage / delivery) ─────────────────────────

function FlowChainLayer({ layer }) {
  const [openIdx, setOpenIdx] = useState(null)
  const c = C[layer.color]
  const openNode = openIdx !== null ? layer.nodes[openIdx] : null

  return (
    <section className="player">
      <div className="player-meta">
        {layer.moat && (
          <span className="moat-chip" style={{ background: c.tint, color: c.dot, borderColor: c.border }}>
            {layer.moat === 'ops' ? '◆ Ops moat' : '◆ Software moat'}
          </span>
        )}
        <div className="player-badge" style={{ background: c.bg }}>{layer.label}</div>
        <div className="player-sub" style={{ color: c.dot }}>{layer.sublabel}</div>
      </div>

      <div className="player-right">
        {layer.moat && (
          <div className="moat-callout" style={{ borderColor: c.border, background: c.tint }}>
            <span className="moat-callout-label" style={{ color: c.dot }}>◆ Software moat</span>
            <p className="moat-callout-text">{layer.moatText}</p>
          </div>
        )}

        {/* Horizontal connected flow chain */}
        <div className="fc-chain-wrap" style={{ '--c-border': c.border }}>
          <div className="fc-chain-row">
            {layer.nodes.map((node, i) => (
              <span key={node.title} className="fc-chain-item">
                <FlowChainNode
                  node={node}
                  color={layer.color}
                  isActive={openIdx === i}
                  onClick={() => setOpenIdx(openIdx === i ? null : i)}
                />
                {i < layer.nodes.length - 1 && (
                  <span className="fc-arrow" style={{ '--c-border': c.border }} aria-hidden="true" />
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Detail panel — slides in below the chain row */}
        <div className={`fc-detail${openNode ? ' fc-detail--open' : ''}`} style={{ '--c-border': c.border, '--c-tint': c.tint }}>
          <div className="fc-detail-inner">
            {openNode && (
              <>
                <strong className="fc-detail-title" style={{ color: c.text }}>{openNode.title}</strong>
                <p className="fc-detail-tagline">{openNode.tagline}</p>
                <p className="fc-detail-desc">{openNode.description}</p>
                {openNode.terms.length > 0 && (
                  <div className="pnode-glossary">
                    <p className="gloss-label" style={{ color: c.dot }}>Terms explained</p>
                    <dl className="gloss-list">
                      {openNode.terms.map(({ term, def }) => (
                        <div key={term} className="gloss-row">
                          <dt className="gloss-term" style={{ color: c.text, background: C[layer.color].pill }}>{term}</dt>
                          <dd className="gloss-def">{def}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Moat callout ─────────────────────────────────────────────────────────────

function MoatCallout({ text, type, color }) {
  const c = C[color]
  return (
    <div className="moat-callout" style={{ borderColor: c.border, background: c.tint }}>
      <span className="moat-callout-label" style={{ color: c.dot }}>
        {type === 'ops' ? '◆ Ops moat' : '◆ Software moat'}
      </span>
      <p className="moat-callout-text">{text}</p>
    </div>
  )
}

// ─── Left meta column ─────────────────────────────────────────────────────────

function LayerMeta({ layer, c }) {
  return (
    <div className="player-meta">
      {layer.moat && (
        <span className="moat-chip" style={{ background: c.tint, color: c.dot, borderColor: c.border }}>
          {layer.moat === 'ops' ? '◆ Ops moat' : '◆ Workflow moat'}
        </span>
      )}
      <div className="player-badge" style={{ background: c.bg }}>{layer.label}</div>
      <div className="player-sub" style={{ color: c.dot }}>{layer.sublabel}</div>
    </div>
  )
}

// ─── Collection layer (split tracks) ─────────────────────────────────────────

function SplitLayer({ layer, openId, setOpenId }) {
  const c = C[layer.color]
  return (
    <section className="player">
      <LayerMeta layer={layer} c={c} />
      <div className="player-right">
        <MoatCallout text={layer.moatText} type={layer.moat} color={layer.color} />
        <div className="split-tracks" style={{ '--track-border': c.border }}>
          {layer.tracks.map((track) => (
            <div key={track.id} className="track">
              <div className="track-head">
                <strong className="track-name">{track.label}</strong>
                <span className="track-sub">{track.sublabel}</span>
              </div>
              <div className="track-nodes">
                {track.nodes.map((n, i) => (
                  <ExpandableNode
                    key={n.title}
                    {...n}
                    color={layer.color}
                    id={`${layer.id}-${track.id}-${i}`}
                    openId={openId}
                    setOpenId={setOpenId}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Flow connector between layers ───────────────────────────────────────────

function FlowConnector({ flow, color }) {
  const c = C[color]
  return (
    <div className="flow-row">
      <div />
      <div className="flow-body">
        <div className="flow-line" style={{ background: c.border }} />
        <div className="flow-tip" style={{ borderTopColor: c.dot }} />
        {flow && (
          <span className="flow-label" style={{ color: c.dot, borderColor: c.border, background: c.tint }}>
            {flow}
          </span>
        )}
      </div>
    </div>
  )
}

// ─── Architecture view ────────────────────────────────────────────────────────

function ArchitectureView() {
  const [openId, setOpenId] = useState(null)

  return (
    <main className="pipeline">
      {PIPELINE.map((layer, i) => (
        <div key={layer.id}>
          {layer.tracks
            ? <SplitLayer layer={layer} openId={openId} setOpenId={setOpenId} />
            : <FlowChainLayer layer={layer} />
          }
          {i < PIPELINE.length - 1 && (
            <FlowConnector flow={layer.flow} color={layer.color} />
          )}
        </div>
      ))}
    </main>
  )
}

// ─── Tab bar ──────────────────────────────────────────────────────────────────

function TabBar({ active, setActive }) {
  return (
    <nav className="tab-bar">
      {[['architecture', 'Architecture'], ['dataflow', 'Data Flow']].map(([key, label]) => (
        <button
          key={key}
          className={`tab${active === key ? ' tab--active' : ''}`}
          onClick={() => setActive(key)}
        >
          {label}
        </button>
      ))}
    </nav>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [activeTab, setActiveTab] = useState('architecture')

  return (
    <div className="viz">
      <header className="viz-head">
        <p className="viz-eyebrow">Technical Architecture</p>
        <h1 className="viz-title">Kinesthetics AI</h1>
        <p className="viz-tagline">End-to-end robotics data infrastructure. Click any card to learn what it does.</p>
      </header>

      <TabBar active={activeTab} setActive={setActiveTab} />

      {activeTab === 'architecture' ? <ArchitectureView /> : <DataFlowView />}

      <footer className="viz-footer">
        Kinesthetics AI
      </footer>
    </div>
  )
}
