/**
 * Generates a detailed "flora" marquise engagement ring:
 *   samples/flora-marquise-ring.obj   (millimetres, named groups → parts in the editor)
 *
 * - 12 × 6 mm marquise brilliant centre stone (~1.5 ct), north-south, 57 facets mapped onto a true lens outline
 * - hidden halo: a row of 0.85 mm micro diamonds under the girdle, between fishtail bars, with a fine lip rail above
 * - four tapered side claws and twin-wire V prongs guarding both points, each point capped with leaves
 * - bypass shank: a twisting vine leaves the band on each shoulder, crosses over it and climbs into the
 *   basket at opposite ends; a tendril with two engraved leaves reaches over the crown
 * - accent diamonds in 4-claw heads on the vines, and bar-set diamonds on the shoulders
 *
 * A viewing model, not a casting file: parts overlap and are not unioned into one solid.
 * Run: pnpm flora-ring   then upload the .obj from the dashboard.
 */
import {
  GIRDLE, Group, PAV_H, add, brilliantShaped, curve, evenAlong, leaf, marquiseR, mul, norm, prongSetStone,
  rad, round, sphere, sub, superellipse, sweepClosed, tube, writeObj, type V,
} from './lib/geo';

// ── Dimensions (mm) ─────────────────────────────────────────────
const RI = 8.6; // inner radius → 17.2 mm (≈ US 7 / India 15)
const TH = 1.7;
const W = 2.2;
const RO = RI + TH;
const MW = 3, MH = 6; // marquise half-width (across the finger) and half-length (along it)
const outline = marquiseR(MW, MH);
const GY = RO + 0.55 + (PAV_H + GIRDLE / 2) * MW; // girdle height; culet clears the band
const LOW_Y = RO + 0.95; // lower gallery rail
const HALO_Y = GY - 0.74;

/** Point at polar angle a (0 = +X, 90° = +Z) on the marquise outline scaled by s, pushed out by `extra` mm. */
const onStone = (a: number, s: number, y: number, extra = 0): V => {
  const r = outline(a) * s + extra;
  return [r * Math.cos(a), y, r * Math.sin(a)];
};
/** Point on the band: side +1 right / -1 left, th degrees from the top, radius r, offset z across the band. */
const onBand = (side: number, th: number, r: number, z: number): V => [side * r * Math.sin(rad(th)), r * Math.cos(rad(th)), z];
/** Outline path for sweeps: scaled marquise, inset by `inset` mm. */
const lens = (s: number, inset = 0) => (t: number): [number, number] => {
  const a = t * Math.PI * 2;
  const r = outline(a) * s - inset;
  return [r * Math.cos(a), r * Math.sin(a)];
};

const shank = new Group('Shank');
const gallery = new Group('Head_Gallery');
const prongs = new Group('Prongs_Claw');
const vines = new Group('Setting_Vines');
const beads = new Group('Bead_Setting');
const dCentre = new Group('Diamond_Center');
const dHalo = new Group('Diamond_Hidden_Halo');
const dAccent = new Group('Diamond_Accent');

// Shank: comfort-fit band, slimmer and thinner towards the palm. Finger hole along Z.
{
  const seg = 360, side = 40;
  const p = (i: number, k: number): V => {
    const a = (i / seg) * Math.PI * 2;
    const low = (1 - Math.cos(a)) / 2; // 0 at the top, 1 at the palm
    const th = TH * (1 - 0.14 * low), w = W * (1 - 0.18 * low);
    const [dz, dr] = superellipse((k / side) * Math.PI * 2, w / 2, th / 2, 4.2);
    const r = RI + th / 2 + dr;
    return [r * Math.sin(a), r * Math.cos(a), dz];
  };
  for (let i = 0; i < seg; i++) {
    const a = ((i + 0.5) / seg) * Math.PI * 2;
    const rc = RI + TH / 2;
    for (let k = 0; k < side; k++) shank.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), [rc * Math.sin(a), rc * Math.cos(a), 0]);
  }
}

// Centre stone: marquise brilliant, points along the finger
brilliantShaped(dCentre, [0, GY, 0], outline, MW, [0, 1, 0], [1, 0, 0]);

// Basket: lip rail just under the girdle, hidden-halo rail, lower gallery rail
sweepClosed(gallery, lens(1, 0.18), GY - 0.3, 0.15, 0.1, 260, 10, 2);
sweepClosed(gallery, lens(1, 0.62), HALO_Y - 0.08, 0.42, 0.5, 260, 16, 3);
sweepClosed(gallery, lens(0.62), LOW_Y, 0.3, 0.3, 200, 14, 2);

// Hidden halo: micro diamonds facing out and up, fishtail bars and beads between them
{
  const path = lens(1, 0.22);
  const ts = evenAlong(path, 0.98);
  const pt = (t: number): V => { const [x, z] = path(((t % 1) + 1) % 1); return [x, HALO_Y, z]; };
  const outAt = (t: number): V => { const T = sub(pt(t + 1e-3), pt(t - 1e-3)); const o = norm([T[2], 0, -T[0]]); return mul(o, Math.sign(o[0] * pt(t)[0] + o[2] * pt(t)[2]) || 1); };
  ts.forEach((t, k) => {
    // skip the stones hidden inside the V prongs at both points
    const a = t * Math.PI * 2;
    if (Math.abs(Math.cos(a)) < 0.06) return;
    round(dHalo, pt(t), 0.85, add(outAt(t), [0, 0.45, 0]), rad(k * 9));
    const tm = t + 0.5 / ts.length;
    const base = add(pt(tm), mul(outAt(tm), 0.05));
    tube(gallery, [add(base, [0, -0.5, 0]), add(base, [0, 0.38, 0])], 0.075, 0.075, 4, 8);
    sphere(beads, add(base, [0, 0.42, 0]), 0.12, 8, 6);
  });
}

