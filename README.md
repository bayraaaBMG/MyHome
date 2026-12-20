# НАРАН RESIDENCE — Ирээдүйн миний гэр

Standalone static website for the 1,206 m² conceptual family residence. No Base44, server, database, API key or paid CAD dependency. Uses WebGL/Three.js, OpenPlan3D-compatible plan data and CC0 models from Kenney Furniture/Car/Nature Kits. 2D plan remains available without WebGL. The full-building exterior is an illustrative massing model; construction, dimensions and structure require professional verification.

## Local preview
Run `python -m http.server 8000` in this directory and open http://localhost:8000. Internet access is required for the Three.js module and any remote models. Five models are locally included. Remote models are from https://hidencod.github.io/tge-assets/; if a model is unavailable, the scene retains a simple procedural representation. For consistent offline development, download the remaining models from the paths in data.js and vendor Three.js.

## Vercel Hobby
1. Create a private GitHub repository and push this directory's contents to its root.
2. On Vercel, Add New → Project → Import Git Repository.
3. Choose Other framework, no build/install command, output directory `.` (repository root). Deploy on the free Hobby plan for personal use. No environment variables.
4. Vercel produces a project URL (do not assume the slug before creation).

## Sources
- Three.js MIT: https://github.com/mrdoob/three.js (version 0.170.0, jsDelivr).
- OpenPlan3D MIT: https://github.com/laanlabs/openPlan3D (project interchange format).
- Kenney CC0 model packs (https://kenney.nl/assets), browser GLB mirror: https://github.com/Hidencod/tge-assets. Local models: sofa, chair, coffee table, television stand, television. Other Kenney models use their verified catalog paths. User reference images are omitted from this public repository until their publication is authorized.
