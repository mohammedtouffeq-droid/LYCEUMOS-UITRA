# Lyceum Cinematic NASA Media Layer

This enhancement upgrades the celestial hero from procedural CSS textures to a cinematic media layer using **real NASA-hosted imagery** as remote assets, while keeping CSS fallbacks so the UI does not become blank if a media request fails.

## What changed
- 20 distinct cinematic scene presets.
- Real NASA Science / NASA-hosted image URLs are embedded in `apps/web/components/CelestialStage.tsx`.
- Existing 5 account palette themes remain unchanged.
- Theme picker now includes a **Real-space cinematic scenes** gallery.
- Scene choice is saved locally in the browser under `lyceum_celestial_scene`.
- Automatic scene rotation remains 15 seconds and can be locked with the small lock control.
- Each scene includes NASA credit/source metadata in code.
- No fake NASA images and no generated planet textures are used for the primary media layer.

## Important deployment truth
The images are **not bundled into this ZIP** because this environment cannot download the NASA media files. They are loaded from NASA's CDN at runtime. Therefore a user's browser needs internet access to see the real NASA imagery. If the CDN is unavailable, the CSS fallback is used.

## Verified NASA sources used
- Earth / PIA18033 — NASA Science
- Earthrise — NASA / Apollo 8
- Mars Hubble portrait — NASA / ESA / Hubble Heritage
- Jupiter Webb NIRCam — NASA / ESA / CSA / STScI
- Moon Mosaic — NASA LRO / LROC
- Chandra Galactic Center — NASA / UMass / D. Wang et al.
- Spitzer Milky Way — NASA / JPL-Caltech / University of Wisconsin
- Galaxy UGC10445 — NASA / JPL-Caltech
- Slices of the Sun — NASA / GSFC / SDO

Source pages should be kept in project documentation if the deployment later mirrors assets locally.
