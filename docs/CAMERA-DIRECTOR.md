# Camera director

`packages/animation-engine/src/camera-director.ts` maps cinematic shot types and movements to Three.js camera keyframes.

## Shot types

extremeWide, wide, full, medium, mediumClose, close, extremeClose, overShoulder, twoShot, pov, establishing, highAngle, lowAngle, birdsEye

## Movements

static, pan, tilt, dollyIn/Out, zoomIn/Out, tracking, orbit, craneUp/Down, follow, focusTransition

## Continuity between shots

`shotsToCameraConfig` blends adjacent shot boundaries so consecutive shots do not hard-cut the camera transform.

## Legacy storyboard shots

`wide|medium|close|tracking|orbit|dolly|pov` map through `legacyShotToFilmType` for backward compatibility.
