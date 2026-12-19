'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { RingBlueprint } from '@/components/Art';
import { I } from '@/components/Icons';
import { useMe } from '@/components/MeContext';
import { uploadDesign } from '@/lib/upload';

const EXT = ['glb', 'gltf', 'stl', 'obj', '3dm'];

export default function Upload() {
  const { me, reload } = useMe();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [err, setErr] = useState('');

  function pick(f: File | undefined) {
    setErr('');
    if (!f) return;
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!EXT.includes(ext)) return setErr('Please choose a .glb, .gltf, .stl, .obj or .3dm file.');
    if (f.size > me.plan.maxUploadMb * 1024 * 1024) return setErr(`Your plan allows files up to ${me.plan.maxUploadMb} MB.`);
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[+_-]+|%20/g, ' ').replace(/\s+/g, ' ').trim());
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setErr('');
    setProgress(0);
    try {
      const id = await uploadDesign(file, title.trim() || file.name, setProgress);
      await reload();
      router.push(`/dashboard/designs/${id}`);
    } catch (e) {
      setErr((e as Error).message);
      setProgress(null);
    }
  }

  const stage = progress === null ? 0 : progress < 1 ? 1 : 2;
  return (
    <>
      <div className="ph">
        <div>
          <span className="eyebrow">New design</span>
          <h1>Upload your CAD file</h1>
        </div>
        <span className="spacer" />
        <div className="stepper">
          <span className={stage >= 0 ? 'on' : ''}><b>1</b>Choose file</span><i />
          <span className={stage >= 1 ? 'on' : ''}><b>2</b>Upload</span><i />
          <span className={stage >= 2 ? 'on' : ''}><b>3</b>Prepare &amp; encrypt</span>
        </div>
      </div>

      <div className="upload-layout">
        <form className="panel upload-card" onSubmit={start}>
          <div
            className={`drop ${over ? 'over' : ''} ${file ? 'has' : ''}`}
            onClick={() => progress === null && input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
          >
            <input ref={input} type="file" hidden accept=".glb,.gltf,.stl,.obj,.3dm" onChange={(e) => pick(e.target.files?.[0])} />
            <span className="drop-ico">{file ? <I.gem width={34} /> : <I.cloud width={36} />}</span>
            <div className="big">{file ? 'Ready to upload' : 'Upload your CAD file'}</div>
            <p className="muted" style={{ margin: 0 }}>{file ? 'Click to choose a different file' : 'Drag & drop your file here, or click to browse'}</p>
            <p className="small muted" style={{ margin: '6px 0 0' }}>Supported formats: GLB, GLTF, STL, OBJ, 3DM · up to {me.plan.maxUploadMb} MB</p>
            {!file && <span className="btn gold sm" style={{ marginTop: 20 }}>Choose file</span>}
          </div>

          {file && (
            <div className="file-chip">
              <span style={{ color: 'var(--gold)' }}><I.gem /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</div>
                <div className="small muted">{(file.size / 1024 / 1024).toFixed(1)} MB</div>
              </div>
              {progress === null && <button type="button" className="btn ghost sm icon" onClick={() => setFile(null)} aria-label="Remove"><I.x /></button>}
            </div>
          )}

          <label>Design name<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Halo ring R-1042" maxLength={120} /></label>

          {progress !== null && (
            <div className="stack" style={{ gap: 8 }}>
              <div className="bar"><div style={{ width: `${Math.round(progress * 100)}%` }} /></div>
              <span className="small muted">{progress < 1 ? `Uploading… ${Math.round(progress * 100)}%` : 'Checking and encrypting your file…'}</span>
            </div>
          )}
          {err && <div className="error">{err}</div>}

          <div className="row" style={{ gap: 18 }}>
            <button className="btn gold" disabled={!file || progress !== null}><I.upload width={17} /> Upload design</button>
            <span className="small muted row" style={{ gap: 8 }}><I.shield width={16} style={{ color: 'var(--gold)' }} /> Encrypted. Buyers never get your file.</span>
          </div>
        </form>

        <aside className="upload-side">
          <div className="upload-art"><RingBlueprint width={330} /></div>
          <div className="panel tips">
            <h3>Quick tips</h3>
            <ul>
              <li><I.check /> GLB gives the best result. STL and OBJ work too.</li>
              <li><I.check /> Export metal and each stone type as separate objects or layers, so they become separate parts.</li>
              <li><I.check /> Name stone layers “diamond”, “ruby”… and we detect them automatically.</li>
              <li><I.check /> Keep the file under {me.plan.maxUploadMb} MB. Remove hidden or construction geometry first.</li>
            </ul>
            <Link href="/export-guide" target="_blank" className="linkish">How to export from Rhino, MatrixGold or JewelCAD <I.external /></Link>
          </div>
        </aside>
      </div>
    </>
  );
}
