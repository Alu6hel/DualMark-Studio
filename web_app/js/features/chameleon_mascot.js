/**
 * DualMark Studio — Autonomous Free-Roaming Cyber-Chameleon Mascot ("Chroma")
 *
 * High-detail procedural canvas companion modeled directly on the DualMark cybernetic
 * barcode/QR chameleon turnaround sheet:
 * - Side Profile (screen edges): brushed dark charcoal armor ribs, glossy metallic teal
 *   carapace, glowing amber circuit inlays, framed dorsal barcode crest, 6-blade rotating
 *   camera-aperture iris eye, 3-toed robotic legs, QR-matrix coiled tail, and holographic
 *   cyan checkmark receipt tongue.
 * - Top-Down Bird's-Eye View (crawling across the actual page): symmetrical protruding
 *   dual camera-lens eye turrets, glowing dorsal barcode chevron spine ridge, 4 splayed
 *   robotic limbs with alternating diagonal reptile crawl gait + sinusoidal spine/tail wiggle,
 *   coiled QR tail, and forward holographic checkmark tongue.
 * - Seamless Edge <-> Page transitions, idle curled-tail sleep on edge or page, tap zap +
 *   contextual compliance bubble, drag-and-drop onto page or edges, smart viewfinder/modal
 *   avoidance, and festive Santa hat strictly during Dec 1–31.
 */
