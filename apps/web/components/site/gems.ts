/**
 * Diamond cut catalogue for the marketing pages. Images: public/gems/<id>.webp (512px) and <id>-sm.webp (192px),
 * transparent background. These describe diamond shapes in general; the viewer renders whatever cut the CAD holds.
 */
export type Cut = { id: string; name: string; family: 'Brilliant' | 'Step' | 'Mixed'; note: string };

export const CUTS: Cut[] = [
  { id: 'round', name: 'Round brilliant', family: 'Brilliant', note: 'The classic 57-facet cut, designed to return the most light and fire.' },
  { id: 'oval', name: 'Oval', family: 'Brilliant', note: 'A stretched brilliant that looks larger face-up and lengthens the finger.' },
  { id: 'princess', name: 'Princess', family: 'Brilliant', note: 'A crisp square brilliant with sharp corners and a bright, modern sparkle.' },
  { id: 'cushion', name: 'Cushion', family: 'Brilliant', note: 'Soft rounded corners and large facets, loved for its romantic, vintage glow.' },
  { id: 'emerald', name: 'Emerald', family: 'Step', note: 'Long parallel step facets that create a calm "hall of mirrors" flash.' },
  { id: 'asscher', name: 'Asscher', family: 'Step', note: 'A square step cut with clipped corners and a hypnotic windmill pattern.' },
  { id: 'radiant', name: 'Radiant', family: 'Mixed', note: 'Step-cut outline with brilliant facets inside, for clean lines and big sparkle.' },
  { id: 'pear', name: 'Pear', family: 'Brilliant', note: 'A teardrop that pairs a round end with a single point, made for pendants and halos.' },
  { id: 'marquise', name: 'Marquise', family: 'Brilliant', note: 'A boat-shaped brilliant with two points and the largest face-up spread for its weight.' },
  { id: 'heart', name: 'Heart', family: 'Brilliant', note: 'The most sentimental shape, cut to keep a clear cleft and even lobes.' },
];

export const gemSrc = (id: string, small = false) => `/gems/${id}${small ? '-sm' : ''}.webp`;
