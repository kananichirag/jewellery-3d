/**
 * Generates the "vine" engagement ring from the landing-page photography:
 *   samples/oval-leaf-ring.obj   (millimetres, named groups → parts in the editor)
 *
 * - 9 × 7 mm oval brilliant centre stone (~1.9 ct), north-south, 56 facets + faceted girdle
 * - four talon claws at the compass points
 * - hidden halo of micro diamonds under the girdle, beaded
 * - twisting leaf vines on both shoulders, carrying engraved leaves up into the basket
 * - single row of micro pavé down both sides of a slim comfort-fit band (US size ~7)
 *
 * A viewing model, not a casting file: parts overlap and are not unioned into one solid.
 * Run: pnpm leaf-ring   then upload the .obj from the dashboard.
 */
import {
  BRILLIANT, CROWN_H, GIRDLE, Group, LOWER, PAV_H, STAR, TABLE, add, brilliant, brilliantLocal, brilliantShaped, cross, curve, dot, ellipseR, evenAlong, evenOnEllipse, leaf, lerp, marquiseR, mul, norm, ovalRail, prongSetStone, rad, round, sphere, sub, superellipse, sweepClosed, tube, writeObj,
  type V,
} from './lib/geo';

// ── Dimensions (mm) ─────────────────────────────────────────────
const RI = 8.6; // inner radius → 17.2 mm (≈ US 7 / India 15)
const TH = 1.65; // band thickness
const W = 2.0; // band width
const RO = RI + TH;
const SX = 3.5, SZ = 4.5; // oval girdle radii: 7 mm across the finger, 9 mm along it
const GY = RO + 0.3 + (PAV_H + GIRDLE / 2) * Math.min(SX, SZ); // girdle height; culet clears the band by 0.3 mm
const HALO_Y = GY - 0.78;
const HALO_D = 1.0;
const PAVE_D = 1.3;
/** Point on the shank top surface (side: +1 right, -1 left; th: degrees from top). */
const onBand = (side: number, th: number, r: number, z: number): V => [side * r * Math.sin(rad(th)), r * Math.cos(rad(th)), z];

const shank = new Group('Shank');
const gallery = new Group('Head_Gallery');
const prongs = new Group('Prongs_Claw');
const vines = new Group('Setting_Vines');
const beads = new Group('Bead_Setting');
const dCentre = new Group('Diamond_Center');
const dHalo = new Group('Diamond_Hidden_Halo');
const dPave = new Group('Diamond_Pave');

// Shank: slim comfort-fit band, a touch thinner at the palm side. Finger hole along Z.
{
  const seg = 360, side = 40, rc = RI + TH / 2;
  const p = (i: number, k: number): V => {
    const a = (i / seg) * Math.PI * 2; // 0 at the top (+Y)
    const thin = 1 - 0.12 * (1 - Math.cos(a)) / 2;
    const [dz, dr] = superellipse((k / side) * Math.PI * 2, (W / 2) * (1 - 0.08 * (1 - Math.cos(a)) / 2), (TH / 2) * thin, 4.5);
    const r = RI + (TH / 2) * thin + dr;
    return [r * Math.sin(a), r * Math.cos(a), dz];
  };
  for (let i = 0; i < seg; i++) {
    const a = ((i + 0.5) / seg) * Math.PI * 2;
    const inside: V = [rc * Math.sin(a), rc * Math.cos(a), 0];
    for (let k = 0; k < side; k++) shank.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), inside);
  }
}

// Centre stone: oval brilliant, long axis along the finger (Z)
brilliant(dCentre, [0, GY, 0], SX, SZ, [0, 1, 0], 0, [1, 0, 0]);

// Basket: hidden-halo rail under the girdle and a lower gallery rail (the vines and claws carry it)
ovalRail(gallery, SX - 0.5, SZ - 0.5, HALO_Y - 0.05, 0.5, 0.48);
const LOW_Y = RO + 0.85;
ovalRail(gallery, SX * 0.62, SZ * 0.62, LOW_Y, 0.26, 0.3, 120, 14, 2);

