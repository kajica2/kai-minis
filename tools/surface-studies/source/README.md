# FORMA — Kai Djuric

Open **Forma.html** after unzipping. Three.js, the painting, fonts, studio renderer and character are embedded. The app works offline in a current desktop or mobile browser.

## The portrait

The cubist singer is a modeled bust. The artist's portrait shows a single view, so the back and unseen side are interpretations. Arcade opens on a pixel-art skyline. The other modes use a studio back wall. Both backgrounds stay fixed while the camera moves. The foreground, including the microphone, rotates independently of this canvas.

- **Arcade** uses depth-tested triangles, a limited palette, pixel highlights at visible vertices and a subtle screen effect.
- **Vertices** shows the original model points plus a dense set of samples on its triangles. These follow the animated mesh.
- **Mesh** shows triangle edges with the visible corners highlighted in orange.
- **Painted** shows the faceted colors with grain sampled from the reference artwork.

Move the pointer to turn the head. Drag to rotate around the character and scroll to zoom. Double-click to recenter. Auto camera resumes about two seconds after a drag. Switch it off to hold a view. The pause control stops automatic movement, while manual controls stay active.

Under Controls, adjust pointer strength, head motion and camera speed. Save PNG captures a clean still. The Model list retains the five NURBS studies. Select Kai or press K to return to the singer.

Keys 1 through 4 select Arcade, Painted, Mesh and Vertices in order. In the surface studies, 1 through 5 select Torus, Sphere, Wave, Knot and Bloom. F toggles fullscreen, A toggles the camera, Space pauses, R resets and the arrow keys orbit. Space activates a focused button. The scene starts paused if the operating system requests reduced motion.

## Character assets

- **Kai-Character.glb** is a static, faceted glTF model at rest. The 27,088 triangles are organized into nine named parts. Face, Hair and Sunglasses share a Head pivot. The hand and microphone stay in the parent space. The lighting, print grain and animation are specific to the live scene. Import the file as glTF in Blender and use Material Preview for the colors.
- **Kai-Vertices.ply** is a colored point cloud in the same coordinates. It contains 14,493 mesh vertices and 334,723 additional surface samples for a total of 349,216 points. Open it as a point cloud in CloudCompare or MeshLab. There are no faces in the PLY.
- Both exports use meters and Y up. Neither includes a camera, lighting, the backdrop or embedded animation.

## Edit the piece

From the source folder, use Node.js 20 or later.

```sh
npm ci
npm test
npm run build
```

Open dist/index.html. The build writes the model, point cloud and dist/forma.zip alongside the page. To render a separate ten-second, silent 1080p video loop from the same geometry and scenery, run `npm run loop` with FFmpeg and libx264 installed. The video is written to dist/Kai-Arcade.mp4.

- src/character.js defines the faceted geometry, appearance and head movement.
- src/refine.js splits long edges and rounds soft folds.
- src/arcade.js and src/skyline.js generate the pixel shading and cityscape.
- src/stage.js draws the static backdrop and projects occlusion-tested edges and points.
- src/glb.js and src/points.js generate the two portable assets.
- src/nurbs.js defines the control nets and cached bicubic basis for the other studies.
- src/main.js connects gestures, animation, camera and exports.
- src/renderer.js handles Three.js shading and a software renderer for browsers without WebGL 2.
- src/details.js provides the geometry icons and fragments for the surface studies.
- src/index.html and src/style.css define the interface.

The tests check head motion, model and point cloud imports, spline evaluation, closed seams and spring recovery. License notices for Three.js, Space Grotesk, IBM Plex Mono, Press Start 2P and Silkscreen are embedded in the HTML.