(function(root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DualMarkChameleon = factory();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function() {
  'use strict';

  var STORAGE_MODE_KEY = 'dualmark_mascot_mode';
  var CANVAS_SIZE = 78; // Square high-DPI stage so 360-deg top-down crawling never clips

  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      var rad = Math.min(r || 0, w / 2, h / 2);
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }
  }

  function normalizeAngle(rad) {
    while (rad > Math.PI) rad -= Math.PI * 2;
    while (rad < -Math.PI) rad += Math.PI * 2;
    return rad;
  }

  function lerpAngle(from, to, t) {
    var diff = normalizeAngle(to - from);
    return normalizeAngle(from + diff * t);
  }

  // Draw tiny glowing QR micro-matrix pattern at local (0, 0)
  function drawMiniQrPatch(ctx, accent, scale) {
    var s = scale || 1.05;
    ctx.fillStyle = accent;
    var dots = [
      [-1.5, -1.5], [-0.5, -1.5], [1.0, -1.5],
      [-1.5, -0.3], [0.5, -0.3], [1.4, -0.3],
      [-0.5, 0.9], [0.8, 0.9], [-1.5, 0.9]
    ];
    for (var i = 0; i < dots.length; i++) {
      ctx.fillRect(dots[i][0] * s, dots[i][1] * s, s * 0.85, s * 0.85);
    }
  }

  // =========================================================================
  // 1. HIGH-DETAIL SIDE PROFILE SPRITE (Screen Edges & Header Preview)
  // =========================================================================
  function drawChameleonSide(ctx, size, dpr, opts) {
    var tick = opts.tick || 0;
    var walkPhase = opts.walkPhase || 0;
    var isWalking = Boolean(opts.isWalking);
    var isSleeping = Boolean(opts.isSleeping);
    var tongueProgress = opts.tongueProgress || 0;
    var blink = opts.blink || 0;
    var lookX = opts.lookX || 0;
    var lookY = opts.lookY || 0;
    var accent = opts.accent || '#FF9F1C';
    var accentBright = opts.accentBright || '#FDE68A';
    var accentGlow = opts.accentGlow || 'rgba(255, 159, 28, 0.72)';
    var holoColor = opts.holoColor || '#48ECFF';
    var bodyMain = opts.bodyMain || '#1F7A7D';
    var bodyDark = opts.bodyDark || '#0F2F36';
    var bodyHi = opts.bodyHi || '#5FD8D5';
    var armorDark = opts.armorDark || '#1B2530';
    var armorMid = opts.armorMid || '#2B3947';
    var isChristmas = Boolean(opts.isChristmas);
    var hopY = opts.hopY || 0;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    // Chameleon faces RIGHT (+X) standing on baseline y = 66
    var sleepDrop = isSleeping ? 2.6 : 0;
    var bob = isWalking ? Math.abs(Math.sin(walkPhase * 2)) * -1.7 : Math.sin(tick * 1.3) * 0.55;
    var cx = 39;
    var cy = 48 + bob + hopY + sleepDrop;
    var footBaseY = 65.5;
    var glowScale = isSleeping ? 0.45 : 1.0;

    // Ground contact shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx - 2, footBaseY + 1.5, isSleeping ? 21 : 19, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- A. DETAILED COILED QR MATRIX TAIL (Rear / Left) ---
    var tailSway = isWalking ? Math.sin(walkPhase) * 0.12 : Math.sin(tick * 0.85) * 0.05;
    var coilTight = isSleeping ? 0.82 : 1.0;
    ctx.save();
    ctx.translate(cx - 16, cy + 5);
    ctx.rotate(tailSway);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Thick dark metallic tail body
    ctx.strokeStyle = armorDark;
    ctx.lineWidth = 7.4;
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.bezierCurveTo(-4, 5, -16, 2, -16.5 * coilTight, -7 * coilTight);
    ctx.bezierCurveTo(-17 * coilTight, -14.5 * coilTight, -7.5 * coilTight, -16 * coilTight, -5.5 * coilTight, -9 * coilTight);
    ctx.stroke();

    // Metallic rim highlight on outer tail edge
    ctx.strokeStyle = bodyMain;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(3, 0.5);
    ctx.bezierCurveTo(-4, 4, -15, 1.5, -15.5 * coilTight, -7 * coilTight);
    ctx.stroke();

    // Glowing amber segmented QR bands along tail base
    ctx.save();
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 5 * glowScale;
    var tailSegs = [
      { x: -1.5, y: 2.6, a: -0.25 },
      { x: -6.8, y: 2.8, a: 0.18 },
      { x: -12.0, y: 0.8, a: 0.65 },
      { x: -15.4 * coilTight, y: -3.5 * coilTight, a: 1.25 }
    ];
    for (var ts = 0; ts < tailSegs.length; ts++) {
      ctx.save();
      ctx.translate(tailSegs[ts].x, tailSegs[ts].y);
      ctx.rotate(tailSegs[ts].a);
      // Dark segment casing
      ctx.fillStyle = armorDark;
      ctx.fillRect(-2.4, -3.2, 4.8, 6.4);
      // Glowing amber ring dividers
      ctx.fillStyle = accent;
      ctx.fillRect(-2.4, -3.2, 0.9, 6.4);
      ctx.fillRect(1.5, -3.2, 0.9, 6.4);
      // Mini glowing QR matrix inside segment
      drawMiniQrPatch(ctx, accentBright, 0.72);
      ctx.restore();
    }

    // Tight glowing amber spiral tail tip
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-16.2 * coilTight, -6.6 * coilTight);
    ctx.bezierCurveTo(-16.5 * coilTight, -14.2 * coilTight, -7.5 * coilTight, -15.8 * coilTight, -5.8 * coilTight, -9.2 * coilTight);
    ctx.bezierCurveTo(-4.8 * coilTight, -6.2 * coilTight, -8.5 * coilTight, -5.2 * coilTight, -10.2 * coilTight, -7.8 * coilTight);
    ctx.bezierCurveTo(-11.4 * coilTight, -9.6 * coilTight, -9.2 * coilTight, -11.4 * coilTight, -8.2 * coilTight, -9.8 * coilTight);
    ctx.stroke();

    ctx.strokeStyle = accentBright;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // --- B. ARTICULATED 3-TOED ROBOTIC LEGS ---
    var legA = isWalking ? Math.sin(walkPhase) * 4.4 : 0;
    var legB = isWalking ? Math.sin(walkPhase + Math.PI) * 4.4 : 0;
    var liftA = isWalking ? Math.max(0, -Math.cos(walkPhase)) * 2.6 : 0;
    var liftB = isWalking ? Math.max(0, -Math.cos(walkPhase + Math.PI)) * 2.6 : 0;

    function drawRoboticSideLeg(hipX, hipY, swingX, liftY, isFar) {
      ctx.save();
      var footX = isSleeping ? hipX + (isFar ? -1 : 1) : (hipX + swingX);
      var footY = isSleeping ? (footBaseY - 0.5) : (footBaseY - liftY);
      var kneeX = (hipX + footX) / 2 + (isFar ? -2.2 : 2.0);
      var kneeY = hipY + 5.5 - liftY * 0.45;

      // Upper armored thigh
      ctx.strokeStyle = isFar ? '#0B2026' : armorDark;
      ctx.lineWidth = 5.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();

      ctx.strokeStyle = isFar ? '#134046' : bodyMain;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();

      // Lower metallic shin strut
      ctx.strokeStyle = isFar ? '#0B2026' : armorDark;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.strokeStyle = isFar ? '#164E54' : bodyHi;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Mechanical circular knee joint bolt
      ctx.fillStyle = isFar ? '#0E242B' : armorMid;
      ctx.strokeStyle = isFar ? '#1B525A' : bodyHi;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isFar) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(kneeX, kneeY, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3-toed splayed robotic foot claws
      ctx.strokeStyle = isFar ? '#0D262D' : armorDark;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(footX - 3.6, footY + 0.5);
      ctx.lineTo(footX, footY - 0.8);
      ctx.lineTo(footX + 4.2, footY + 0.5);
      ctx.moveTo(footX, footY - 0.8);
      ctx.lineTo(footX + 1.4, footY + 1.0);
      ctx.stroke();

      ctx.strokeStyle = isFar ? '#1B555E' : bodyHi;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(footX - 3.2, footY + 0.3);
      ctx.lineTo(footX + 3.8, footY + 0.3);
      ctx.stroke();
      ctx.restore();
    }

    // Far legs behind torso
    drawRoboticSideLeg(cx - 9, cy + 7.5, legB, liftB, true);
    drawRoboticSideLeg(cx + 8, cy + 7.5, legA, liftA, true);

    // --- C. FRAMED DORSAL BARCODE CREST FIN ---
    ctx.save();
    var barSpec = [
      { w: 1.6, lit: true },
      { w: 1.4, lit: false },
      { w: 2.3, lit: true },
      { w: 1.6, lit: false },
      { w: 1.4, lit: true },
      { w: 1.9, lit: false },
      { w: 2.7, lit: true },
      { w: 1.5, lit: false },
      { w: 2.2, lit: true },
      { w: 1.3, lit: false },
      { w: 1.8, lit: true }
    ];
    var barPulse = (0.85 + 0.15 * Math.sin(tick * 2.2)) * glowScale;

    for (var bi = 0; bi < barSpec.length; bi++) {
      var t = bi / (barSpec.length - 1);
      var bx = (cx - 14) + t * 24;
      var arch = Math.sin(t * Math.PI);
      var by = cy - 7.5 - arch * 6.2;
      var bh = 4.6 + arch * 4.8;
      var rot = -0.42 + t * 0.78;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      if (barSpec[bi].lit) {
        ctx.shadowColor = accentGlow;
        ctx.shadowBlur = 7 * barPulse;
        var bGrad = ctx.createLinearGradient(0, -bh * 0.6, 0, bh * 0.4);
        bGrad.addColorStop(0, accentBright);
        bGrad.addColorStop(0.6, accent);
        bGrad.addColorStop(1, '#C2410C');
        ctx.fillStyle = bGrad;
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = armorDark;
      }
      ctx.fillRect(-barSpec[bi].w / 2, -bh * 0.6, barSpec[bi].w, bh);
      ctx.restore();
    }

    // Metallic top spine frame along barcode crest
    ctx.strokeStyle = armorMid;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 15.5, cy - 8.5);
    ctx.quadraticCurveTo(cx - 2, cy - 20.2, cx + 10.5, cy - 11.5);
    ctx.stroke();
    ctx.restore();

    // --- D. MULTI-LAYERED ARMORED TEAL & CHARCOAL CARAPACE ---
    ctx.save();
    // 1. Lower dark charcoal mechanical belly chassis
    ctx.fillStyle = armorDark;
    ctx.strokeStyle = '#091118';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy + 5);
    ctx.quadraticCurveTo(cx - 12, cy + 12, cx + 1, cy + 11.5);
    ctx.quadraticCurveTo(cx + 12, cy + 11, cx + 15, cy + 4);
    ctx.lineTo(cx + 10, cy + 1);
    ctx.lineTo(cx - 12, cy + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing amber under-chassis trim & 3 vertical micro-vents
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 4 * glowScale;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy + 8.5);
    ctx.lineTo(cx - 4, cy + 4.5);
    ctx.lineTo(cx + 6, cy + 4.5);
    ctx.lineTo(cx + 12, cy + 7.5);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(cx - 2.5, cy + 6.2, 1.0, 3.6);
    ctx.fillRect(cx + 0.5, cy + 6.2, 1.0, 3.6);
    ctx.fillRect(cx + 3.5, cy + 6.2, 1.0, 3.2);
    ctx.restore();

    // 2. Sculpted glossy metallic teal upper flank shell
    var bodyGrad = ctx.createLinearGradient(cx - 14, cy - 12, cx + 12, cy + 8);
    bodyGrad.addColorStop(0, bodyHi);
    bodyGrad.addColorStop(0.38, bodyMain);
    bodyGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#08181E';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 4.5);
    ctx.quadraticCurveTo(cx - 14, cy - 10.5, cx + 0.5, cy - 11.2);
    ctx.quadraticCurveTo(cx + 12.5, cy - 10.5, cx + 14.5, cy + 1.5);
    ctx.quadraticCurveTo(cx + 7, cy + 4.5, cx - 4, cy + 4.2);
    ctx.quadraticCurveTo(cx - 11, cy + 6.5, cx - 16, cy + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Four segmented dark metallic flank rib plates (matching turnaround sheet!)
    var ribs = [
      { x: cx - 8.5, y: cy - 7.8, w: 3.4, h: 9.2, r: -0.22 },
      { x: cx - 4.2, y: cy - 9.4, w: 3.6, h: 10.4, r: -0.08 },
      { x: cx + 0.4, y: cy - 9.6, w: 3.8, h: 10.5, r: 0.06 },
      { x: cx + 5.0, y: cy - 8.4, w: 3.5, h: 9.6, r: 0.20 }
    ];
    for (var ri = 0; ri < ribs.length; ri++) {
      var rb = ribs[ri];
      ctx.save();
      ctx.translate(rb.x, rb.y);
      ctx.rotate(rb.r);
      var rGrad = ctx.createLinearGradient(0, 0, rb.w, rb.h);
      rGrad.addColorStop(0, '#364656');
      rGrad.addColorStop(0.5, armorDark);
      rGrad.addColorStop(1, '#101820');
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#0B1218';
      ctx.lineWidth = 0.7;
      drawRoundRect(ctx, -rb.w / 2, 0, rb.w, rb.h, 1.1);
      ctx.fill();
      ctx.stroke();

      // Amber circuit trace & glowing node on alternating plates
      if (ri === 0 || ri === 2) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, rb.h - 2.2);
        ctx.stroke();
        ctx.fillStyle = accentBright;
        ctx.beginPath();
        ctx.arc(0, rb.h - 2.0, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Specular teal rim highlight along lower curve of teal carapace
    ctx.strokeStyle = bodyHi;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 3.2);
    ctx.quadraticCurveTo(cx - 1, cy + 2.2, cx + 10, cy + 2.4);
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    // Glowing amber lateral flank circuit path
    ctx.strokeStyle = accent;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy + 2.2);
    ctx.lineTo(cx - 6, cy + 2.2);
    ctx.lineTo(cx - 3.5, cy + 0.2);
    ctx.lineTo(cx + 6.5, cy + 0.2);
    ctx.stroke();
    ctx.restore();

    // --- E. ARMORED HEAD, CASQUE HELMET & 6-BLADE CAMERA-APERTURE EYE ---
    ctx.save();
    // Dark slate snout & casque armor core
    var headGrad = ctx.createLinearGradient(cx + 7, cy - 16, cx + 26, cy + 7);
    headGrad.addColorStop(0, bodyHi);
    headGrad.addColorStop(0.45, bodyMain);
    headGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#07141A';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(cx + 7.5, cy - 8.5);
    ctx.lineTo(cx + 10.5, cy - 16.2); // Angular chameleon casque helmet
    ctx.lineTo(cx + 19.5, cy - 11.2);
    ctx.quadraticCurveTo(cx + 26.8, cy - 6.8, cx + 26.2, cy + 1.8);
    ctx.quadraticCurveTo(cx + 25.5, cy + 6.2, cx + 17.5, cy + 6.5);
    ctx.lineTo(cx + 8.5, cy + 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Charcoal brow armor plate on casque & snout tip
    ctx.fillStyle = armorMid;
    ctx.beginPath();
    ctx.moveTo(cx + 10.5, cy - 15.6);
    ctx.lineTo(cx + 18.8, cy - 10.8);
    ctx.lineTo(cx + 24.5, cy - 4.5);
    ctx.lineTo(cx + 21.5, cy - 4.0);
    ctx.lineTo(cx + 16.5, cy - 9.0);
    ctx.lineTo(cx + 10.0, cy - 12.2);
    ctx.closePath();
    ctx.fill();

    // Glowing amber forehead/casque circuit trace + cheek LED dot
    ctx.strokeStyle = accent;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(cx + 11.2, cy - 13.8);
    ctx.lineTo(cx + 17.8, cy - 9.8);
    ctx.lineTo(cx + 23.2, cy - 5.2);
    ctx.stroke();

    // Mouth seam & dark underjaw
    ctx.strokeStyle = '#07141A';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx + 16, cy + 3.8);
    ctx.quadraticCurveTo(cx + 21, cy + 4.4, cx + 25.8, cy + 2.8);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx + 12.2, cy + 3.4, 1.05, 0, Math.PI * 2);
    ctx.fill();

    // 6-BLADE SWIRLING MECHANICAL CAMERA-APERTURE EYE
    var eyeX = cx + 16.8;
    var eyeY = cy - 3.8;
    var eyeR = 6.2;

    // Outer stepped dark metallic lens turret bezel
    ctx.fillStyle = '#0B131A';
    ctx.strokeStyle = armorMid;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner machined teal lens ring
    ctx.strokeStyle = bodyHi;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR - 1.3, 0, Math.PI * 2);
    ctx.stroke();

    if (isSleeping || blink > 0.65) {
      // Closed sleepy mechanical shutter lid
      ctx.fillStyle = armorDark;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, eyeR - 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY + 0.6, eyeR * 0.52, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
    } else {
      var px = eyeX + lookX * 1.15;
      var py = eyeY + lookY * 1.0;
      var irisR = eyeR - 2.0;

      ctx.save();
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, eyeR - 1.7, 0, Math.PI * 2);
      ctx.clip();

      // Glowing amber aperture base
      var irisGrad = ctx.createRadialGradient(px, py, 0.8, px, py, irisR);
      irisGrad.addColorStop(0, accentBright);
      irisGrad.addColorStop(0.55, accent);
      irisGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = irisGrad;
      ctx.shadowColor = accentGlow;
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.arc(px, py, irisR, 0, Math.PI * 2);
      ctx.fill();

      // 6 curved rotating camera-shutter aperture blades
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 0.85;
      var bladeSpin = tick * 0.16;
      for (var bl = 0; bl < 6; bl++) {
        var ba = bladeSpin + (bl * Math.PI) / 3;
        var sx = px + Math.cos(ba) * 1.5;
        var sy = py + Math.sin(ba) * 1.5;
        var ex = px + Math.cos(ba + 0.65) * (irisR + 0.5);
        var ey = py + Math.sin(ba + 0.65) * (irisR + 0.5);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Dark hexagonal/circular optical pupil
      ctx.fillStyle = '#060D12';
      ctx.beginPath();
      ctx.arc(px, py, 1.85, 0, Math.PI * 2);
      ctx.fill();

      // Crisp optical glass lens glint
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px - 1.35, py - 1.35, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- F. SECRET CHRISTMAS SANTA HAT (Dec 1 – Dec 31 ONLY) ---
    if (isChristmas) {
      ctx.save();
      ctx.translate(cx + 12.5, cy - 15.2);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-6.5, 2.2);
      ctx.quadraticCurveTo(0, -10.5, 9.5, -7.2);
      ctx.quadraticCurveTo(4, -2, 5.5, 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      drawRoundRect(ctx, -7.5, 0.5, 14, 3.4, 1.7);
      ctx.fill();
      ctx.fillStyle = '#FFF7E0';
      ctx.beginPath();
      ctx.arc(9.8, -6.8, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- G. HOLOGRAPHIC CYAN CHECKMARK RECEIPT TONGUE ---
    if (tongueProgress > 0.02) {
      var reach = 13.5 * Math.sin(tongueProgress * Math.PI);
      ctx.save();
      ctx.strokeStyle = holoColor;
      ctx.shadowColor = holoColor;
      ctx.shadowBlur = 9;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      // Translucent ribbon beam
      ctx.beginPath();
      ctx.moveTo(cx + 24.5, cy + 3.4);
      ctx.quadraticCurveTo(cx + 26.5 + reach * 0.45, cy + 6.8, cx + 25.5 + reach, cy + 2.5);
      ctx.stroke();

      if (reach > 4.5) {
        var rx = cx + 22 + reach;
        var ry = cy - 3.5;
        ctx.fillStyle = 'rgba(72, 236, 255, 0.24)';
        ctx.strokeStyle = holoColor;
        ctx.lineWidth = 1.15;
        drawRoundRect(ctx, rx, ry, 10.5, 11.5, 1.8);
        ctx.fill();
        ctx.stroke();
        // Micro hologram scan lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(rx + 2, ry + 2.5); ctx.lineTo(rx + 8.5, ry + 2.5);
        ctx.stroke();
        // Crisp white checkmark
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rx + 2.4, ry + 6.6);
        ctx.lineTo(rx + 4.6, ry + 8.8);
        ctx.lineTo(rx + 8.4, ry + 4.4);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // Near legs in front of torso
    drawRoboticSideLeg(cx - 6.5, cy + 7.5, legA, liftA, false);
    drawRoboticSideLeg(cx + 10.5, cy + 7.5, legB, liftB, false);

    // Gentle floating Zzz particles when sleeping
    if (isSleeping) {
      var z1 = (tick * 0.55) % 1;
      var z2 = ((tick * 0.55) + 0.5) % 1;
      ctx.save();
      ctx.fillStyle = accent;
      ctx.font = '800 8px "JetBrains Mono", monospace';
      ctx.globalAlpha = Math.sin(z1 * Math.PI);
      ctx.fillText('z', cx + 22 + z1 * 4, cy - 12 - z1 * 8);
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.globalAlpha = Math.sin(z2 * Math.PI) * 0.85;
      ctx.fillText('Z', cx + 26 + z2 * 4, cy - 16 - z2 * 9);
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // 2. HIGH-DETAIL TOP-DOWN BIRD'S-EYE SPRITE (Actual Page Surface Crawling)
  //    Faithfully matches the "TOP" view in turnaround sheet:
  //    - Dual protruding left/right camera-lens eye turrets
  //    - Glowing amber chevron barcode ridge down the dorsal spine
  //    - 4 splayed 3-toed robotic limbs in alternating diagonal reptile crawl gait
  //    - Trailing coiled QR-matrix tail with sinusoidal S-curve wiggle
  // =========================================================================
  function drawChameleonTopDown(ctx, size, dpr, opts) {
    var tick = opts.tick || 0;
    var walkPhase = opts.walkPhase || 0;
    var isWalking = Boolean(opts.isWalking);
    var isSleeping = Boolean(opts.isSleeping);
    var tongueProgress = opts.tongueProgress || 0;
    var blink = opts.blink || 0;
    var lookX = opts.lookX || 0;
    var accent = opts.accent || '#FF9F1C';
    var accentBright = opts.accentBright || '#FDE68A';
    var accentGlow = opts.accentGlow || 'rgba(255, 159, 28, 0.72)';
    var holoColor = opts.holoColor || '#48ECFF';
    var bodyMain = opts.bodyMain || '#1F7A7D';
    var bodyDark = opts.bodyDark || '#0F2F36';
    var bodyHi = opts.bodyHi || '#5FD8D5';
    var armorDark = opts.armorDark || '#1B2530';
    var armorMid = opts.armorMid || '#2B3947';
    var isChristmas = Boolean(opts.isChristmas);
    var popScale = 1 + (opts.hopY ? Math.abs(opts.hopY) * 0.02 : 0);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    // Oriented facing RIGHT (+X) centered around (39, 39)
    var cx = 39;
    var cy = 39;
    var sway = isWalking ? Math.sin(walkPhase) * 1.45 : Math.sin(tick * 1.1) * 0.25;
    var breath = Math.sin(tick * 1.5) * 0.35;
    var glowScale = isSleeping ? 0.42 : 1.0;

    ctx.translate(cx, cy);
    ctx.scale(popScale, popScale);

    // Soft ambient shadow cast onto the actual page surface
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(2, 2.5, 22, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- A. TRAILING COILED QR TAIL (Rear / -X) ---
    ctx.save();
    var tailWag = isWalking ? Math.sin(walkPhase + 0.9) * 0.22 : Math.sin(tick * 0.8) * 0.06;
    var curlTight = isSleeping ? 0.72 : 1.0;
    var curlSide = isSleeping ? 1 : -1;
    ctx.translate(-14, sway * 0.5);
    ctx.rotate(tailWag + (isSleeping ? 0.45 : 0));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Shadow under tail
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = 7.2;
    ctx.beginPath();
    ctx.moveTo(2, 1.5);
    ctx.bezierCurveTo(-6, 2, -14, 1.5 * curlSide, -17 * curlTight, -3.5 * curlTight * curlSide);
    ctx.stroke();

    // Outer dark charcoal segmented tail
    ctx.strokeStyle = armorDark;
    ctx.lineWidth = 6.8;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.bezierCurveTo(-5, 0.6, -13, 0.2 * curlSide, -16.5 * curlTight, -4.5 * curlTight * curlSide);
    ctx.stroke();

    // Glowing amber QR segments on tail base
    ctx.save();
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 5 * glowScale;
    var topTailSegs = [
      { x: -2.5, y: 0.2, a: 0.05 },
      { x: -7.5, y: 0.2 * curlSide, a: 0.15 * curlSide },
      { x: -12.2, y: -1.0 * curlSide, a: 0.55 * curlSide }
    ];
    for (var ts = 0; ts < topTailSegs.length; ts++) {
      ctx.save();
      ctx.translate(topTailSegs[ts].x, topTailSegs[ts].y);
      ctx.rotate(topTailSegs[ts].a);
      ctx.fillStyle = armorDark;
      ctx.fillRect(-2.2, -3.0, 4.4, 6.0);
      ctx.fillStyle = accent;
      ctx.fillRect(-2.2, -3.0, 0.85, 6.0);
      ctx.fillRect(1.35, -3.0, 0.85, 6.0);
      drawMiniQrPatch(ctx, accentBright, 0.68);
      ctx.restore();
    }

    // Glowing coiled spiral tail tip (top-down coil)
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-14.8 * curlTight, -2.5 * curlTight * curlSide);
    ctx.bezierCurveTo(
      -21.5 * curlTight, -6.5 * curlTight * curlSide,
      -19.0 * curlTight, -13.8 * curlTight * curlSide,
      -12.5 * curlTight, -11.2 * curlTight * curlSide
    );
    ctx.bezierCurveTo(
      -9.2 * curlTight, -9.8 * curlTight * curlSide,
      -10.8 * curlTight, -5.8 * curlTight * curlSide,
      -14.2 * curlTight, -7.2 * curlTight * curlSide
    );
    ctx.stroke();
    ctx.strokeStyle = accentBright;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // --- B. FOUR SPLAYED ROBOTIC LIMBS (Diagonal Alternating Crawl Gait) ---
    var diagA = isWalking ? Math.sin(walkPhase) : 0;           // FL + RR
    var diagB = isWalking ? Math.sin(walkPhase + Math.PI) : 0; // FR + RL
    var tuck = isSleeping ? 0.52 : 1.0;

    function drawTopLeg(hipX, hipY, sideSign, isFront, swing) {
      // sideSign: -1 = left (top in local Y), +1 = right (bottom in local Y)
      ctx.save();
      var baseForward = isFront ? 5.2 : -4.8;
      var reachOut = (isFront ? 13.5 : 13.0) * tuck;
      var stepFwd = isSleeping ? (isFront ? -2 : 2) : (swing * 4.5);

      var elbowX = hipX + (isFront ? 2.2 : -2.2) + stepFwd * 0.45;
      var elbowY = hipY + sideSign * (reachOut * 0.56);
      var footX = hipX + baseForward + stepFwd;
      var footY = hipY + sideSign * reachOut;

      // Subtle limb shadow
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX + 1, hipY + 1.4);
      ctx.lineTo(elbowX + 1, elbowY + 1.4);
      ctx.lineTo(footX + 1, footY + 1.4);
      ctx.stroke();

      // Dark metallic arm chassis
      ctx.strokeStyle = armorDark;
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Glossy teal armored limb plates
      ctx.strokeStyle = bodyMain;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.strokeStyle = bodyHi;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(elbowX, elbowY);
      ctx.stroke();

      // Elbow joint hinge bolt
      ctx.fillStyle = armorMid;
      ctx.strokeStyle = bodyHi;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(elbowX, elbowY, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 3 splayed robotic toes pointing outward/forward
      var toeAngle = Math.atan2(footY - elbowY, footX - elbowX);
      var toeOffsets = [-0.55, 0, 0.55];
      for (var tIdx = 0; tIdx < 3; tIdx++) {
        var ta = toeAngle + toeOffsets[tIdx];
        var tx = footX + Math.cos(ta) * 4.4;
        var ty = footY + Math.sin(ta) * 4.4;
        ctx.strokeStyle = armorDark;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(footX, footY);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = bodyHi;
        ctx.beginPath();
        ctx.arc(tx, ty, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // FL (-Y, front), FR (+Y, front), RL (-Y, rear), RR (+Y, rear)
    drawTopLeg(5.5, -7.2 + sway * 0.25, -1, true, diagA);
    drawTopLeg(5.5, 7.2 + sway * 0.25, 1, true, diagB);
    drawTopLeg(-8.5, -6.4 - sway * 0.25, -1, false, diagB);
    drawTopLeg(-8.5, 6.4 - sway * 0.25, 1, false, diagA);

    // --- C. SCULPTED ARMORED TORSO (TOP-DOWN) ---
    ctx.save();
    ctx.translate(0, sway * 0.2);

    // Base dark charcoal carapace silhouette
    var torsoGrad = ctx.createLinearGradient(0, -11, 0, 11);
    torsoGrad.addColorStop(0, bodyHi);
    torsoGrad.addColorStop(0.22, bodyMain);
    torsoGrad.addColorStop(0.5, armorDark);
    torsoGrad.addColorStop(0.78, bodyMain);
    torsoGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#07141A';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-15.5, 0);
    ctx.bezierCurveTo(-13.5, -9.5 - breath, 2, -11.5 - breath, 11, -7.8);
    ctx.lineTo(11, 7.8);
    ctx.bezierCurveTo(2, 11.5 + breath, -13.5, 9.5 + breath, -15.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Symmetrical left & right segmented dark metallic flank armor panels + amber traces
    for (var side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(1, side);

      // Glossy teal outer rim plate highlight
      ctx.strokeStyle = bodyHi;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-11, 4.5);
      ctx.quadraticCurveTo(-1, 9.2, 8.5, 6.8);
      ctx.stroke();
      ctx.globalAlpha = 1.0;

      // 3 dark metallic side armor plates flanking the spine
      var sidePlates = [-8.5, -3.5, 1.8];
      for (var sp = 0; sp < sidePlates.length; sp++) {
        ctx.fillStyle = armorMid;
        ctx.strokeStyle = '#0A1218';
        ctx.lineWidth = 0.65;
        drawRoundRect(ctx, sidePlates[sp], 3.4, 3.8, 4.4, 1.0);
        ctx.fill();
        ctx.stroke();
      }

      // Fine glowing amber flank circuit trace
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.85 * glowScale;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-9.5, 6.0);
      ctx.lineTo(-4.0, 6.8);
      ctx.lineTo(1.5, 6.2);
      ctx.lineTo(6.5, 5.2);
      ctx.stroke();
      ctx.globalAlpha = 1.0;
      ctx.restore();
    }

    // --- D. GLOWING DORSAL SPINE BARCODE CHEVRON RIDGE (Down Centerline) ---
    ctx.save();
    // Dark central dorsal spine track
    ctx.fillStyle = armorDark;
    drawRoundRect(ctx, -13.5, -3.4, 23.5, 6.8, 3.0);
    ctx.fill();

    // Glowing amber chevron barcode segments pointing forward (+X) just like reference TOP view!
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 6 * glowScale;
    var chevronXs = [-11.0, -7.2, -3.2, 1.0, 5.0];
    var chevronWidths = [1.8, 2.2, 2.6, 2.4, 1.8];
    for (var ci = 0; ci < chevronXs.length; ci++) {
      var chx = chevronXs[ci];
      var cw = chevronWidths[ci];
      var halfSpan = 2.6 + Math.sin(((ci + 0.5) / chevronXs.length) * Math.PI) * 1.4;
      ctx.strokeStyle = (ci % 2 === 0) ? accent : accentBright;
      ctx.lineWidth = cw;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(chx - 1.6, -halfSpan);
      ctx.lineTo(chx + 1.2, 0);
      ctx.lineTo(chx - 1.6, halfSpan);
      ctx.stroke();
    }
    // Dark center spine rail hairline bisecting the chevrons
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#0D161E';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(9.5, 0);
    ctx.stroke();
    ctx.restore();

    // --- E. ARMORED HEAD & DUAL PROTRUDING CAMERA-LENS EYE TURRETS ---
    ctx.save();
    var headShiftX = 11.0;

    // PROTRUDING LEFT & RIGHT EYE TURRETS (defining silhouette from TOP view!)
    for (var eSide = -1; eSide <= 1; eSide += 2) {
      ctx.save();
      ctx.translate(headShiftX + 6.0, eSide * 8.6);
      ctx.rotate(eSide * (0.14 + lookX * 0.08));

      // Cylindrical dark metallic camera barrel
      ctx.fillStyle = armorDark;
      ctx.strokeStyle = bodyHi;
      ctx.lineWidth = 0.9;
      drawRoundRect(ctx, -4.4, -2.5, 8.8, 5.0, 2.0);
      ctx.fill();
      ctx.stroke();

      // Machined middle ring on barrel
      ctx.fillStyle = armorMid;
      ctx.fillRect(-1.5, -2.2, 3.0, 4.4);

      // Glowing amber aperture lens peeking at the outer face of turret
      if (!isSleeping && blink <= 0.65) {
        ctx.fillStyle = accent;
        ctx.shadowColor = accentGlow;
        ctx.shadowBlur = 5 * glowScale;
        ctx.beginPath();
        ctx.ellipse(0.6, eSide * 2.1, 2.6, 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#071016';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.ellipse(0.9, eSide * 2.3, 1.1, 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-1.5, eSide * 2.2);
        ctx.lineTo(2.0, eSide * 2.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Rectangular-tapered metallic head shield
    var topHeadGrad = ctx.createLinearGradient(headShiftX, -9, headShiftX + 15, 9);
    topHeadGrad.addColorStop(0, bodyHi);
    topHeadGrad.addColorStop(0.28, bodyMain);
    topHeadGrad.addColorStop(0.5, armorMid);
    topHeadGrad.addColorStop(0.75, bodyMain);
    topHeadGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = topHeadGrad;
    ctx.strokeStyle = '#07141A';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(headShiftX - 1.5, -7.8);
    ctx.lineTo(headShiftX + 10.5, -7.2);
    ctx.quadraticCurveTo(headShiftX + 15.6, -5.8, headShiftX + 15.8, 0);
    ctx.quadraticCurveTo(headShiftX + 15.6, 5.8, headShiftX + 10.5, 7.2);
    ctx.lineTo(headShiftX - 1.5, 7.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central raised charcoal casque ridge plate
    ctx.fillStyle = armorDark;
    drawRoundRect(ctx, headShiftX + 0.5, -4.4, 13.0, 8.8, 2.6);
    ctx.fill();
    ctx.strokeStyle = '#3B4D5E';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Symmetrical glowing amber forehead circuit traces (matching reference TOP view!)
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 4 * glowScale;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    // Upper-left fork
    ctx.moveTo(headShiftX + 1.8, -1.8);
    ctx.lineTo(headShiftX + 7.2, -1.8);
    ctx.lineTo(headShiftX + 9.4, -3.5);
    ctx.lineTo(headShiftX + 12.6, -3.5);
    // Lower-right fork
    ctx.moveTo(headShiftX + 1.8, 1.8);
    ctx.lineTo(headShiftX + 7.2, 1.8);
    ctx.lineTo(headShiftX + 9.4, 3.5);
    ctx.lineTo(headShiftX + 12.6, 3.5);
    ctx.stroke();

    // Center snout amber node
    ctx.fillStyle = accentBright;
    ctx.beginPath();
    ctx.arc(headShiftX + 12.6, -3.5, 0.85, 0, Math.PI * 2);
    ctx.arc(headShiftX + 12.6, 3.5, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- F. TOP-DOWN SANTA HAT (Dec 1 – Dec 31 ONLY) ---
    if (isChristmas) {
      ctx.save();
      ctx.translate(headShiftX + 5.5, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.2, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(-1.2, 0, 4.4, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-2, -3.5);
      ctx.quadraticCurveTo(-9, -4.5, -11, 1.5);
      ctx.quadraticCurveTo(-6, 4.5, -2, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFF7E0';
      ctx.beginPath();
      ctx.arc(-11.2, 1.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- G. FORWARD HOLOGRAPHIC CHECKMARK RECEIPT TONGUE ---
    if (tongueProgress > 0.02) {
      var reach = 12.5 * Math.sin(tongueProgress * Math.PI);
      ctx.save();
      ctx.strokeStyle = holoColor;
      ctx.shadowColor = holoColor;
      ctx.shadowBlur = 9;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(headShiftX + 15.2, 0);
      ctx.lineTo(headShiftX + 15.2 + reach, 0);
      ctx.stroke();

      if (reach > 4.0) {
        var hx = headShiftX + 12.5 + reach;
        ctx.fillStyle = 'rgba(72, 236, 255, 0.25)';
        ctx.strokeStyle = holoColor;
        ctx.lineWidth = 1.15;
        drawRoundRect(ctx, hx, -5.5, 10.5, 11.0, 1.8);
        ctx.fill();
        ctx.stroke();
        // Forward-pointing glowing checkmark
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(hx + 2.5, -0.2);
        ctx.lineTo(hx + 4.8, 2.2);
        ctx.lineTo(hx + 8.4, -2.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore(); // end head
    ctx.restore(); // end torso

    // Floating Zzz particles when sleeping on the page (upright counter-rotated cleanly in canvas)
    if (isSleeping) {
      var z1 = (tick * 0.55) % 1;
      ctx.save();
      ctx.fillStyle = accent;
      ctx.font = '800 9px "JetBrains Mono", monospace';
      ctx.globalAlpha = Math.sin(z1 * Math.PI);
      ctx.fillText('z', 14 + z1 * 5, -14 - z1 * 5);
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // 3. FREE-ROAMING AUTONOMOUS CHAMELEON CONTROLLER (EDGE + TOP-DOWN PAGE)
  // =========================================================================
  var ChameleonMascot = {
    mode: 'roaming', // 'roaming' | 'docked' | 'off'
    initialized: false,
    overlayEl: null,
    actorEl: null,
    canvasEl: null,
    ctx: null,
    bubbleEl: null,
    bubbleTimer: null,
    animFrame: null,
    lastTs: 0,
    isHidden: false,
    isModalDodging: false,
    isChristmas: false,
    activeTheme: 'theme-light',
    compliance: { isCompliant: true, distanceMm: 59.4 },

    // Surface & Motion State Machine
    surface: 'edge',     // 'edge' (Side Profile) | 'page' (Top-Down Crawl!)
    state: 'perch',      // 'patrol' | 'perch' | 'page_crawl' | 'page_perch' | 'sleep' | 'celebrate' | 'drag'
    edge: 'bottom',      // 'bottom' | 'right' | 'left' | 'top'
    x: 120,
    y: 0,
    facing: -1,          // 1 or -1 along edge
    angle: -Math.PI / 2, // radians heading when crawling top-down on the page (0 = right)
    targetX: 200,
    targetY: 360,
    exitingToEdge: null, // target edge name when crawling back from page to an edge
    pageTripsCount: 0,
    speed: 35,           // px/sec on edge
    pageSpeed: 33,       // px/sec crawling on page
    stateTimer: 2.2,
    idleSeconds: 0,
    walkPhase: 0,
    tick: 0,
    tongueTimer: 0,
    blink: 0,
    nextBlink: 0,
    hopPhase: 0,
    lookX: 0,
    lookY: 0,
    targetLookX: 0,
    targetLookY: 0,
    tipIndex: 0,

    drag: {
      active: false,
      moved: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      origX: 0,
      origY: 0
    },

    init: function() {
      if (this.initialized || typeof document === 'undefined') return;
      this.initialized = true;

      try {
        var saved = localStorage.getItem(STORAGE_MODE_KEY);
        if (saved === 'roaming' || saved === 'docked' || saved === 'off') {
          this.mode = saved;
        } else {
          this.mode = 'roaming';
        }
      } catch (e) {
        this.mode = 'roaming';
      }

      this.buildDom();
      this.bindEvents();
      this.snapToInitialPerch();
      this.applyModeVisibility();
      this.nextBlink = Date.now() + 2600;
      this.startLoop();
    },

    buildDom: function() {
      var existing = document.getElementById('chameleon-roamer-layer');
      if (existing) existing.remove();

      var layer = document.createElement('div');
      layer.id = 'chameleon-roamer-layer';
      layer.setAttribute('aria-hidden', 'false');

      var actor = document.createElement('div');
      actor.id = 'chameleon-roamer-actor';
      actor.setAttribute('role', 'button');
      actor.setAttribute('tabindex', '0');
      actor.setAttribute('aria-label', 'Chroma DualMark Chameleon Mascot — Tap for status or drag anywhere on page or edge');
      actor.title = 'Tap Chroma for live status, or drag onto the page or any screen edge';

      var canvas = document.createElement('canvas');
      canvas.id = 'canvas-chameleon-roamer';
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(CANVAS_SIZE * dpr);
      canvas.height = Math.round(CANVAS_SIZE * dpr);
      canvas.style.width = CANVAS_SIZE + 'px';
      canvas.style.height = CANVAS_SIZE + 'px';
      actor.appendChild(canvas);

      var bubble = document.createElement('div');
      bubble.id = 'chameleon-speech-bubble';
      bubble.setAttribute('role', 'status');
      bubble.setAttribute('aria-live', 'polite');

      layer.appendChild(actor);
      layer.appendChild(bubble);
      document.body.appendChild(layer);

      this.overlayEl = layer;
      this.actorEl = actor;
      this.canvasEl = canvas;
      this.ctx = canvas.getContext('2d');
      this.bubbleEl = bubble;
    },

    getSafeBounds: function() {
      var vw = window.innerWidth || 412;
      var vh = window.innerHeight || 720;
      var header = document.querySelector('.app-header');
      var nav = document.getElementById('bottom-nav');
      var topRim = header ? Math.max(48, Math.round(header.getBoundingClientRect().bottom)) : 56;
      var bottomRim = nav ? Math.min(vh - 48, Math.round(nav.getBoundingClientRect().top)) : (vh - 60);
      return {
        vw: vw,
        vh: vh,
        topRim: topRim,
        bottomRim: bottomRim,
        minX: 40,
        maxX: Math.max(44, vw - 40),
        minY: topRim + 42,
        maxY: Math.max(topRim + 46, bottomRim - 42),
        pageMinX: 44,
        pageMaxX: Math.max(50, vw - 44),
        pageMinY: topRim + 44,
        pageMaxY: Math.max(topRim + 54, bottomRim - 44)
      };
    },

    // Keep-out rectangles so Chroma never sits on top of the active camera viewfinder
    getKeepOutRects: function() {
      var rects = [];
      var scannerTab = document.getElementById('tab-scanner');
      if (scannerTab && scannerTab.classList.contains('active')) {
        var wrap = scannerTab.querySelector('.video-scanner-wrap');
        if (wrap) {
          var r = wrap.getBoundingClientRect();
          if (r.width > 40 && r.height > 40) {
            rects.push({
              left: r.left - 24,
              right: r.right + 24,
              top: r.top - 24,
              bottom: r.bottom + 24
            });
          }
        }
      }
      return rects;
    },

    isPointInKeepOut: function(px, py) {
      var rects = this.getKeepOutRects();
      for (var i = 0; i < rects.length; i++) {
        var r = rects[i];
        if (px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) {
          return true;
        }
      }
      return false;
    },

    pickSafePageWaypoint: function() {
      var b = this.getSafeBounds();
      for (var attempt = 0; attempt < 18; attempt++) {
        var candX = b.pageMinX + Math.random() * Math.max(10, b.pageMaxX - b.pageMinX);
        var candY = b.pageMinY + Math.random() * Math.max(10, b.pageMaxY - b.pageMinY);
        var dist = Math.hypot(candX - this.x, candY - this.y);
        if (dist > 65 && !this.isPointInKeepOut(candX, candY)) {
          return { x: candX, y: candY };
        }
      }
      // Fallback: lower portion of page safely below viewfinder
      return {
        x: b.pageMinX + Math.random() * Math.max(10, b.pageMaxX - b.pageMinX),
        y: Math.min(b.pageMaxY, Math.max(b.pageMinY, b.bottomRim - 78))
      };
    },

    enterPageCrawl: function(destX, destY) {
      var b = this.getSafeBounds();
      var wp = (typeof destX === 'number' && typeof destY === 'number')
        ? { x: Math.max(b.pageMinX, Math.min(b.pageMaxX, destX)), y: Math.max(b.pageMinY, Math.min(b.pageMaxY, destY)) }
        : this.pickSafePageWaypoint();

      // Nudge slightly onto the page interior from the current edge
      if (this.surface === 'edge') {
        if (this.edge === 'bottom') this.y = Math.min(this.y, b.bottomRim - 26);
        else if (this.edge === 'top') this.y = Math.max(this.y, b.topRim + 26);
        else if (this.edge === 'left') this.x = Math.max(this.x, 34);
        else if (this.edge === 'right') this.x = Math.min(this.x, b.vw - 34);
      }

      this.surface = 'page';
      this.exitingToEdge = null;
      this.targetX = wp.x;
      this.targetY = wp.y;
      this.angle = Math.atan2(wp.y - this.y, wp.x - this.x);
      this.state = 'page_crawl';
      this.stateTimer = 8.0;
      this.pageTripsCount = 1;
      this.positionActorDom();
    },

    beginExitToEdge: function(preferredEdge) {
      var b = this.getSafeBounds();
      var choices = [
        { edge: 'bottom', x: Math.max(b.minX, Math.min(b.maxX, this.x)), y: b.bottomRim - 18, d: Math.abs(b.bottomRim - this.y) },
        { edge: 'left', x: 24, y: Math.max(b.minY, Math.min(b.maxY, this.y)), d: Math.abs(this.x - 16) },
        { edge: 'right', x: b.vw - 24, y: Math.max(b.minY, Math.min(b.maxY, this.y)), d: Math.abs(b.vw - 16 - this.x) }
      ];
      var chosen = choices[0];
      if (preferredEdge) {
        for (var i = 0; i < choices.length; i++) {
          if (choices[i].edge === preferredEdge) { chosen = choices[i]; break; }
        }
      } else {
        choices.sort(function(a, c) { return a.d - c.d; });
        chosen = Math.random() < 0.7 ? choices[0] : choices[Math.floor(Math.random() * choices.length)];
      }
      this.surface = 'page';
      this.exitingToEdge = chosen.edge;
      this.targetX = chosen.x;
      this.targetY = chosen.y;
      this.state = 'page_crawl';
      this.stateTimer = 9.0;
    },

    landOnEdge: function(edgeName) {
      var b = this.getSafeBounds();
      this.surface = 'edge';
      this.exitingToEdge = null;
      this.edge = edgeName || 'bottom';
      if (this.edge === 'bottom') {
        this.y = b.bottomRim;
        this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
        this.facing = this.x > b.vw / 2 ? -1 : 1;
      } else if (this.edge === 'top') {
        this.y = b.topRim;
        this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
        this.facing = this.x > b.vw / 2 ? -1 : 1;
      } else if (this.edge === 'left') {
        this.x = 14;
        this.y = Math.max(b.minY, Math.min(b.maxY, this.y));
        this.facing = this.y > (b.topRim + b.bottomRim) / 2 ? -1 : 1;
      } else {
        this.edge = 'right';
        this.x = b.vw - 14;
        this.y = Math.max(b.minY, Math.min(b.maxY, this.y));
        this.facing = this.y > (b.topRim + b.bottomRim) / 2 ? -1 : 1;
      }
      this.state = 'perch';
      this.stateTimer = 2.0 + Math.random() * 2.2;
      this.positionActorDom();
    },

    snapToInitialPerch: function() {
      var b = this.getSafeBounds();
      this.surface = 'edge';
      this.edge = 'bottom';
      this.x = Math.max(b.minX, b.vw - 74);
      this.y = b.bottomRim;
      this.facing = -1;
      this.state = 'perch';
      this.stateTimer = 2.4;
      this.positionActorDom();
    },

    getThemePalette: function() {
      if (this.isChristmas) {
        return {
          accent: '#F5C25B',
          accentBright: '#FEF3C7',
          accentGlow: 'rgba(245, 194, 91, 0.78)',
          holoColor: '#6EE7B7',
          bodyMain: '#18645B',
          bodyDark: '#0A2C27',
          bodyHi: '#56DEC9',
          armorDark: '#162420',
          armorMid: '#243B34'
        };
      }
      if (!this.compliance.isCompliant) {
        return {
          accent: '#EF4444',
          accentBright: '#FECACA',
          accentGlow: 'rgba(239, 68, 68, 0.78)',
          holoColor: '#FCA5A5',
          bodyMain: '#1F6A73',
          bodyDark: '#0D2F36',
          bodyHi: '#54C5CE',
          armorDark: '#1F232C',
          armorMid: '#313845'
        };
      }
      if (this.activeTheme === 'theme-mascot-cyber') {
        return {
          accent: '#00F0FF',
          accentBright: '#CFFAFE',
          accentGlow: 'rgba(0, 240, 255, 0.75)',
          holoColor: '#38BDF8',
          bodyMain: '#185F75',
          bodyDark: '#092634',
          bodyHi: '#62E0F2',
          armorDark: '#13202D',
          armorMid: '#23384C'
        };
      }
      if (this.activeTheme === 'theme-light' || this.activeTheme === 'theme-outdoor') {
        return {
          accent: '#F59E0B',
          accentBright: '#FEF08A',
          accentGlow: 'rgba(245, 158, 11, 0.65)',
          holoColor: '#0EA5E9',
          bodyMain: '#1C6E73',
          bodyDark: '#0E3138',
          bodyHi: '#4ECAC8',
          armorDark: '#1D2834',
          armorMid: '#304050'
        };
      }
      return {
        accent: '#FF9F1C',
        accentBright: '#FDE68A',
        accentGlow: 'rgba(255, 159, 28, 0.75)',
        holoColor: '#48ECFF',
        bodyMain: '#1F7A7D',
        bodyDark: '#0F2F36',
        bodyHi: '#5FD8D5',
        armorDark: '#1B2530',
        armorMid: '#2B3947'
      };
    },

    bindEvents: function() {
      var self = this;
      var actor = this.actorEl;
      if (!actor) return;

      actor.addEventListener('pointerdown', function(e) {
        if (self.mode !== 'roaming') return;
        e.stopPropagation();
        self.idleSeconds = 0;
        self.drag.active = true;
        self.drag.moved = false;
        self.drag.pointerId = e.pointerId;
        self.drag.startX = e.clientX;
        self.drag.startY = e.clientY;
        self.drag.origX = self.x;
        self.drag.origY = self.y;
        try { actor.setPointerCapture(e.pointerId); } catch (err) {}
      });

      actor.addEventListener('pointermove', function(e) {
        if (!self.drag.active || e.pointerId !== self.drag.pointerId) return;
        var dx = e.clientX - self.drag.startX;
        var dy = e.clientY - self.drag.startY;
        if (!self.drag.moved && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
          self.drag.moved = true;
          self.state = 'drag';
          self.hideBubble();
        }
        if (self.drag.moved) {
          var b = self.getSafeBounds();
          self.x = Math.max(24, Math.min(b.vw - 24, self.drag.origX + dx));
          self.y = Math.max(b.topRim + 18, Math.min(b.bottomRim, self.drag.origY + dy));
          self.positionActorDom();
        }
      });

      function endPointer(e) {
        if (!self.drag.active) return;
        var wasMoved = self.drag.moved;
        self.drag.active = false;
        self.drag.moved = false;
        try { actor.releasePointerCapture(e.pointerId); } catch (err) {}
        if (wasMoved) {
          self.dropAtCurrentPosition();
          if (window.DualMarkAudio) window.DualMarkAudio.click();
        } else {
          self.onTap();
        }
      }

      actor.addEventListener('pointerup', endPointer);
      actor.addEventListener('pointercancel', endPointer);
      actor.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          self.onTap();
        }
      });

      window.addEventListener('pointermove', function(e) {
        if (self.mode !== 'roaming' || self.isHidden) return;
        var dx = e.clientX - self.x;
        var dy = e.clientY - self.y;
        self.targetLookX = Math.max(-1, Math.min(1, dx / 220)) * (self.surface === 'edge' ? self.facing : 1);
        self.targetLookY = Math.max(-1, Math.min(1, dy / 220));
      }, { passive: true });

      window.addEventListener('pointerdown', function() {
        self.idleSeconds = 0;
        if (self.state === 'sleep') {
          self.state = (self.surface === 'page') ? 'page_perch' : 'perch';
          self.stateTimer = 2.0;
        }
      }, { passive: true });

      window.addEventListener('resize', function() {
        self.clampToBounds();
        self.positionActorDom();
      }, { passive: true });

      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', function() {
          self.checkAutoDodge();
        }, { passive: true });
      }

      document.addEventListener('visibilitychange', function() {
        self.isHidden = Boolean(document.hidden);
        if (!self.isHidden && self.mode === 'roaming' && !self.animFrame) {
          self.lastTs = performance.now();
          self.startLoop();
        }
      });
    },

    // Drop near edge -> side profile on edge; drop onto page interior -> top-down on page!
    dropAtCurrentPosition: function() {
      var b = this.getSafeBounds();
      var dBottom = Math.abs(this.y - b.bottomRim);
      var dTop = Math.abs(this.y - b.topRim);
      var dLeft = Math.abs(this.x - 16);
      var dRight = Math.abs(this.x - (b.vw - 16));
      var minD = Math.min(dBottom, dTop, dLeft, dRight);

      if (minD <= 34 || this.isPointInKeepOut(this.x, this.y)) {
        if (minD === dBottom) this.landOnEdge('bottom');
        else if (minD === dLeft) this.landOnEdge('left');
        else if (minD === dRight) this.landOnEdge('right');
        else this.landOnEdge('top');
      } else {
        this.surface = 'page';
        this.exitingToEdge = null;
        this.state = 'page_perch';
        this.stateTimer = 1.8 + Math.random() * 1.8;
        this.positionActorDom();
      }
    },

    clampToBounds: function() {
      var b = this.getSafeBounds();
      if (this.surface === 'page') {
        this.x = Math.max(b.pageMinX, Math.min(b.pageMaxX, this.x));
        this.y = Math.max(b.pageMinY, Math.min(b.pageMaxY, this.y));
        if (this.isPointInKeepOut(this.x, this.y)) {
          this.enterPageCrawl();
        }
        return;
      }
      if (this.edge === 'bottom') {
        this.y = b.bottomRim;
        this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
      } else if (this.edge === 'top') {
        this.y = b.topRim;
        this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
      } else if (this.edge === 'left') {
        this.x = 14;
        this.y = Math.max(b.minY, Math.min(b.maxY, this.y));
      } else if (this.edge === 'right') {
        this.x = b.vw - 14;
        this.y = Math.max(b.minY, Math.min(b.maxY, this.y));
      }
    },

    checkAutoDodge: function() {
      if (!this.overlayEl) return;
      var modalOpen = false;
      var overlays = document.querySelectorAll('.modal-overlay');
      for (var i = 0; i < overlays.length; i++) {
        var st = overlays[i].style.display;
        if (st && st !== 'none') {
          modalOpen = true;
          break;
        }
      }
      var tourOverlay = document.getElementById('dualmark-tour-overlay');
      if (tourOverlay && tourOverlay.style.display !== 'none') {
        modalOpen = true;
      }
      var keyboardOpen = window.visualViewport && (window.innerHeight - window.visualViewport.height > 150);
      var shouldDodge = Boolean(modalOpen || keyboardOpen);
      if (shouldDodge !== this.isModalDodging) {
        this.isModalDodging = shouldDodge;
        this.overlayEl.classList.toggle('chameleon-dodged', shouldDodge);
        if (shouldDodge) this.hideBubble();
      }

      // If on the page and active tab changed so Chroma is inside the camera viewfinder, steer out cleanly
      if (!shouldDodge && this.surface === 'page' && this.state !== 'drag' && this.isPointInKeepOut(this.x, this.y)) {
        var wp = this.pickSafePageWaypoint();
        this.targetX = wp.x;
        this.targetY = wp.y;
        this.state = 'page_crawl';
        this.stateTimer = 6.0;
      }
    },

    onTap: function() {
      this.idleSeconds = 0;
      this.state = 'celebrate';
      this.stateTimer = 1.65;
      this.tongueTimer = 1.0;
      this.hopPhase = 1.0;

      if (window.DualMarkAudio && typeof window.DualMarkAudio.successChime === 'function') {
        window.DualMarkAudio.successChime();
      }
      if (window.DualMarkBridge && typeof window.DualMarkBridge.vibrate === 'function') {
        try { window.DualMarkBridge.vibrate(25); } catch (e) {}
      }
      if (window.DualMarkLiveBackground && typeof window.DualMarkLiveBackground.createRipple === 'function') {
        window.DualMarkLiveBackground.createRipple(this.x, this.y, 120);
      }

      var msg = this.getContextualMessage();
      this.showBubble(msg, 3400);
    },

    getContextualMessage: function() {
      var mm = Number(this.compliance.distanceMm || 59.4).toFixed(1);
      var activePane = document.querySelector('.tab-pane.active');
      var tabId = activePane ? activePane.id : 'tab-scanner';
      var tips = [];

      if (this.isChristmas) {
        tips.push('🎄 Happy Holidays! ' + mm + 'mm Sunrise 2027 ready.');
      }
      if (tabId === 'tab-scanner') {
        var fmtCount = (window.scannerStudio && typeof window.scannerStudio.getSupportedFormats === 'function')
          ? window.scannerStudio.getSupportedFormats().length
          : 13;
        tips.push('📷 Auto-Scan armed for all ' + fmtCount + ' 1D & 2D barcode formats!');
      }
      if (!this.compliance.isCompliant) {
        tips.push('⚠ Clearance ' + mm + 'mm (<50mm) — tap 50mm tab to snap!');
      } else {
        tips.push('✓ ' + mm + 'mm Verified — GS1 Sunrise 2027 clear!');
      }
      tips.push('🦎 Chroma: Drag me onto the page or any screen edge!');
      tips.push('⚡ 1-Tap Master Bundle exports PDF/X-4 + SVG + ZPL.');
      tips.push('🔒 100% air-gapped — zero data leaves your device.');
      var chosen = tips[this.tipIndex % tips.length];
      this.tipIndex++;
      return chosen;
    },

    celebrate: function(customMsg) {
      if (this.mode !== 'roaming') return;
      this.idleSeconds = 0;
      this.state = 'celebrate';
      this.stateTimer = 1.5;
      this.tongueTimer = 1.0;
      this.hopPhase = 1.0;
      if (customMsg) {
        this.showBubble(customMsg, 2600);
      }
    },

    showBubble: function(text, duration) {
      if (!this.bubbleEl || this.mode !== 'roaming' || this.isModalDodging) return;
      this.bubbleEl.textContent = text;
      this.bubbleEl.classList.add('visible');
      this.positionBubble();
      var self = this;
      if (this.bubbleTimer) clearTimeout(this.bubbleTimer);
      this.bubbleTimer = setTimeout(function() {
        self.hideBubble();
      }, duration || 3000);
    },

    hideBubble: function() {
      if (this.bubbleTimer) {
        clearTimeout(this.bubbleTimer);
        this.bubbleTimer = null;
      }
      if (this.bubbleEl) {
        this.bubbleEl.classList.remove('visible');
      }
    },

    positionBubble: function() {
      if (!this.bubbleEl) return;
      var b = this.getSafeBounds();
      var bw = Math.min(234, b.vw - 24);
      var bx = Math.max(12, Math.min(b.vw - bw - 12, this.x - bw / 2));
      var preferBelow = (this.surface === 'edge' && this.edge === 'top') || (this.y < b.topRim + 95);
      var by = preferBelow ? (this.y + 42) : Math.max(b.topRim + 8, this.y - 80);
      this.bubbleEl.style.left = Math.round(bx) + 'px';
      this.bubbleEl.style.top = Math.round(by) + 'px';
      this.bubbleEl.style.maxWidth = bw + 'px';
    },

    positionActorDom: function() {
      if (!this.actorEl) return;
      var rot = 0;
      var scaleX = 1;
      var offsetX = -CANVAS_SIZE / 2;
      var offsetY = -CANVAS_SIZE / 2;

      if (this.state === 'drag') {
        rot = this.surface === 'page' ? (this.angle * 180 / Math.PI) : 0;
        scaleX = this.surface === 'page' ? 1 : this.facing;
      } else if (this.surface === 'page') {
        // Top-down crawling: smoothly rotate around center toward heading angle
        rot = (this.angle * 180) / Math.PI;
        scaleX = 1;
        offsetX = -CANVAS_SIZE / 2;
        offsetY = -CANVAS_SIZE / 2;
      } else {
        // Side-profile walking along screen edges (footBaseY = 65.5 -> 12.5px from canvas bottom)
        scaleX = this.facing;
        if (this.edge === 'bottom') {
          rot = 0;
          offsetY = -66;
        } else if (this.edge === 'top') {
          rot = 180;
          scaleX = -this.facing;
          offsetY = -12;
        } else if (this.edge === 'left') {
          rot = 90;
          offsetX = -12;
          offsetY = -CANVAS_SIZE / 2;
        } else if (this.edge === 'right') {
          rot = -90;
          offsetX = -(CANVAS_SIZE - 12);
          offsetY = -CANVAS_SIZE / 2;
        }
      }

      this.actorEl.style.transform =
        'translate3d(' + Math.round(this.x + offsetX) + 'px, ' + Math.round(this.y + offsetY) + 'px, 0) ' +
        'rotate(' + rot.toFixed(1) + 'deg) scaleX(' + scaleX + ')';

      if (this.bubbleEl && this.bubbleEl.classList.contains('visible')) {
        this.positionBubble();
      }
    },

    updateBehavior: function(dt) {
      this.tick += dt * 2.5;
      this.idleSeconds += dt;
      this.lookX += (this.targetLookX - this.lookX) * Math.min(1, dt * 8);
      this.lookY += (this.targetLookY - this.lookY) * Math.min(1, dt * 8);

      // Natural blinking
      var now = Date.now();
      if (now > this.nextBlink) {
        this.blink = 1.0;
        this.nextBlink = now + 2600 + Math.random() * 3200;
      }
      if (this.blink > 0) {
        this.blink = Math.max(0, this.blink - dt * 5.5);
      }

      if (this.tongueTimer > 0) {
        this.tongueTimer = Math.max(0, this.tongueTimer - dt * 1.4);
      }
      if (this.hopPhase > 0) {
        this.hopPhase = Math.max(0, this.hopPhase - dt * 2.4);
      }

      if (this.state === 'drag') return;

      this.stateTimer -= dt;
      var b = this.getSafeBounds();

      // Celebrate finishes back onto current surface (edge or page)
      if (this.state === 'celebrate') {
        if (this.stateTimer <= 0) {
          this.state = (this.surface === 'page') ? 'page_perch' : 'perch';
          this.stateTimer = 1.8 + Math.random() * 2.0;
        }
        return;
      }

      // Sleep preserves both edge & page curled-up sleep behavior!
      if (this.state === 'sleep') {
        if (this.stateTimer <= 0 && Math.random() < 0.025) {
          if (this.surface === 'page') {
            var wakeWp = this.pickSafePageWaypoint();
            this.targetX = wakeWp.x;
            this.targetY = wakeWp.y;
            this.state = 'page_crawl';
            this.stateTimer = 7.0;
          } else {
            this.state = 'patrol';
            this.stateTimer = 4 + Math.random() * 4;
          }
        }
        return;
      }

      // --- TOP-DOWN PAGE SURFACE STATES ---
      if (this.surface === 'page') {
        if (this.state === 'page_perch') {
          if (this.idleSeconds > 20) {
            this.state = 'sleep';
            this.stateTimer = 10;
            return;
          }
          if (this.stateTimer <= 0) {
            if (this.pageTripsCount >= 3 || (this.pageTripsCount >= 2 && Math.random() < 0.55)) {
              this.beginExitToEdge();
            } else {
              var nextWp = this.pickSafePageWaypoint();
              this.targetX = nextWp.x;
              this.targetY = nextWp.y;
              this.pageTripsCount++;
              this.state = 'page_crawl';
              this.stateTimer = 8.5;
            }
          }
          return;
        }

        if (this.state === 'page_crawl') {
          var dx = this.targetX - this.x;
          var dy = this.targetY - this.y;
          var dist = Math.hypot(dx, dy);

          if (dist < 10 || this.stateTimer <= 0) {
            if (this.exitingToEdge) {
              this.landOnEdge(this.exitingToEdge);
            } else {
              this.state = 'page_perch';
              this.stateTimer = 2.0 + Math.random() * 2.6;
            }
            return;
          }

          var desiredAngle = Math.atan2(dy, dx);
          this.angle = lerpAngle(this.angle, desiredAngle, Math.min(1, dt * 5.2));
          var stepP = Math.min(dist, this.pageSpeed * dt);
          var nx = this.x + Math.cos(this.angle) * stepP;
          var ny = this.y + Math.sin(this.angle) * stepP;

          // Keep-out steering around live camera viewfinder
          if (!this.exitingToEdge && this.isPointInKeepOut(nx, ny)) {
            var altWp = this.pickSafePageWaypoint();
            this.targetX = altWp.x;
            this.targetY = altWp.y;
            this.stateTimer = 7.0;
          } else {
            this.x = Math.max(20, Math.min(b.vw - 20, nx));
            this.y = Math.max(b.topRim + 16, Math.min(b.bottomRim - 14, ny));
          }

          this.walkPhase += dt * 7.6;
          return;
        }
      }

      // --- SIDE-PROFILE SCREEN EDGE STATES ---
      if (this.state === 'perch') {
        if (this.idleSeconds > 20) {
          this.state = 'sleep';
          this.stateTimer = 10;
          return;
        }
        if (this.stateTimer <= 0) {
          // Periodically venture right onto the actual page in top-down view!
          if (Math.random() < 0.48) {
            this.enterPageCrawl();
          } else {
            this.state = 'patrol';
            this.stateTimer = 3.2 + Math.random() * 4.0;
            if (Math.random() < 0.35) this.facing = -this.facing;
          }
        }
        return;
      }

      if (this.state === 'patrol') {
        var step = this.speed * dt;
        this.walkPhase += dt * 7.2;

        if (this.edge === 'bottom') {
          this.y = b.bottomRim;
          this.x += this.facing * step;
          if (this.x >= b.maxX) {
            this.x = b.maxX;
            if (Math.random() < 0.55) {
              this.edge = 'right';
              this.x = b.vw - 14;
              this.y = b.maxY;
              this.facing = -1;
            } else {
              this.facing = -1;
            }
          } else if (this.x <= b.minX) {
            this.x = b.minX;
            if (Math.random() < 0.55) {
              this.edge = 'left';
              this.x = 14;
              this.y = b.maxY;
              this.facing = -1;
            } else {
              this.facing = 1;
            }
          }
        } else if (this.edge === 'right') {
          this.x = b.vw - 14;
          this.y += this.facing * step * 0.85;
          if (this.y <= b.minY) {
            this.y = b.minY;
            if (Math.random() < 0.35) {
              this.edge = 'top';
              this.y = b.topRim;
              this.x = b.maxX;
              this.facing = -1;
            } else {
              this.facing = 1;
            }
          } else if (this.y >= b.maxY) {
            this.edge = 'bottom';
            this.y = b.bottomRim;
            this.x = b.maxX;
            this.facing = -1;
          }
        } else if (this.edge === 'left') {
          this.x = 14;
          this.y += this.facing * step * 0.85;
          if (this.y <= b.minY) {
            this.y = b.minY;
            if (Math.random() < 0.35) {
              this.edge = 'top';
              this.y = b.topRim;
              this.x = b.minX;
              this.facing = 1;
            } else {
              this.facing = 1;
            }
          } else if (this.y >= b.maxY) {
            this.edge = 'bottom';
            this.y = b.bottomRim;
            this.x = b.minX;
            this.facing = 1;
          }
        } else if (this.edge === 'top') {
          this.y = b.topRim;
          this.x += this.facing * step * 0.9;
          if (this.x <= b.minX) {
            this.edge = 'left';
            this.x = 14;
            this.y = b.minY;
            this.facing = 1;
          } else if (this.x >= b.maxX) {
            this.edge = 'right';
            this.x = b.vw - 14;
            this.y = b.minY;
            this.facing = 1;
          }
        }

        if (this.stateTimer <= 0) {
          // After patrolling an edge, either pause or crawl right onto the page!
          if (Math.random() < 0.5) {
            this.enterPageCrawl();
          } else {
            this.state = 'perch';
            this.stateTimer = 2.0 + Math.random() * 2.8;
          }
        }
      }
    },

    renderFrame: function() {
      if (!this.ctx || !this.canvasEl) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var pal = this.getThemePalette();
      var renderOpts = {
        tick: this.tick,
        walkPhase: this.walkPhase,
        isWalking: this.state === 'patrol' || this.state === 'page_crawl',
        isSleeping: this.state === 'sleep',
        tongueProgress: this.tongueTimer,
        blink: this.blink,
        lookX: this.lookX,
        lookY: this.lookY,
        hopY: this.hopPhase > 0 ? -Math.sin(this.hopPhase * Math.PI) * 6.5 : 0,
        accent: pal.accent,
        accentBright: pal.accentBright,
        accentGlow: pal.accentGlow,
        holoColor: pal.holoColor,
        bodyMain: pal.bodyMain,
        bodyDark: pal.bodyDark,
        bodyHi: pal.bodyHi,
        armorDark: pal.armorDark,
        armorMid: pal.armorMid,
        isChristmas: this.isChristmas
      };

      if (this.surface === 'page') {
        drawChameleonTopDown(this.ctx, CANVAS_SIZE, dpr, renderOpts);
      } else {
        drawChameleonSide(this.ctx, CANVAS_SIZE, dpr, renderOpts);
      }
    },

    startLoop: function() {
      var self = this;
      if (this.animFrame) cancelAnimationFrame(this.animFrame);
      this.lastTs = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      var frameCounter = 0;

      function loop(now) {
        if (self.isHidden || self.mode !== 'roaming') {
          self.animFrame = null;
          return;
        }
        var dt = Math.min(0.08, Math.max(0.004, (now - self.lastTs) / 1000));
        self.lastTs = now;
        frameCounter++;

        if (frameCounter % 15 === 0) {
          self.checkAutoDodge();
        }

        if (self.state === 'sleep' && frameCounter % 6 !== 0) {
          self.animFrame = requestAnimationFrame(loop);
          return;
        }

        if (!self.isModalDodging) {
          self.updateBehavior(dt);
          self.positionActorDom();
          self.renderFrame();
        }
        self.animFrame = requestAnimationFrame(loop);
      }

      if (typeof requestAnimationFrame !== 'undefined' && this.mode === 'roaming' && !this.isHidden) {
        this.animFrame = requestAnimationFrame(loop);
      }
    },

    // Public helpers for testing / tab integration
    crawlOnPage: function(x, y) {
      this.idleSeconds = 0;
      if (typeof x === 'number' && typeof y === 'number') {
        this.surface = 'page';
        this.x = x;
        this.y = y;
        var wp = this.pickSafePageWaypoint();
        this.targetX = wp.x;
        this.targetY = wp.y;
        this.angle = Math.atan2(wp.y - y, wp.x - x);
        this.state = 'page_crawl';
        this.stateTimer = 6.0;
        this.positionActorDom();
        this.renderFrame();
      } else {
        this.enterPageCrawl();
        this.renderFrame();
      }
    },

    returnToEdge: function(edgeName) {
      this.landOnEdge(edgeName || 'bottom');
      this.renderFrame();
    },

    getState: function() {
      return {
        mode: this.mode,
        surface: this.surface,
        state: this.state,
        edge: this.edge,
        x: Math.round(this.x),
        y: Math.round(this.y),
        angleDeg: Math.round((this.angle * 180) / Math.PI),
        isChristmas: this.isChristmas,
        isModalDodging: this.isModalDodging
      };
    },

    setMode: function(newMode) {
      if (newMode !== 'roaming' && newMode !== 'docked' && newMode !== 'off') return;
      this.mode = newMode;
      try { localStorage.setItem(STORAGE_MODE_KEY, newMode); } catch (e) {}
      this.applyModeVisibility();
      if (newMode === 'roaming' && !this.animFrame && !this.isHidden) {
        this.clampToBounds();
        this.startLoop();
      } else if (newMode !== 'roaming' && this.animFrame) {
        cancelAnimationFrame(this.animFrame);
        this.animFrame = null;
        this.hideBubble();
      }
    },

    getMode: function() {
      return this.mode;
    },

    applyModeVisibility: function() {
      if (this.overlayEl) {
        this.overlayEl.style.display = (this.mode === 'roaming') ? 'block' : 'none';
      }
      var headerWrap = document.getElementById('mascot-companion-wrap');
      if (headerWrap) {
        headerWrap.style.display = (this.mode === 'docked') ? 'flex' : 'none';
      }
    },

    setTheme: function(themeKey) {
      this.activeTheme = themeKey || 'theme-light';
      this.isChristmas = (themeKey === 'theme-secret-christmas');
    },

    setChristmasMode: function(enabled) {
      this.isChristmas = Boolean(enabled);
    },

    setComplianceState: function(isCompliant, distanceMm) {
      var prev = this.compliance.isCompliant;
      this.compliance.isCompliant = Boolean(isCompliant);
      if (typeof distanceMm === 'number' && !isNaN(distanceMm)) {
        this.compliance.distanceMm = distanceMm;
      }
      if (!prev && this.compliance.isCompliant && this.mode === 'roaming') {
        this.celebrate();
      }
    },

    drawPreviewOnCanvas: function(canvas, tickVal, isChristmas) {
      if (!canvas) return;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = canvas.width / dpr;
      var h = canvas.height / dpr;
      ctx.save();
      var sc = Math.min(w / CANVAS_SIZE, h / CANVAS_SIZE) * 1.12;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.translate((canvas.width - CANVAS_SIZE * dpr * sc) / 2, (canvas.height - CANVAS_SIZE * dpr * sc) / 2 - 4 * dpr * sc);
      ctx.scale(sc, sc);
      var pal = this.getThemePalette();
      drawChameleonSide(ctx, CANVAS_SIZE, dpr, {
        tick: tickVal || 0,
        walkPhase: 0,
        isWalking: false,
        isSleeping: false,
        tongueProgress: 0,
        blink: 0,
        lookX: 0.2,
        lookY: 0,
        accent: pal.accent,
        accentBright: pal.accentBright,
        accentGlow: pal.accentGlow,
        holoColor: pal.holoColor,
        bodyMain: pal.bodyMain,
        bodyDark: pal.bodyDark,
        bodyHi: pal.bodyHi,
        armorDark: pal.armorDark,
        armorMid: pal.armorMid,
        isChristmas: Boolean(isChristmas || this.isChristmas)
      });
      ctx.restore();
    },

    destroy: function() {
      if (this.animFrame) {
        cancelAnimationFrame(this.animFrame);
        this.animFrame = null;
      }
      this.hideBubble();
      if (this.overlayEl && this.overlayEl.parentNode) {
        this.overlayEl.parentNode.removeChild(this.overlayEl);
      }
      this.initialized = false;
    }
  };

  if (typeof window !== 'undefined') {
    window.DualMarkChameleon = ChameleonMascot;
  }

  return ChameleonMascot;
});