// Four tapered side claws: rise from the lower rail, hug the girdle, tip over the crown
for (const deg of [40, 140, 220, 320]) {
  const a = rad(deg);
  tube(prongs, [onStone(a, 0.62, LOW_Y - 0.25), onStone(a, 0.86, LOW_Y + 0.9), onStone(a, 1, GY - 1.3, 0.26), onStone(a, 1, GY + 0.02, 0.3), onStone(a, 1, GY + 0.34, 0.06), onStone(a, 1, GY + 0.4, -0.3)], 0.5, 0.19, 56, 18);
}

// Twin-wire V prongs guarding each point, capped with a pair of leaves
for (const zs of [1, -1]) {
  for (const xs of [1, -1]) {
    tube(prongs, [
      [xs * 0.25, LOW_Y - 0.2, zs * MH * 0.6],
      [xs * 0.42, LOW_Y + 1.0, zs * MH * 0.86],
      [xs * 0.42, GY - 1.0, zs * (MH + 0.28)],
      [xs * 0.36, GY + 0.05, zs * (MH + 0.3)],
      [xs * 0.14, GY + 0.36, zs * (MH - 0.12)],
    ], 0.3, 0.17, 44, 14);
  }
  leaf(vines, [0, GY + 0.4, zs * (MH - 0.5)], [0.5, 0.22, zs], [0, 1, -zs * 0.2], 2.4, 0.85, -0.06, 0.4, 0.24);
  leaf(vines, [0, GY + 0.4, zs * (MH - 0.5)], [-0.55, 0.18, zs], [0, 1, -zs * 0.2], 2.0, 0.75, -0.06, 0.4, 0.22);
}

// Bypass vines: each leaves the band low on its shoulder, runs along one edge, crosses over the top and
// climbs into the basket at the opposite point. A tendril reaches over the crown with two leaves.
for (const side of [1, -1]) {
  const zs = side; // right vine ends at the +Z point, left vine at the -Z point
  const stem: V[] = [
    onBand(side, 128, RO - 0.45, -zs * 0.5),
    onBand(side, 100, RO - 0.1, -zs * 0.95),
    onBand(side, 72, RO + 0.18, -zs * 0.55),
    onBand(side, 52, RO + 0.42, zs * 0.45),
    onBand(side, 34, RO + 0.8, zs * 1.35),
    [side * 2.9, GY - 1.75, zs * 3.2],
    [side * 1.7, GY - 1.05, zs * 4.7],
  ];
  tube(vines, stem, 0.46, 0.3, 70, 16);
  const cr = curve(stem);
  const radialAt = (p: V) => norm([p[0], p[1], 0]);

  // leaves along the upper vine, alternating sides
  [0.6, 0.72, 0.86].forEach((t, i) => {
    const p = cr(t);
    const tan = norm(sub(cr(t + 0.01), cr(t - 0.01)));
    const lean = i % 2 ? -1 : 1;
    leaf(vines, p, norm(add(tan, [side * lean * 0.6, 0.25, 0])), radialAt(p), 2.3 - i * 0.2, 0.82, 0.1, 0.35, 0.24);
  });

  // tendril over the crown, ending in two leaves on the stone
  const t0 = cr(0.8);
  const a = rad(zs > 0 ? (side > 0 ? 62 : 118) : side > 0 ? 298 : 242);
  const over = onStone(a, 1, GY + 0.55, 0.35);
  const tip = onStone(a, 0.6, GY + 0.95);
  tube(vines, [t0, onStone(a, 1, GY - 0.35, 0.55), over, tip], 0.24, 0.16, 36, 12);
  leaf(vines, tip, norm(add(sub(tip, over), [0, 0.1, zs * 0.8])), [0, 1, 0], 2.2, 0.8, -0.05, 0.3, 0.22);
  leaf(vines, tip, norm(add(sub(tip, over), [0, 0.1, -zs * 0.9])), [0, 1, 0], 1.8, 0.7, -0.05, 0.3, 0.2);

  // accent diamonds in claw heads riding on the lower vine
  [0.2, 0.31].forEach((t, i) => {
    const p = cr(t);
    const up = norm(add(radialAt(p), [0, 0, -zs * 0.35]));
    prongSetStone(dAccent, vines, beads, add(p, mul(up, 0.62)), 1.35, up, 4, rad(i * 20));
  });
}

// Bar-set diamonds near the head on each shoulder: a stone between two crosswise bars
for (const side of [1, -1]) {
  for (const th of [17, 23]) {
    const up: V = [side * Math.sin(rad(th)), Math.cos(rad(th)), 0];
    round(dAccent, add(mul(up, RO + 0.05), [0, 0, -side * 0.15]), 1.0, up, rad(th * 3));
    for (const dth of [-2.9, 2.9]) {
      const b = rad(th + dth);
      const bu: V = [side * Math.sin(b), Math.cos(b), 0];
      tube(vines, [add(mul(bu, RO - 0.1), [0, 0, -0.95]), add(mul(bu, RO + 0.22), [0, 0, -0.6]), add(mul(bu, RO + 0.22), [0, 0, 0.6]), add(mul(bu, RO - 0.1), [0, 0, 0.95])], 0.13, 0.13, 24, 10);
    }
  }
}

writeObj('samples/flora-marquise-ring.obj', 'Demo: flora marquise engagement ring with hidden halo, bypass vines and accent diamonds', [shank, gallery, prongs, vines, beads, dCentre, dHalo, dAccent]);
