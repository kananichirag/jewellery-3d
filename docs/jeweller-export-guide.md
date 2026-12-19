# How to export your design for <Brand>

**Best format: GLB.** It keeps every part separate, so metal and stones are detected well. STL and OBJ also work.

## Rhino / MatrixGold
1. Select the whole piece.
2. **File → Export Selected**.
3. Choose **glTF Binary (.glb)**. If your version doesn't have it, choose **STL** or **OBJ**.
4. Use a fine mesh, for example *Detailed controls → Density 0.5, Maximum angle 5°*. Very coarse meshes look faceted.
5. Upload the file.

Uploading a **.3dm** file directly only works if it was saved with render meshes: shade the model in *Rendered* view first, then *File → Save* (not "Save small"). If the upload says it found no render meshes, export STL or GLB instead.

## JewelCAD
JewelCAD `.jcd` files can't be read. Use **File → Export → STL**, then upload the STL.

## Matrix, 3Design, Blender and others
Export **GLB** if you can, otherwise **STL** or **OBJ**.

## Tips
- **Units:** millimetres are best. We correct metres automatically.
- **Separate stones:** in OBJ/GLB, keep stones as separate objects, ideally with names such as `Diamond` or `Ruby`, or on a layer called *Stones*. In STL everything is merged, so we split it by shape and you confirm metal or stone in the editor.
- **File size:** up to 25 MB on Free and 100 MB on Pro/Business.
