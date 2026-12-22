import DocPage from '@/components/site/DocPage';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/export-guide', 'Jewellery CAD Export Guide (Rhino, MatrixGold, JewelCAD, Blender)', 'How to export your jewellery CAD from Rhino, MatrixGold, JewelCAD, Blender, ZBrush or Fusion 360 as GLB, STL, OBJ or 3DM for a realistic 360° 3D view.');

export default function Page() {
  return <DocPage file="jeweller-export-guide.md" eyebrow="Guide" gem="round" />;
}
