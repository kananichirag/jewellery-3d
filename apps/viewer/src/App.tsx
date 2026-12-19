import { useEffect, useMemo, useRef, useState } from 'react';
import { Vector3, type Group, type Mesh } from 'three';
import { JewelleryStage, parseGlb, type StageHandle } from '@j3d/materials';
import { STAGE_BACKGROUND, metalById, stoneById, type ViewerConfig } from '@j3d/shared';
import { LogoMark, MetalSwatch, StoneSwatch } from '@j3d/ui';

const BRAND = import.meta.env.VITE_BRAND_NAME || 'Facetra';
const params = new URLSearchParams(location.search);
/** ?q=fast|high forces a quality mode (support / testing) */
const forcedQuality = (['fast', 'high'] as const).find((q) => q === params.get('q'));
const linkId = location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] ?? '';
/** Dev server only (see vite.config.ts): open the landing-page showcase ring without the API */
const DEMO = !!__DEMO_DIR__ && params.has('demo');

type State =
  | { s: 'loading'; progress: number; cfg?: ViewerConfig }
  | { s: 'ready'; cfg: ViewerConfig; model: Group }
  | { s: 'error'; message: string };
type Tab = 'metal' | 'centre' | 'side';

/** Load the published design: config, then the encrypted model through the worker. */
async function loadLink(onCfg: (c: ViewerConfig) => void, onProgress: (p: number) => void, setWorker: (w: Worker) => void) {
  const r = await fetch(`${__API__}/v/${linkId}/config`, { credentials: 'omit' });
  if (r.status === 410) throw new Error('This link has expired. Ask the jeweller for a new one.');
  if (!r.ok) throw new Error('This design is not available.');
  const cfg: ViewerConfig = await r.json();
  onCfg(cfg);
  const worker = new Worker(new URL('./fetcher.worker.ts', import.meta.url), { type: 'module' });
  setWorker(worker);
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    worker.onmessage = (e) => {
      if (e.data.type === 'progress') onProgress(e.data.value);
      else if (e.data.type === 'done') resolve(e.data.buffer);
      else reject(new Error('Could not load the 3D model. Check your connection and try again.'));
    };
    worker.postMessage({ api: __API__, linkId });
  });
  worker.terminate();
  return { cfg, model: await parseGlb(buffer) };
}

/** ?demo (halo ring) or ?demo=flora: models in the web app's public/showcase folder */
async function loadDemo(onCfg: (c: ViewerConfig) => void) {
  const name = /^[a-z]+$/.test(params.get('demo') ?? '') ? params.get('demo')! : 'ring';
  const [buf, meta] = await Promise.all([
    fetch(`${__DEMO_DIR__}/${name}.glb`).then((r) => r.arrayBuffer()),
    fetch(`${__DEMO_DIR__}/${name}.json`).then((r) => r.json() as Promise<{ stones: string[] }>),
  ]);
  const cfg: ViewerConfig = {
    v: 1, t: name === 'flora' ? 'Flora Marquise Ring' : 'Halo Engagement Ring', s: meta.stones, m: ['yg', 'rg', 'wg', 'pt'], g: ['dia', 'rub', 'eme', 'sap'],
    bg: STAGE_BACKGROUND, ar: true, e: true, b: { n: 'Demo Jewellers', c: '#a8823f' }, w: true, p: 84500, sh: 'https://example.com',
  };
  // ?metal=rg&stone=sap: start with these colours (screenshots)
  const first = (list: string[], id: string | null) => (id && list.includes(id) ? [id, ...list.filter((x) => x !== id)] : list);
  cfg.m = first(cfg.m, params.get('metal'));
  cfg.g = first(cfg.g, params.get('stone'));
  onCfg(cfg);
  return { cfg, model: await parseGlb(buf) };
}

/**
 * The centre stone: among the stone parts the buyer may recolour, the one with clearly the biggest facets.
 * Facet size is a sturdier signal than bounding boxes: a group of accent stones spread over both shoulders
 * has a big box, but every facet in it is tiny next to a centre stone's.
 */