// Hidden halo stones facing outward and up, with beads along the top edge
{
  const ax = SX - 0.02, az = SZ - 0.02;
  const angles = evenOnEllipse(ax, az, HALO_D + 0.14);
  angles.forEach((a, k) => {
    const out = norm([Math.cos(a) / ax, 0, Math.sin(a) / az]);
    const at: V = [ax * Math.cos(a), HALO_Y, az * Math.sin(a)];
    round(dHalo, at, HALO_D, add(out, [0, 0.75, 0]), rad(k * 7));
    const b = angles[(k + 1) % angles.length]! - (k === angles.length - 1 ? -Math.PI * 2 : 0);
    const am = (a + b) / 2;
    const outm = norm([Math.cos(am) / ax, 0, Math.sin(am) / az]);
    sphere(beads, add([(ax - 0.12) * Math.cos(am), HALO_Y + 0.42, (az - 0.12) * Math.sin(am)], mul(outm, 0.05)), 0.15, 8, 6);
  });
}

// Four talon claws at the compass points: rise from the lower rail, hug the girdle, taper over the crown
for (const deg of [0, 90, 180, 270]) {
  const a = rad(deg);
  const at = (s: number, y: number, extra = 0): V => [(SX * s + extra) * Math.cos(a), y, (SZ * s + extra) * Math.sin(a)];
  tube(prongs, [at(0.62, LOW_Y - 0.1), at(0.85, LOW_Y + 0.9), at(1, GY - 1.2, 0.2), at(1, GY + 0.05, 0.24), at(1, GY + 0.36, 0.08), at(1, GY + 0.42, -0.36)], 0.46, 0.15, 48, 16);
}

// Leaf vines: on each shoulder two stems spiral round each other from the band up to the basket,
// each carrying engraved leaves; more leaves cup the basket from below.
for (const side of [1, -1]) {
  for (const z of [1, -1]) {
    const stem: V[] = [
      onBand(side, 40, RO - 0.15, 0.35 * z),
      onBand(side, 32, RO + 0.15, 0.6 * z),
      onBand(side, 24, RO + 0.55, 0.1 * z),
      onBand(side, 17, RO + 1.0, -0.55 * z),
      [side * (SX - 0.45), HALO_Y - 0.55, -1.25 * z],
    ];
    tube(vines, stem, 0.4, 0.3, 40, 16);
    const cr = curve(stem);
    // leaves lie along the vine, alternating to either side, tips toward the head
    [0.12, 0.36, 0.6, 0.84].forEach((t, i) => {
      const p = cr(t);
      const tan = norm(sub(cr(Math.min(1, t + 0.02)), cr(Math.max(0, t - 0.02))));
      const radial = norm([p[0], p[1], 0]);
      const lean = (i % 2 ? -1 : 1) * z;
      const dir = norm(add(mul(tan, 1), [0, 0, lean * 0.55]));
      leaf(vines, p, dir, radial, 2.9 - i * 0.25, 0.85, 0.08, 0.35, 0.26);
    });
  }
  // two leaves cupping the basket on this side
  for (const z of [1, -1]) {
    const base: V = [side * SX * 0.6, LOW_Y - 0.1, z * SZ * 0.4];
    const out = norm([side * 1, 0, z * 0.7]);
    leaf(vines, base, norm(add(mul(out, 0.3), [0, 1, 0])), out, 2.6, 0.95, -0.1, 0.4, 0.26);
  }
}

// Micro pavé: one row down each shoulder, held by beads either side
{
  const rStone = RO + 0.02;
  const step = (PAVE_D + 0.12) / rStone;
  for (const side of [1, -1]) {
    let n = 0;
    for (let th = rad(44); th <= rad(104); th += step, n++) {
      const up: V = [side * Math.sin(th), Math.cos(th), 0];
      round(dPave, mul(up, rStone), PAVE_D, up, rad(11.25 * n));
      const tb = th - step / 2;
      const bu: V = [side * Math.sin(tb), Math.cos(tb), 0];
      for (const z of [-0.72, 0.72]) sphere(beads, add(mul(bu, RO + 0.03), [0, 0, z]), 0.17, 8, 6);
    }
  }
}

// ── Write OBJ ───────────────────────────────────────────────────
writeObj('samples/oval-leaf-ring.obj', 'Demo: oval brilliant leaf-vine engagement ring with hidden halo and micro pavé', [shank, gallery, prongs, vines, beads, dCentre, dHalo, dPave]);
