'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StageHandle } from '@j3d/materials';
import { DEFAULT_DESIGN_SETTINGS, METALS, STAGE_BACKGROUND, STONES, metalById, stoneById, type DesignSettings } from '@j3d/shared';
import { Logo, LogoMark, MetalSwatch, StoneSwatch } from '@j3d/ui';
import { confirmDialog } from '@/components/ConfirmDialog';
import { I } from '@/components/Icons';
import { useMe } from '@/components/MeContext';
import { api } from '@/lib/api';
import { API, BRAND } from '@/lib/config';
import './studio.css';

const EditorStage = dynamic(() => import('@/components/EditorStage'), { ssr: false });

interface Part {
  meshKey: string;
  label: string;
  partType: 'metal' | 'stone';
  material?: string | null;
  triangles: number;
}
interface Design {
  id: string;
  title: string;
  status: 'processing' | 'draft' | 'published' | 'failed';
  error?: string;
  settings: DesignSettings;
  parts: Part[];
  price: number | null;
  hasThumbnail: boolean;
  links: { id: string; url: string; active: boolean; views: number }[];
}
type Tab = 'design' | 'buyers' | 'share';

const isMetal = (id: string) => METALS.some((m) => m.id === id);
const labelOf = (id: string) => (isMetal(id) ? metalById(id).label : stoneById(id).label);
const Swatch = ({ id, size = 30, selected }: { id: string; size?: number; selected?: boolean }) =>
  isMetal(id) ? <MetalSwatch id={id} size={size} selected={selected} /> : <StoneSwatch id={id} size={size} selected={selected} />;

