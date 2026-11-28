// 12-camera: visual-only follow camera (frame time). Look-ahead, speed/altitude zoom, trauma shake.
const cam = { x: 0, y: 0, oy: 0, zoom: 1, look: 0, mx: 0, my: 0, shake: { x: 0, y: 0, rot: 0 } };
function camTargets(r, alpha) {
  const m = r.mech, lag = (r.hitstop > 0 || r.over) ? 0 : (1 - alpha) * CFG.DT;
  cam.mx = m.x - m.vx * lag; cam.my = m.y - m.vy * lag;
}
function camSnap(r) {
  camTargets(r, 1);
  const g = terrainH(cam.mx);
  cam.look = 2; cam.oy = state.mode === 'launch' ? -3.4 : 0; cam.x = cam.mx + cam.look; cam.y = g + 1; cam.zoom = motionOK() ? CFG.CAM.zoomSlow : 0.8;
}
function camUpdate(r, dt, alpha) {
  const C = CFG.CAM, m = r.mech;
  camTargets(r, alpha);
  const sp = Math.hypot(m.vx, m.vy), g = terrainH(cam.mx);
  const alt = Math.max(0, cam.my - r.stats.rideH - g);
  const bz = (r.boss && !r.boss.dead && r.boss.seen && r.boss.front - cam.mx < 70) ? r.boss : null; // boss fight: pull back and frame both
  cam.look = damp(cam.look, bz ? clamp((bz.x - cam.mx) * 0.5, 3, 15) : clamp(sp * C.lookAhead, 2, C.lookMax), 2.5, dt);
  cam.x = cam.mx + cam.look;
  if (motionOK()) {
    cam.y = damp(cam.y, g + alt * 0.55 + 1 + (bz ? 4.5 : 0), C.followY, dt);
    const zs = lerp(C.zoomSlow, C.zoomFast, smooth(sp / C.speedForFast));
    const za = (CFG.H * 0.5) / ((alt + 10.5) * CFG.PPM);
    cam.zoom = damp(cam.zoom, clamp(Math.min(zs, za, bz ? 0.62 : 9), C.zoomMin, 1.2), C.zoomRate, dt);
  } else { // REDUCE MOTION: fixed zoom, the camera simply tracks
    cam.zoom = 0.8; cam.y = damp(cam.y, cam.my - 2.5, 6, dt);
  }
  cam.oy = damp(cam.oy, state.mode === 'launch' ? -3.4 : 0, 5, dt);
  shakeNow(cam.shake);
}
function camZ() { return (cam.zoom + (motionOK() ? juice.zoomKick : 0)) * CFG.PPM; }
function SX(wx) { return (wx - cam.x) * camZ() + CFG.W * CFG.CAM.anchorX; }
function SY(wy) { return CFG.H * CFG.CAM.anchorY - (wy - cam.y - cam.oy) * camZ(); }
function WX(sx) { return cam.x + (sx - CFG.W * CFG.CAM.anchorX) / camZ(); }
function WY(sy) { return cam.y + cam.oy + (CFG.H * CFG.CAM.anchorY - sy) / camZ(); }