function findCentre(model: Group, freeStones: string[]): string | null {
  if (freeStones.length < 2) return null;
  const area = new Map<string, { sum: number; n: number }>();
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !freeStones.includes(m.name)) return;
    const pos = m.geometry.getAttribute('position');
    const idx = m.geometry.getIndex();
    const tris = idx ? idx.count / 3 : pos.count / 3;
    const acc = area.get(m.name) ?? { sum: 0, n: 0 };
    for (let t = 0; t < tris; t++) {
      const [i, j, k] = idx ? [idx.getX(3 * t), idx.getX(3 * t + 1), idx.getX(3 * t + 2)] : [3 * t, 3 * t + 1, 3 * t + 2];
      a.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      b.fromBufferAttribute(pos, j).applyMatrix4(m.matrixWorld);
      c.fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld);
      acc.sum += b.sub(a).cross(c.sub(a)).length() / 2;
    }
    acc.n += tris;
    area.set(m.name, acc);
  });
  const ranked = [...area].map(([k, v]) => [k, v.sum / Math.max(v.n, 1)] as const).sort((x, y) => y[1] - x[1]);
  return ranked.length >= 2 && ranked[0]![1] >= 3 * ranked[1]![1] ? ranked[0]![0] : null;
}

const Ico = {
  reset: <path d="M4 12a8 8 0 1 0 2.5-5.8M4 4.5v4h4" />,
  rotate: <><path d="M21 12c0 2.2-4 4-9 4s-9-1.8-9-4 4-4 9-4c2.3 0 4.4.4 6 1" /><path d="m15.5 6.5 3 2.5-3.3 1.7" /></>,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  camera: <><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" /><circle cx="12" cy="13.2" r="3.4" /></>,
  phone: <><rect x="7" y="3" width="10" height="18" rx="2.2" /><path d="M11 17.5h2" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
};
const Svg = ({ children, size = 19 }: { children: React.ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
const WhatsAppIcon = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
    <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z" />
  </svg>
);

export function App() {
  const [st, setSt] = useState<State>({ s: 'loading', progress: 0 });
  const [metal, setMetal] = useState('');
  const [stone, setStone] = useState(''); // side stones (all stones when there is no clear centre)
  const [centreStone, setCentreStone] = useState('');
  const [tab, setTab] = useState<Tab>('metal');
  const [spin, setSpin] = useState(true);
  const [fs, setFs] = useState(false);
  const [qr, setQr] = useState(false);
  const [hint, setHint] = useState(true);
  const stage = useRef<StageHandle>(null);

  useEffect(() => {
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (!DEMO && !/^[A-Za-z0-9]{6,32}$/.test(linkId)) {
      setSt({ s: 'error', message: 'This link is not valid.' });
      return;
    }
    let worker: Worker | null = null;
    const onCfg = (cfg: ViewerConfig) => {
      document.title = cfg.t;
      setMetal(cfg.m[0]!);
      setStone(cfg.g[0]!);
      // dev demo: ?centre=sap starts the centre stone in another colour than the side stones
      setCentreStone(DEMO && cfg.g.includes(params.get('centre') ?? '') ? params.get('centre')! : cfg.g[0]!);
      setSpin(cfg.ar);
      setSt({ s: 'loading', progress: 0, cfg });
    };
    (DEMO ? loadDemo(onCfg) : loadLink(onCfg, (p) => setSt((s) => (s.s === 'loading' ? { ...s, progress: p } : s)), (w) => (worker = w)))
      .then(({ cfg, model }) => setSt({ s: 'ready', cfg, model }))
      .catch((e) => setSt({ s: 'error', message: e.message }));
    return () => worker?.terminate();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setHint(false), 7000);
    return () => clearTimeout(t);
  }, []);

  // What the buyer can change: parts without a colour locked by the jeweller
  const model = st.s === 'ready' ? st.model : null;
  const cfg = st.s === 'error' ? undefined : st.cfg;
  const pick = useMemo(() => {
    if (!model || !cfg) return null;
    const locked = cfg.o ?? {};
    const metalKeys: string[] = [];
    model.traverse((o) => { if ((o as Mesh).isMesh && !cfg.s.includes(o.name)) metalKeys.push(o.name); });
    const freeMetal = metalKeys.some((k) => !locked[k]);
    const freeStones = cfg.s.filter((k) => !locked[k]);
    const centre = cfg.g.length > 1 ? findCentre(model, freeStones) : null;
    const tabs: { id: Tab; label: string }[] = [];
    if (freeMetal && cfg.m.length > 1) tabs.push({ id: 'metal', label: 'Metal' });
    if (centre) tabs.push({ id: 'centre', label: 'Centre stone' });
    if (freeStones.some((k) => k !== centre) && cfg.g.length > 1) tabs.push({ id: 'side', label: centre ? 'Side stones' : 'Stones' });
    return { centre, tabs };
  }, [model, cfg]);

  useEffect(() => {
    if (pick?.tabs.length && !pick.tabs.some((t) => t.id === tab)) setTab(pick.tabs[0]!.id);
  }, [pick, tab]);

  const overrides = useMemo(
    () => (cfg && pick?.centre ? { ...cfg.o, [pick.centre]: centreStone } : cfg?.o),
    [cfg, pick, centreStone],
  );

  async function snapshot() {
    const src = stage.current?.canvas();
    if (!src || !cfg) return;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const g = out.getContext('2d')!;
    g.fillStyle = STAGE_BACKGROUND;
    g.fillRect(0, 0, out.width, out.height);
    g.drawImage(src, 0, 0);
    const pad = Math.round(out.width / 45);
    g.textAlign = 'right';
    g.fillStyle = 'rgba(28,24,20,.42)';
    g.font = `500 ${Math.max(12, Math.round(out.width / 70))}px system-ui, sans-serif`;
    const mark = cfg.w ? `Made with ${BRAND}` : cfg.b?.n;
    if (mark) g.fillText(mark, out.width - pad, out.height - pad);
    const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/png'));
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${cfg.t.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'design'}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  if (st.s === 'error') {
    return (
      <div className="vroot">
        <div className="center">
          <LogoMark size={52} />
          <div className="msg">{st.message}</div>
          <span className="hint">Please contact the jeweller</span>
        </div>
      </div>
    );
  }

  const ready = st.s === 'ready';
  const canFs = typeof document !== 'undefined' && document.fullscreenEnabled;
  const enquire = cfg?.e && (DEMO ? 'https://wa.me/' : `${__API__}/e/${linkId}`);
  const tabs = pick?.tabs ?? [];
  const cur = tabs.find((t) => t.id === tab) ?? tabs[0];
  const isStoneTab = cur && cur.id !== 'metal';
  const curValue = cur?.id === 'metal' ? metal : cur?.id === 'centre' ? centreStone : stone;
  const setCur = (id: string) => (cur?.id === 'metal' ? setMetal(id) : cur?.id === 'centre' ? setCentreStone(id) : setStone(id));

  return (
    <div className="vroot" onContextMenu={(e) => e.preventDefault()}>
      <section className="vstage" onPointerDown={() => { setHint(false); setQr(false); }}>
        {ready ? (
          <JewelleryStage
            ref={stage}
            className="canvas"
            model={st.model}
            stoneKeys={st.cfg.s}
            overrides={overrides}
            metal={metal}
            stone={stone}
            background={STAGE_BACKGROUND}
            autoRotate={spin}
            quality={forcedQuality}
            fitRadius={1.2}
            fitTargetY={-0.08}
            preserveDrawingBuffer
          />
        ) : (
          <div className="center">
            <div className="pulse"><LogoMark size={58} /></div>
            <div className="progress"><div style={{ width: `${Math.round(((st as { progress: number }).progress || 0.04) * 100)}%` }} /></div>
            <span className="hint">Preparing your 360° view</span>
          </div>
        )}
      </section>

      {/* ── Title card ─────────────────────────────── */}
      {cfg && (
        <header className="titlecard">
          {cfg.sh && (
            <a className="back" href={cfg.sh} rel="noopener noreferrer"><Svg size={15}>{Ico.back}</Svg> Back to shop</a>
          )}
          {cfg.b && <div className="brand" style={{ color: cfg.b.c }}>{cfg.b.n}</div>}
          <h1>{cfg.t}</h1>
          {typeof cfg.p === 'number' && <div className="price">₹{cfg.p.toLocaleString('en-IN')}</div>}
        </header>
      )}

      {ready && (
        <>
          {/* ── View on phone ──────────────────────────── */}
          {!DEMO && (
            <div className="topright">
              <button className="fab" aria-label="View on phone" aria-expanded={qr} title="View on phone" onClick={() => setQr((v) => !v)}><Svg>{Ico.phone}</Svg></button>
              {qr && (
                <div className="qrpop" role="dialog" aria-label="View on phone">
                  <button className="qrclose" aria-label="Close" onClick={() => setQr(false)}><Svg size={16}>{Ico.close}</Svg></button>
                  <img src={`${__API__}/v/${linkId}/qr.svg`} alt="QR code for this design" width={168} height={168} />
                  <b>View on your phone</b>
                  <span>Scan with your phone camera to turn it in your hand.</span>
                </div>
              )}
            </div>
          )}

          {/* ── Tools ──────────────────────────────────── */}
          <nav className="toolbar" aria-label="View controls">
            <button aria-label="Reset view" title="Reset view" onClick={() => stage.current?.reset()}><Svg>{Ico.reset}</Svg></button>
            <button aria-label={spin ? 'Stop rotation' : 'Start rotation'} title={spin ? 'Stop rotation' : 'Start rotation'} aria-pressed={spin} className={spin ? 'on' : ''} onClick={() => setSpin((v) => !v)}><Svg>{Ico.rotate}</Svg></button>
            {canFs && (
              <button aria-label={fs ? 'Exit fullscreen' : 'Fullscreen'} title={fs ? 'Exit fullscreen' : 'Fullscreen'} onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}>
                <Svg>{fs ? Ico.shrink : Ico.expand}</Svg>
              </button>
            )}
            <button aria-label="Save a picture" title="Save a picture" onClick={snapshot}><Svg>{Ico.camera}</Svg></button>
          </nav>

          <div className="zoom" role="group" aria-label="Zoom">
            <button aria-label="Zoom in" title="Zoom in" onClick={() => stage.current?.zoomBy(0.78)}><Svg>{Ico.plus}</Svg></button>
            <button aria-label="Zoom out" title="Zoom out" onClick={() => stage.current?.zoomBy(1.28)}><Svg>{Ico.minus}</Svg></button>
          </div>

          {hint && <div className="dragHint">Drag to turn · Scroll or pinch to zoom</div>}

          {/* ── Customiser dock ────────────────────────── */}
          {cur && (
            <div className="dock">
              <div className="dock-label"><span>{cur.label}</span><b>{isStoneTab ? stoneById(curValue).label : metalById(curValue).label}</b></div>
              <div className="swatch-row" role="radiogroup" aria-label={cur.label}>
                {(isStoneTab ? cfg!.g : cfg!.m).map((id) => {
                  const label = isStoneTab ? stoneById(id).label : metalById(id).label;
                  return (
                    <button key={id} role="radio" aria-checked={curValue === id} aria-label={label} title={label} onClick={() => setCur(id)} className={curValue === id ? 'sel' : ''}>
                      {isStoneTab ? <StoneSwatch id={id} size={34} /> : <MetalSwatch id={id} size={34} />}
                    </button>
                  );
                })}
              </div>
              {tabs.length > 1 && (
                <div className="seg" role="tablist">
                  {tabs.map((t) => (
                    <button key={t.id} role="tab" aria-selected={t.id === cur.id} className={t.id === cur.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
                  ))}
                </div>
              )}
            </div>
          )}

          {enquire && (
            <a className="enquire" href={enquire} target="_blank" rel="noopener noreferrer" aria-label="Enquire on WhatsApp">
              <WhatsAppIcon /> <span>Enquire</span>
            </a>
          )}
          {cfg?.w && <span className="mark"><LogoMark size={12} /> Made with {BRAND}</span>}
        </>
      )}
    </div>
  );
}