export default function Studio() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { me, reload: reloadMe } = useMe();
  const stage = useRef<StageHandle>(null);
  const [d, setD] = useState<Design | null>(null);
  const [title, setTitle] = useState('');
  const [s, setS] = useState<DesignSettings>(DEFAULT_DESIGN_SETTINGS);
  const [parts, setParts] = useState<Part[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [spin, setSpin] = useState(true); // preview only; the buyer setting is in the Buyers tab
  const [zoom, setZoom] = useState(0);
  const [drag, setDrag] = useState<{ mat: string; x: number; y: number } | null>(null);
  const dragging = !!drag;
  const [tab, setTab] = useState<Tab>('design');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: Part[] } | null>(null);
  const [err, setErr] = useState('');
  const [version, setVersion] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = (text: string, undo?: Part[]) => {
    setToast({ text, undo });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  };

  const load = useCallback(async () => {
    const x = await api<Design>(`/designs/${id}`);
    setD(x);
    setTitle(x.title);
    setS({ ...DEFAULT_DESIGN_SETTINGS, ...x.settings });
    setParts(x.parts);
    setPrice(x.price === null || x.price === undefined ? '' : String(x.price));
    setDirty(false);
    return x;
  }, [id]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const x = await load().catch((e) => {
        setErr(e.message);
        return null;
      });
      if (x?.status === 'processing') t = setTimeout(poll, 2500);
      else setVersion((v) => v + 1);
    };
    poll();
    return () => clearTimeout(t);
  }, [load]);

  const upd = (patch: Partial<DesignSettings>) => {
    setS((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  /** Paint a colour onto a part (two-tone), or onto the whole piece when no part is given. */
  const apply = (mat: string, key: string | null) => {
    if (!key) {
      if (isMetal(mat)) upd({ defaultMetal: mat, metalOptions: s.metalOptions.includes(mat) ? s.metalOptions : [mat, ...s.metalOptions] });
      else upd({ defaultStone: mat, stoneOptions: s.stoneOptions.includes(mat) ? s.stoneOptions : [mat, ...s.stoneOptions] });
      say(`${labelOf(mat)} is now the main ${isMetal(mat) ? 'metal' : 'stone'}`);
      return;
    }
    const before = parts;
    const part = parts.find((p) => p.meshKey === key);
    setParts((ps) => ps.map((p) => (p.meshKey === key ? { ...p, partType: isMetal(mat) ? 'metal' : 'stone', material: mat } : p)));
    setDirty(true);
    setSel(key);
    say(`${labelOf(mat)} → ${part?.label ?? 'part'}`, before);
  };
  const clearLock = (key: string) => {
    const before = parts;
    setParts((ps) => ps.map((p) => (p.meshKey === key ? { ...p, material: null } : p)));
    setDirty(true);
    say('Part now follows the buyer’s choice', before);
  };
  const setType = (key: string, t: 'metal' | 'stone') => {
    setParts((ps) => ps.map((p) => (p.meshKey === key ? { ...p, partType: t, material: null } : p)));
    setDirty(true);
  };

  // Escape clears the selection
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSel(null);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        if (dirty) save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ── Drag & drop (pointer based: works with mouse, trackpad and touch) ──
  // Native HTML5 drag-and-drop is avoided on purpose: it is unreliable when React re-renders
  // during dragstart and it never fires on touch screens.
  const wrapRef = useRef<HTMLDivElement>(null);
  const justDragged = useRef(false);
  const raf = useRef(0);

  /** What lies under the pointer: a part key, 'main' (empty stage) or null (outside / over UI). */
  const targetAt = (x: number, y: number): string | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    if (!el) return null;
    const row = el.closest<HTMLElement>('[data-part]');
    if (row) return row.dataset.part!;
    if (!wrapRef.current?.contains(el) || el.closest('.palette, .s-tools, .s-head, .toast')) return null;
    return stage.current?.pickAt(x, y) ?? 'main';
  };

  const startDrag = (mat: string) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
      moved = true;
      ev.preventDefault();
      const { clientX, clientY } = ev;
      setDrag({ mat, x: clientX, y: clientY });
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        const t = targetAt(clientX, clientY);
        setHover(t && t !== 'main' ? t : null);
      });
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      cancelAnimationFrame(raf.current);
      if (!moved) return; // a plain click: handled by onClick (sets the main colour)
      justDragged.current = true;
      setTimeout(() => (justDragged.current = false), 0);
      const t = ev.type === 'pointerup' ? targetAt(ev.clientX, ev.clientY) : null;
      setDrag(null);
      setHover(null);
      if (t) apply(mat, t === 'main' ? null : t);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };
  const onSwatchClick = (mat: string) => () => {
    if (justDragged.current) return;
    apply(mat, null);
  };

  async function saveThumbnail() {
    if (sel || hover) {
      setSel(null);
      setHover(null);
      await new Promise((r) => setTimeout(r, 220));
    }
    const canvas = stage.current?.canvas();
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.88));
    if (!blob) return;
    await fetch(`${API}/designs/${id}/thumbnail`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': blob.type }, body: blob });
  }

  async function save() {
    setBusy(true);
    setErr('');
    try {
      await api(`/designs/${id}`, {
        method: 'PATCH',
        json: { title, price: price.trim() === '' ? null : Number(price.replace(/[^\d]/g, '')), settings: s, parts: parts.map((p) => ({ meshKey: p.meshKey, partType: p.partType, material: p.material ?? null })) },
      });
      await saveThumbnail();
      await load();
      say('Saved');
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function publish(on: boolean) {
    setBusy(true);
    setErr('');
    try {
      if (dirty) await save();
      if (on && !d?.hasThumbnail) await saveThumbnail();
      await api(`/designs/${id}/${on ? 'publish' : 'unpublish'}`, { method: 'POST' });
      await load();
      if (on) setTab('share');
      say(on ? 'Live. Your link is ready to share.' : 'Unpublished. The link no longer opens.');
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await confirmDialog({ title: 'Delete this design?', message: <>“{d?.title}” and all its share links will be deleted permanently. Buyers with the link will no longer be able to open it.</>, confirmLabel: 'Delete design', danger: true }))) return;
    await api(`/designs/${id}`, { method: 'DELETE' });
    await reloadMe();
    router.push('/dashboard');
  }

  const overrides = useMemo(() => Object.fromEntries(parts.filter((p) => p.material).map((p) => [p.meshKey, p.material!])), [parts]);
  const stoneKeys = useMemo(() => parts.filter((p) => p.partType === 'stone').map((p) => p.meshKey), [parts]);

  if (err && !d) return <div className="s-state error">{err}</div>;
  if (!d) return <div className="s-state"><div style={{ animation: 'pulse 1.4s infinite' }}><LogoMark size={56} letter={BRAND} /></div></div>;

  if (d.status === 'processing' || d.status === 'failed') {
    return (
      <div className="s-state">
        <div className="card">
          <div style={{ filter: 'drop-shadow(0 0 30px rgba(212,178,122,.4))' }}><LogoMark size={64} letter={BRAND} /></div>
          <h2 style={{ margin: 0 }}>{d.title}</h2>
          {d.status === 'processing' ? (
            <>
              <p className="muted" style={{ margin: 0 }}>Preparing your piece: converting, finding the stones, compressing and encrypting. This usually takes under a minute.</p>
              <div className="shimmer" />
            </>
          ) : (
            <>
              <p className="error" style={{ margin: 0 }}>{d.error ?? 'Processing failed.'}</p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <button className="btn gold" onClick={async () => { await api(`/designs/${id}/reprocess`, { method: 'POST' }); window.location.reload(); }}>Try again</button>
                <button className="btn ghost" onClick={remove}>Delete</button>
              </div>
              <Link href="/export-guide" className="linkish">How to export from your CAD software</Link>
            </>
          )}
          <Link href="/dashboard/designs" className="linkish">← Back to my designs</Link>
        </div>
      </div>
    );
  }

  const link = d.links.find((l) => l.active);
  const live = d.status === 'published' && link;
  const hasStones = stoneKeys.length > 0;
  const stonesLimited = me.plan.features.colourOptions !== 'all';
  const highlight = hover ?? sel;

  const hint = dragging
    ? hover
      ? `Drop on ${parts.find((p) => p.meshKey === hover)?.label ?? 'this part'}`
      : 'Drop on a part to make it two-tone, or on empty space to set the main colour'
    : !Object.keys(overrides).length
      ? 'Drag a colour onto any part to make it two-tone'
      : null;

  const tile = (mat: string, isStone: boolean) => {
    const main = isStone ? s.defaultStone === mat : s.defaultMetal === mat;
    return (
      <button
        key={mat}
        className={`mtile ${main ? 'on' : ''}`}
        onPointerDown={startDrag(mat)}
        onClick={onSwatchClick(mat)}
        title={`${labelOf(mat)}: click to make it the main ${isStone ? 'stone' : 'metal'}, drag onto a part for two-tone`}
      >
        {isStone ? <StoneSwatch id={mat} size={40} /> : <MetalSwatch id={mat} size={40} />}
        <span>{labelOf(mat)}</span>
      </button>
    );
  };

  return (
    <div className={`studio2 ${dragging ? 'is-dragging' : ''}`}>
      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
          <Swatch id={drag.mat} size={44} />
          <span>{labelOf(drag.mat)}</span>
        </div>
      )}

      {/* ── Header ─────────────────────────────────────────── */}
      <header className="st-head">
        <Link href="/dashboard/designs" className="icon-btn" aria-label="Back to my designs"><I.back width={18} /></Link>
        <Link href="/dashboard" className="st-logo" aria-label="Dashboard"><Logo name={BRAND} size={22} /></Link>
        <span className="st-sep" />
        <input className="st-title" value={title} onChange={(e) => { setTitle(e.target.value); setDirty(true); }} aria-label="Design name" />
        <span className={`chip-status ${d.status}`}>{d.status === 'published' ? 'Live' : 'Draft'}</span>
        <span className="spacer" />
        {dirty && <span className="small muted unsaved">Unsaved changes</span>}
        <button className="btn sm" disabled={busy || !dirty} onClick={save}>Save</button>
        {live ? (
          <button className="btn gold sm" onClick={() => setTab('share')} aria-label="Share design"><I.share width={15} /> <span className="lbl">Share design</span></button>
        ) : (
          <button className="btn gold sm" disabled={busy} onClick={() => publish(true)} aria-label="Publish and share"><I.sparkle width={15} /> <span className="lbl">Publish &amp; share</span></button>
        )}
      </header>

      <div className="st-body">
        {/* ── Panel ─────────────────────────────────────────── */}
        <aside className="st-panel">
          <div className="st-tabs">
            <button className={tab === 'design' ? 'on' : ''} onClick={() => setTab('design')}>Design</button>
            <button className={tab === 'buyers' ? 'on' : ''} onClick={() => setTab('buyers')}>For buyers</button>
            <button className={tab === 'share' ? 'on' : ''} onClick={() => setTab('share')}>Share{live && <span className="dot" />}</button>
          </div>

          <div className="st-scroll">
            {err && <div className="error">{err}</div>}

            {tab === 'design' && (
              <>
                <section className="st-sec">
                  <h4>Metal</h4>
                  <div className="mgrid">{METALS.map((m) => tile(m.id, false))}</div>
                </section>
                {hasStones && (
                  <section className="st-sec">
                    <h4>Stones</h4>
                    <div className="mgrid">{STONES.map((st) => tile(st.id, true))}</div>
                  </section>
                )}
                <p className="help"><I.hand width={14} /> Click a colour to make it the main one. Drag it onto a part of the piece (or a row below) to lock that part, e.g. white gold prongs on a rose gold band.</p>

                <section className="st-sec">
                  <h4><I.layers width={14} /> Parts</h4>
                  <div className="parts">
                    {parts.map((p) => (
                      <div
                        key={p.meshKey}
                        className={`part ${sel === p.meshKey ? 'on' : ''} ${hover === p.meshKey ? 'drop' : ''}`}
                        onClick={() => setSel(sel === p.meshKey ? null : p.meshKey)}
                        onMouseEnter={() => !dragging && setHover(p.meshKey)}
                        onMouseLeave={() => !dragging && setHover(null)}
                        data-part={p.meshKey}
                      >
                        {p.material ? <Swatch id={p.material} size={26} /> : <span className="auto" title="Follows the buyer's choice">AUTO</span>}
                        <div className="name">
                          {p.label}
                          <small>{p.material ? `${labelOf(p.material)} · locked` : `Follows main ${p.partType}`}</small>
                        </div>
                        {p.material && (
                          <button className="clear" title="Follow the buyer's choice" onClick={(e) => { e.stopPropagation(); clearLock(p.meshKey); }}><I.x width={14} /></button>
                        )}
                        <span className="seg" onClick={(e) => e.stopPropagation()}>
                          <button className={p.partType === 'metal' ? 'on' : ''} onClick={() => setType(p.meshKey, 'metal')}>Metal</button>
                          <button className={p.partType === 'stone' ? 'on' : ''} onClick={() => setType(p.meshKey, 'stone')}>Stone</button>
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {tab === 'buyers' && (
              <>
                <section className="st-sec">
                  <h4><I.tag width={14} /> Price</h4>
                  <label className="price-in">
                    <span>₹</span>
                    <input inputMode="numeric" placeholder="e.g. 1,49,000 (optional)" value={price ? Number(price).toLocaleString('en-IN') : ''}
                      onChange={(e) => { setPrice(e.target.value.replace(/[^\d]/g, '').slice(0, 10)); setDirty(true); }} />
                  </label>
                  <p className="help">Shown to buyers under the design name. Leave empty to hide the price.</p>
                </section>
                <section className="st-sec">
                  <h4>Metals buyers can switch to</h4>
                  <div className="opt-grid">
                    {METALS.map((m) => {
                      const on = s.metalOptions.includes(m.id);
                      const main = s.defaultMetal === m.id;
                      return (
                        <button key={m.id} className={`opt ${on ? 'on' : 'off'}`} onClick={() => !main && upd({ metalOptions: toggle(s.metalOptions, m.id) })}>
                          <span className={`tick ${on ? 'y' : ''}`}>{on && <I.check width={12} />}</span>
                          {main && <span className="badge">Main</span>}
                          <MetalSwatch id={m.id} size={38} />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
                {hasStones && (
                  <section className="st-sec">
                    <h4>Stones buyers can switch to {stonesLimited && <span className="pill gold">Pro</span>}</h4>
                    {stonesLimited && <p className="help" style={{ margin: 0 }}>On the Free plan buyers see only the main stone. <Link href="/dashboard/settings?tab=plan" className="linkish">Upgrade</Link> to let them switch.</p>}
                    <div className="opt-grid" style={stonesLimited ? { opacity: 0.45, pointerEvents: 'none' } : undefined}>
                      {STONES.map((st) => {
                        const on = s.stoneOptions.includes(st.id);
                        const main = s.defaultStone === st.id;
                        return (
                          <button key={st.id} className={`opt ${on ? 'on' : 'off'}`} onClick={() => !main && upd({ stoneOptions: toggle(s.stoneOptions, st.id) })}>
                            <span className={`tick ${on ? 'y' : ''}`}>{on && <I.check width={12} />}</span>
                            {main && <span className="badge">Main</span>}
                            <StoneSwatch id={st.id} size={38} />
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
                <section className="st-sec">
                  <h4>Viewer</h4>
                  <div className="setting" onClick={() => upd({ autoRotate: !s.autoRotate })}>
                    <span>Auto-spin<small>The piece turns slowly until the buyer touches it</small></span>
                    <span className={`toggle ${s.autoRotate ? 'on' : ''}`} />
                  </div>
                  <div className="setting" onClick={() => upd({ showEnquiry: !s.showEnquiry })}>
                    <span>WhatsApp enquiry button<small>Buyers message you with this design&apos;s link</small></span>
                    <span className={`toggle ${s.showEnquiry ? 'on' : ''}`} />
                  </div>
                  {s.showEnquiry && !me.business.whatsapp && (
                    <p className="warn" style={{ margin: 0 }}>Add your WhatsApp number in <Link href="/dashboard/settings?tab=business" className="linkish">Settings</Link> to show this button.</p>
                  )}
                  {!me.business.website && (
                    <p className="help" style={{ margin: 0 }}>Tip: add your shop website in <Link href="/dashboard/settings?tab=business" className="linkish">Settings</Link> to show a “Back to shop” button.</p>
                  )}
                </section>
              </>
            )}

            {tab === 'share' &&
              (live ? (
                <>
                  <div className="share-hero">
                    <span className="eyebrow">Live link</span>
                    <div className="copy">
                      <input readOnly value={link.url} onFocus={(e) => e.target.select()} />
                      <button className="btn sm gold" onClick={() => navigator.clipboard.writeText(link.url).then(() => say('Link copied'))}>Copy</button>
                    </div>
                    <div className="share-grid">
                      <a className="btn sm wa" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${d.title}, in 360° 3D: ${link.url}`)}`}><I.whatsapp width={16} /> WhatsApp</a>
                      <a className="btn sm" href={link.url} target="_blank" rel="noreferrer"><I.eye width={16} /> Open</a>
                    </div>
                    <span className="small muted row" style={{ gap: 6 }}><I.eye width={14} /> {link.views} views</span>
                  </div>
                  <section className="st-sec">
                    <h4><I.qr width={14} /> QR code</h4>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="qr-preview" src={`${API}/designs/${id}/qr?format=png&v=${link.id}`} alt="QR code" />
                    <div className="share-grid">
                      <a className="btn sm" href={`${API}/designs/${id}/qr?format=png`}><I.download width={16} /> PNG</a>
                      <a className="btn sm" href={`${API}/designs/${id}/qr?format=pdf`}><I.download width={16} /> Print card</a>
                    </div>
                  </section>
                  <button className="btn ghost sm" disabled={busy} onClick={() => publish(false)}>Unpublish (switch the link off)</button>
                </>
              ) : (
                <div className="share-hero" style={{ textAlign: 'center', justifyItems: 'center' }}>
                  <LogoMark size={48} letter={BRAND} />
                  <h3 style={{ margin: 0 }}>Not live yet</h3>
                  <p className="help" style={{ margin: 0 }}>Publish to get a link, a QR card and a ready-to-send WhatsApp message.</p>
                  <button className="btn gold" disabled={busy} onClick={() => publish(true)}><I.sparkle width={16} /> Publish now</button>
                </div>
              ))}
          </div>

          <div className="st-foot">
            <button className="btn ghost sm" onClick={remove} style={{ color: 'var(--err)' }}><I.trash width={15} /> Delete design</button>
          </div>
        </aside>

        {/* ── Stage ─────────────────────────────────────────── */}
        <section className="st-stage-wrap">
          <div ref={wrapRef} className={`canvas-wrap light st-stage ${dragging ? 'drop-on' : ''}`} style={{ background: STAGE_BACKGROUND }}>
            <EditorStage
              ref={stage}
              designId={id}
              version={version}
              stoneKeys={stoneKeys}
              overrides={overrides}
              metal={s.defaultMetal}
              stone={s.defaultStone}
              background={STAGE_BACKGROUND}
              autoRotate={spin && !sel && !dragging}
              highlightKey={highlight}
              onPartClick={(k) => setSel((cur) => (cur === k ? null : k))}
            />
            {hint && <div className="s-hint glass"><I.hand width={16} /> {hint}</div>}
            {toast && (
              <div className="toast glass">
                {toast.text}
                {toast.undo && <button onClick={() => { setParts(toast.undo!); setToast(null); }}>Undo</button>}
              </div>
            )}
            <div className="deg360"><I.rotate width={30} /><span>360°</span></div>
          </div>
          <div className="playbar">
            <button className="icon-btn" title={spin ? 'Pause spin' : 'Play spin'} onClick={() => setSpin((v) => !v)}>{spin ? <I.pause width={18} /> : <I.play width={18} />}</button>
            <button className="icon-btn" title="Reset view" onClick={() => { stage.current?.reset(); setZoom(0); }}><I.reset width={18} /></button>
            <span className="zoom-lbl">Zoom</span>
            <input type="range" min={0} max={100} value={Math.round(zoom * 100)} aria-label="Zoom"
              onChange={(e) => { const f = Number(e.target.value) / 100; setZoom(f); stage.current?.zoom(f); }}
              style={{ ['--p' as string]: `${Math.round(zoom * 100)}%` }} />
            <button className="icon-btn" title="Full screen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrapRef.current?.requestFullscreen())}><I.expand width={18} /></button>
          </div>
        </section>
      </div>
    </div>
  );
}
