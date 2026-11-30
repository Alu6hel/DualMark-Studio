/**
 * DualMark Studio — Autonomous Free-Roaming Cyber-Chameleon Mascot ("Chroma")
 *
 * High-detail procedural canvas companion modeled directly on the DualMark cybernetic
 * barcode/QR chameleon turnaround sheet, with seamless continuous 3D locomotion:
 * - Unified body-center coordinate space (subpixel GPU translate3d, zero snaps/teleports)
 * - Side Profile (screen edges): brushed dark charcoal armor ribs, glossy metallic teal
 *   carapace, glowing amber circuit inlays, framed dorsal barcode crest, 6-blade rotating
 *   camera-aperture iris eye, 3-toed robotic legs, QR-matrix coiled tail, and holographic
 *   cyan checkmark receipt tongue.
 * - Top-Down Bird's-Eye View (actual page crawling): dual protruding camera-lens eye
 *   turrets, glowing amber dorsal barcode chevron spine, 4 splayed robotic limbs with
 *   3D foot elevation + alternating diagonal gait, and serpentine turn-bend spine/head/tail
 *   kinematics.
 * - Seamless C1-continuous quarter-circle 90-degree corner arcs on all 4 screen rims,
 *   3D yaw turnarounds, continuous 3D roll morphs between screen edges and page surface,
 *   stride-locked feet with smooth acceleration/deceleration, soft repulsive steering
 *   around the live camera viewfinder, continuous sleep/wake morph, silky drag & settle,
 *   and festive Santa hat strictly during Dec 1–31.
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
  var STORAGE_ROAM_AREA_KEY = 'dualmark_mascot_roam_area';
  var CANVAS_SIZE = 84;   // Generous square high-DPI stage centered at (42, 42) so 360-deg + tongue never clips
  var HALF_CANVAS = CANVAS_SIZE / 2;
  var EDGE_INSET = 17.5;  // Distance from body center (0, 0) to feet contact line (+17.5)
  var CORNER_RADIUS = 26; // Smooth quarter-circle corner arc radius

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    var x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function easeOutCubic(t) {
    var x = 1 - clamp(t, 0, 1);
    return 1 - x * x * x;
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

  function getEdgeAngle(edge) {
    if (edge === 'right') return -Math.PI / 2;
    if (edge === 'top') return Math.PI;
    if (edge === 'left') return Math.PI / 2;
    return 0; // bottom
  }

  function getEdgeHeading(edge, dir) {
    var ea = getEdgeAngle(edge);
    return dir >= 0 ? ea : normalizeAngle(ea + Math.PI);
  }

  function getNextEdgeForCorner(edge, dir) {
    // dir = +1 is CCW: bottom -> right -> top -> left -> bottom
    // dir = -1 is CW:  bottom -> left -> top -> right -> bottom
    if (dir >= 0) {
      if (edge === 'bottom') return 'right';
      if (edge === 'right') return 'top';
      if (edge === 'top') return 'left';
      return 'bottom';
    } else {
      if (edge === 'bottom') return 'left';
      if (edge === 'left') return 'top';
      if (edge === 'top') return 'right';
      return 'bottom';
    }
  }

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

  function drawMiniQrPatch(ctx, accent, scale) {
    var s = scale || 1.0;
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
  // 1. HIGH-DETAIL SIDE PROFILE SPRITE (Body-Centered at (0, 0), Feet at +17.5)
  // =========================================================================
  function drawChameleonSideLocal(ctx, opts) {
    var tick = opts.tick || 0;
    var walkPhase = opts.walkPhase || 0;
    var walkBlend = clamp(opts.walkBlend || 0, 0, 1);
    var sleepBlend = clamp(opts.sleepBlend || 0, 0, 1);
    var dragLift = clamp(opts.dragLift || 0, 0, 1);
    var tongueProgress = opts.tongueProgress || 0;
    var blink = clamp(opts.blink || 0, 0, 1);
    var lookX = clamp(opts.lookX || 0, -1, 1);
    var lookY = clamp(opts.lookY || 0, -1, 1);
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
    var showShadow = opts.showShadow !== false;

    var sleepDrop = 2.6 * sleepBlend;
    var walkBob = -Math.abs(Math.sin(walkPhase * 2)) * 1.55 * walkBlend;
    var idleBob = Math.sin(tick * 1.3) * 0.45 * (1 - walkBlend * 0.6);
    var cx = -1.5; // Balanced visual weight with tail left & snout right
    var cy = walkBob + idleBob + hopY + sleepDrop - dragLift * 2.2;
    var footBaseY = EDGE_INSET; // +17.5px below origin
    var glowScale = 1.0 - 0.55 * sleepBlend;
    var eyeClose = Math.max(blink, sleepBlend);

    // Ground contact shadow
    if (showShadow) {
      ctx.save();
      var shadowAlpha = Math.max(0.08, 0.27 * (1 - dragLift * 0.55));
      ctx.fillStyle = 'rgba(0, 0, 0, ' + shadowAlpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(cx - 2, footBaseY + 1.2 + dragLift * 3.5, 19 + 2 * sleepBlend - dragLift * 2.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- A. DETAILED COILED QR MATRIX TAIL (Rear / Left) ---
    var tailSway = Math.sin(walkPhase) * 0.12 * walkBlend + Math.sin(tick * 0.85) * 0.045 * (1 - walkBlend * 0.5) + Math.sin(tick * 5.5) * 0.12 * dragLift;
    var coilTight = 1.0 - 0.19 * sleepBlend;
    ctx.save();
    ctx.translate(cx - 15.5, cy + 4.8);
    ctx.rotate(tailSway);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = armorDark;
    ctx.lineWidth = 7.2;
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.bezierCurveTo(-4, 5, -15.5, 2, -16 * coilTight, -7 * coilTight);
    ctx.bezierCurveTo(-16.5 * coilTight, -14.2 * coilTight, -7.5 * coilTight, -15.6 * coilTight, -5.5 * coilTight, -9 * coilTight);
    ctx.stroke();

    ctx.strokeStyle = bodyMain;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(3, 0.5);
    ctx.bezierCurveTo(-4, 4, -14.5, 1.5, -15 * coilTight, -7 * coilTight);
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 5 * glowScale;
    var tailSegs = [
      { x: -1.5, y: 2.5, a: -0.25 },
      { x: -6.6, y: 2.7, a: 0.18 },
      { x: -11.6, y: 0.8, a: 0.65 },
      { x: -14.9 * coilTight, y: -3.4 * coilTight, a: 1.25 }
    ];
    for (var ts = 0; ts < tailSegs.length; ts++) {
      ctx.save();
      ctx.translate(tailSegs[ts].x, tailSegs[ts].y);
      ctx.rotate(tailSegs[ts].a);
      ctx.fillStyle = armorDark;
      ctx.fillRect(-2.3, -3.1, 4.6, 6.2);
      ctx.fillStyle = accent;
      ctx.fillRect(-2.3, -3.1, 0.85, 6.2);
      ctx.fillRect(1.45, -3.1, 0.85, 6.2);
      drawMiniQrPatch(ctx, accentBright, 0.70);
      ctx.restore();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-15.6 * coilTight, -6.5 * coilTight);
    ctx.bezierCurveTo(-16 * coilTight, -13.8 * coilTight, -7.5 * coilTight, -15.4 * coilTight, -5.8 * coilTight, -9.0 * coilTight);
    ctx.bezierCurveTo(-4.8 * coilTight, -6.2 * coilTight, -8.4 * coilTight, -5.2 * coilTight, -10.0 * coilTight, -7.7 * coilTight);
    ctx.bezierCurveTo(-11.1 * coilTight, -9.4 * coilTight, -9.1 * coilTight, -11.2 * coilTight, -8.1 * coilTight, -9.6 * coilTight);
    ctx.stroke();

    ctx.strokeStyle = accentBright;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // --- B. ARTICULATED 3-TOED ROBOTIC LEGS (Stride-Locked & Sleep-Tucked) ---
    var airKickA = dragLift * Math.sin(tick * 8.5) * 3.2;
    var airKickB = dragLift * Math.sin(tick * 8.5 + Math.PI) * 3.2;
    var legA = Math.sin(walkPhase) * 4.5 * walkBlend * (1 - sleepBlend) + airKickA;
    var legB = Math.sin(walkPhase + Math.PI) * 4.5 * walkBlend * (1 - sleepBlend) + airKickB;
    var liftA = Math.max(0, -Math.cos(walkPhase)) * 2.8 * walkBlend * (1 - sleepBlend) + dragLift * 2.2;
    var liftB = Math.max(0, -Math.cos(walkPhase + Math.PI)) * 2.8 * walkBlend * (1 - sleepBlend) + dragLift * 2.2;

    function drawRoboticSideLeg(hipX, hipY, swingX, liftY, isFar) {
      ctx.save();
      var sleepTuckX = isFar ? -1.1 * sleepBlend : 1.1 * sleepBlend;
      var footX = hipX + swingX + sleepTuckX;
      var footY = footBaseY - liftY - 0.5 * sleepBlend;
      var kneeX = (hipX + footX) / 2 + (isFar ? -2.2 : 2.0);
      var kneeY = hipY + 5.3 - liftY * 0.45 + sleepBlend * 1.1;

      ctx.strokeStyle = isFar ? '#0B2026' : armorDark;
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();

      ctx.strokeStyle = isFar ? '#134046' : bodyMain;
      ctx.lineWidth = 2.7;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();

      ctx.strokeStyle = isFar ? '#0B2026' : armorDark;
      ctx.lineWidth = 3.7;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.strokeStyle = isFar ? '#164E54' : bodyHi;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.fillStyle = isFar ? '#0E242B' : armorMid;
      ctx.strokeStyle = isFar ? '#1B525A' : bodyHi;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, 2.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isFar) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(kneeX, kneeY, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = isFar ? '#0D262D' : armorDark;
      ctx.lineWidth = 1.95;
      ctx.beginPath();
      ctx.moveTo(footX - 3.5, footY + 0.5);
      ctx.lineTo(footX, footY - 0.8);
      ctx.lineTo(footX + 4.1, footY + 0.5);
      ctx.moveTo(footX, footY - 0.8);
      ctx.lineTo(footX + 1.3, footY + 1.0);
      ctx.stroke();

      ctx.strokeStyle = isFar ? '#1B555E' : bodyHi;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(footX - 3.1, footY + 0.3);
      ctx.lineTo(footX + 3.7, footY + 0.3);
      ctx.stroke();
      ctx.restore();
    }

    drawRoboticSideLeg(cx - 8.8, cy + 7.2, legB, liftB, true);
    drawRoboticSideLeg(cx + 7.8, cy + 7.2, legA, liftA, true);

    // --- C. FRAMED DORSAL BARCODE CREST FIN ---
    ctx.save();
    var barSpec = [
      { w: 1.5, lit: true },  { w: 1.3, lit: false },
      { w: 2.2, lit: true },  { w: 1.5, lit: false },
      { w: 1.4, lit: true },  { w: 1.8, lit: false },
      { w: 2.6, lit: true },  { w: 1.4, lit: false },
      { w: 2.1, lit: true },  { w: 1.3, lit: false },
      { w: 1.7, lit: true }
    ];
    var barPulse = (0.85 + 0.15 * Math.sin(tick * 2.2)) * glowScale;

    for (var bi = 0; bi < barSpec.length; bi++) {
      var t = bi / (barSpec.length - 1);
      var bx = (cx - 13.5) + t * 23.5;
      var arch = Math.sin(t * Math.PI);
      var by = cy - 7.3 - arch * 6.0;
      var bh = 4.5 + arch * 4.6;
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

    ctx.strokeStyle = armorMid;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(cx - 15.0, cy - 8.3);
    ctx.quadraticCurveTo(cx - 2, cy - 19.6, cx + 10.2, cy - 11.2);
    ctx.stroke();
    ctx.restore();

    // --- D. MULTI-LAYERED ARMORED TEAL & CHARCOAL CARAPACE ---
    ctx.save();
    ctx.fillStyle = armorDark;
    ctx.strokeStyle = '#091118';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 14.5, cy + 4.8);
    ctx.quadraticCurveTo(cx - 11.5, cy + 11.6, cx + 1, cy + 11.2);
    ctx.quadraticCurveTo(cx + 11.5, cy + 10.8, cx + 14.5, cy + 4.0);
    ctx.lineTo(cx + 10, cy + 1);
    ctx.lineTo(cx - 12, cy + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = accent;
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 4 * glowScale;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 10.5, cy + 8.2);
    ctx.lineTo(cx - 4, cy + 4.4);
    ctx.lineTo(cx + 6, cy + 4.4);
    ctx.lineTo(cx + 11.5, cy + 7.2);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(cx - 2.4, cy + 6.0, 1.0, 3.5);
    ctx.fillRect(cx + 0.5, cy + 6.0, 1.0, 3.5);
    ctx.fillRect(cx + 3.4, cy + 6.0, 1.0, 3.1);
    ctx.restore();

    var bodyGrad = ctx.createLinearGradient(cx - 14, cy - 12, cx + 12, cy + 8);
    bodyGrad.addColorStop(0, bodyHi);
    bodyGrad.addColorStop(0.38, bodyMain);
    bodyGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#08181E';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - 15.5, cy + 4.4);
    ctx.quadraticCurveTo(cx - 13.5, cy - 10.2, cx + 0.5, cy - 10.9);
    ctx.quadraticCurveTo(cx + 12.2, cy - 10.2, cx + 14.2, cy + 1.5);
    ctx.quadraticCurveTo(cx + 7, cy + 4.4, cx - 4, cy + 4.1);
    ctx.quadraticCurveTo(cx - 11, cy + 6.2, cx - 15.5, cy + 4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Four segmented dark metallic flank rib plates
    var ribs = [
      { x: cx - 8.2, y: cy - 7.6, w: 3.3, h: 9.0, r: -0.22 },
      { x: cx - 4.0, y: cy - 9.2, w: 3.5, h: 10.2, r: -0.08 },
      { x: cx + 0.4, y: cy - 9.4, w: 3.7, h: 10.3, r: 0.06 },
      { x: cx + 4.8, y: cy - 8.2, w: 3.4, h: 9.4, r: 0.20 }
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
      if (ri === 0 || ri === 2) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, rb.h - 2.1);
        ctx.stroke();
        ctx.fillStyle = accentBright;
        ctx.beginPath();
        ctx.arc(0, rb.h - 1.9, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.strokeStyle = bodyHi;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 11.8, cy + 3.1);
    ctx.quadraticCurveTo(cx - 1, cy + 2.1, cx + 9.8, cy + 2.3);
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    ctx.strokeStyle = accent;
    ctx.lineWidth = 0.92;
    ctx.beginPath();
    ctx.moveTo(cx - 12.6, cy + 2.1);
    ctx.lineTo(cx - 5.8, cy + 2.1);
    ctx.lineTo(cx - 3.4, cy + 0.2);
    ctx.lineTo(cx + 6.3, cy + 0.2);
    ctx.stroke();
    ctx.restore();

    // --- E. ARMORED HEAD, CASQUE HELMET & 6-BLADE CAMERA-APERTURE EYE ---
    ctx.save();
    var headPitch = 0.08 * sleepBlend + Math.sin(walkPhase * 2) * 0.03 * walkBlend;
    ctx.translate(cx + 10, cy - 1.5);
    ctx.rotate(headPitch);
    ctx.translate(-(cx + 10), -(cy - 1.5));

    var headGrad = ctx.createLinearGradient(cx + 7, cy - 15.5, cx + 25.5, cy + 7);
    headGrad.addColorStop(0, bodyHi);
    headGrad.addColorStop(0.45, bodyMain);
    headGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#07141A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + 7.2, cy - 8.3);
    ctx.lineTo(cx + 10.2, cy - 15.8);
    ctx.lineTo(cx + 19.0, cy - 10.9);
    ctx.quadraticCurveTo(cx + 26.2, cy - 6.6, cx + 25.6, cy + 1.8);
    ctx.quadraticCurveTo(cx + 24.9, cy + 6.0, cx + 17.0, cy + 6.3);
    ctx.lineTo(cx + 8.3, cy + 5.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = armorMid;
    ctx.beginPath();
    ctx.moveTo(cx + 10.2, cy - 15.2);
    ctx.lineTo(cx + 18.4, cy - 10.5);
    ctx.lineTo(cx + 24.0, cy - 4.4);
    ctx.lineTo(cx + 21.0, cy - 3.9);
    ctx.lineTo(cx + 16.2, cy - 8.8);
    ctx.lineTo(cx + 9.8, cy - 11.9);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 0.92;
    ctx.beginPath();
    ctx.moveTo(cx + 11.0, cy - 13.5);
    ctx.lineTo(cx + 17.4, cy - 9.6);
    ctx.lineTo(cx + 22.8, cy - 5.1);
    ctx.stroke();

    ctx.strokeStyle = '#07141A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + 15.6, cy + 3.7);
    ctx.quadraticCurveTo(cx + 20.5, cy + 4.3, cx + 25.2, cy + 2.7);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx + 12.0, cy + 3.3, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // 6-BLADE SWIRLING MECHANICAL CAMERA-APERTURE EYE
    var eyeX = cx + 16.4;
    var eyeY = cy - 3.6;
    var eyeR = 6.0;

    ctx.fillStyle = '#0B131A';
    ctx.strokeStyle = armorMid;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = bodyHi;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR - 1.25, 0, Math.PI * 2);
    ctx.stroke();

    // Iris drawn first, then smooth mechanical shutter eyelid droops over it by eyeClose (0..1)
    var px = eyeX + lookX * 1.15;
    var py = eyeY + lookY * 1.0;
    var irisR = eyeR - 1.9;

    ctx.save();
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR - 1.6, 0, Math.PI * 2);
    ctx.clip();

    if (eyeClose < 0.95) {
      var irisGrad = ctx.createRadialGradient(px, py, 0.7, px, py, irisR);
      irisGrad.addColorStop(0, accentBright);
      irisGrad.addColorStop(0.55, accent);
      irisGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = irisGrad;
      ctx.shadowColor = accentGlow;
      ctx.shadowBlur = 5 * (1 - eyeClose * 0.6);
      ctx.beginPath();
      ctx.arc(px, py, irisR, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 0.82;
      var bladeSpin = tick * 0.16;
      for (var bl = 0; bl < 6; bl++) {
        var ba = bladeSpin + (bl * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(ba) * 1.4, py + Math.sin(ba) * 1.4);
        ctx.lineTo(px + Math.cos(ba + 0.65) * (irisR + 0.5), py + Math.sin(ba + 0.65) * (irisR + 0.5));
        ctx.stroke();
      }

      ctx.fillStyle = '#060D12';
      ctx.beginPath();
      ctx.arc(px, py, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px - 1.3, py - 1.3, 0.95, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth upper eyelid shutter descent
    if (eyeClose > 0.04) {
      var lidH = (eyeR * 2) * eyeClose;
      ctx.fillStyle = armorDark;
      ctx.fillRect(eyeX - eyeR, eyeY - eyeR, eyeR * 2, lidH);
      if (eyeClose > 0.72) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(eyeX, eyeY + 0.5, eyeR * 0.5, 0.14 * Math.PI, 0.86 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();

    // --- F. SECRET CHRISTMAS SANTA HAT (Dec 1 – Dec 31 ONLY) ---
    if (isChristmas) {
      ctx.save();
      ctx.translate(cx + 12.2, cy - 14.8);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-6.2, 2.1);
      ctx.quadraticCurveTo(0, -10.0, 9.2, -6.8);
      ctx.quadraticCurveTo(3.8, -1.8, 5.2, 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      drawRoundRect(ctx, -7.2, 0.4, 13.5, 3.2, 1.6);
      ctx.fill();
      ctx.fillStyle = '#FFF7E0';
      ctx.beginPath();
      ctx.arc(9.4, -6.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- G. HOLOGRAPHIC CYAN CHECKMARK RECEIPT TONGUE ---
    if (tongueProgress > 0.02) {
      var reach = 10.6 * Math.sin(tongueProgress * Math.PI);
      ctx.save();
      ctx.strokeStyle = holoColor;
      ctx.shadowColor = holoColor;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 24.0, cy + 3.3);
      ctx.quadraticCurveTo(cx + 25.5 + reach * 0.45, cy + 6.2, cx + 24.8 + reach, cy + 2.4);
      ctx.stroke();

      if (reach > 3.8) {
        var rx = cx + 21.8 + reach;
        var ry = cy - 3.4;
        ctx.fillStyle = 'rgba(72, 236, 255, 0.25)';
        ctx.strokeStyle = holoColor;
        ctx.lineWidth = 1.1;
        drawRoundRect(ctx, rx, ry, 9.6, 10.8, 1.7);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(rx + 1.8, ry + 2.3); ctx.lineTo(rx + 7.8, ry + 2.3);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(rx + 2.1, ry + 6.2);
        ctx.lineTo(rx + 4.2, ry + 8.3);
        ctx.lineTo(rx + 7.6, ry + 4.2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore(); // end head

    // Near legs in front of torso
    drawRoboticSideLeg(cx - 6.3, cy + 7.2, legA, liftA, false);
    drawRoboticSideLeg(cx + 10.2, cy + 7.2, legB, liftB, false);
  }

  // =========================================================================
  // 2. HIGH-DETAIL TOP-DOWN 3D SPRITE (Body-Centered at (0, 0), Facing +X)
  //    Features serpentine turn-bend kinematics (head leads curves, tail trails)
  //    and 3D foot elevation shadows for natural reptile page crawling.
  // =========================================================================
  function drawChameleonTopDownLocal(ctx, opts) {
    var tick = opts.tick || 0;
    var walkPhase = opts.walkPhase || 0;
    var walkBlend = clamp(opts.walkBlend || 0, 0, 1);
    var sleepBlend = clamp(opts.sleepBlend || 0, 0, 1);
    var dragLift = clamp(opts.dragLift || 0, 0, 1);
    var turnBend = clamp(opts.turnBend || 0, -1, 1); // +1 turning right (+Y), -1 turning left (-Y)
    var tongueProgress = opts.tongueProgress || 0;
    var blink = clamp(opts.blink || 0, 0, 1);
    var lookX = clamp(opts.lookX || 0, -1, 1);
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
    var popScale = 1 + (opts.hopY ? Math.abs(opts.hopY) * 0.022 : 0) + dragLift * 0.075;
    var showShadow = opts.showShadow !== false;

    var sway = Math.sin(walkPhase) * 1.4 * walkBlend * (1 - sleepBlend) + Math.sin(tick * 1.1) * 0.22;
    var breath = Math.sin(tick * 1.45) * 0.34;
    var glowScale = 1.0 - 0.56 * sleepBlend;
    var eyeClose = Math.max(blink, sleepBlend);

    ctx.save();
    ctx.scale(popScale, popScale);

    // Soft ambient shadow cast onto the actual page surface
    if (showShadow) {
      ctx.save();
      var shOff = 2.0 + dragLift * 4.5;
      var shAlpha = Math.max(0.10, 0.23 - dragLift * 0.08);
      ctx.fillStyle = 'rgba(0, 0, 0, ' + shAlpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(1.5 + dragLift * 1.5, shOff, 21.5 - 1.5 * sleepBlend, 12.2 - 1.2 * sleepBlend, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- A. TRAILING COILED QR TAIL (Rear / -X with serpentine turn lag) ---
    ctx.save();
    var tailWag = Math.sin(walkPhase + 0.9) * 0.21 * walkBlend * (1 - sleepBlend) + Math.sin(tick * 0.8) * 0.055;
    var tailTurnLag = -turnBend * 0.36;
    var curlTight = 1.0 - 0.28 * sleepBlend;
    var sleepCurlRot = 0.48 * sleepBlend;
    var curlSide = sleepBlend > 0.5 ? 1 : -1;
    ctx.translate(-13.5, sway * 0.5 - turnBend * 1.3);
    ctx.rotate(tailWag + tailTurnLag + sleepCurlRot);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.lineWidth = 7.0;
    ctx.beginPath();
    ctx.moveTo(2, 1.4 + dragLift * 2.4);
    ctx.bezierCurveTo(-6, 2 + dragLift * 2.4, -13.5, 1.4 * curlSide + dragLift * 2.4, -16.5 * curlTight, -3.4 * curlTight * curlSide + dragLift * 2.4);
    ctx.stroke();

    ctx.strokeStyle = armorDark;
    ctx.lineWidth = 6.6;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.bezierCurveTo(-5, 0.6, -12.5, 0.2 * curlSide, -16 * curlTight, -4.4 * curlTight * curlSide);
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 5 * glowScale;
    var topTailSegs = [
      { x: -2.4, y: 0.2, a: 0.05 },
      { x: -7.2, y: 0.2 * curlSide, a: 0.15 * curlSide },
      { x: -11.8, y: -1.0 * curlSide, a: 0.55 * curlSide }
    ];
    for (var ts = 0; ts < topTailSegs.length; ts++) {
      ctx.save();
      ctx.translate(topTailSegs[ts].x, topTailSegs[ts].y);
      ctx.rotate(topTailSegs[ts].a);
      ctx.fillStyle = armorDark;
      ctx.fillRect(-2.1, -2.9, 4.2, 5.8);
      ctx.fillStyle = accent;
      ctx.fillRect(-2.1, -2.9, 0.8, 5.8);
      ctx.fillRect(1.3, -2.9, 0.8, 5.8);
      drawMiniQrPatch(ctx, accentBright, 0.66);
      ctx.restore();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.25;
    ctx.beginPath();
    ctx.moveTo(-14.4 * curlTight, -2.4 * curlTight * curlSide);
    ctx.bezierCurveTo(
      -20.8 * curlTight, -6.2 * curlTight * curlSide,
      -18.4 * curlTight, -13.4 * curlTight * curlSide,
      -12.2 * curlTight, -10.8 * curlTight * curlSide
    );
    ctx.bezierCurveTo(
      -9.0 * curlTight, -9.5 * curlTight * curlSide,
      -10.5 * curlTight, -5.6 * curlTight * curlSide,
      -13.8 * curlTight, -7.0 * curlTight * curlSide
    );
    ctx.stroke();
    ctx.strokeStyle = accentBright;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // --- B. FOUR SPLAYED ROBOTIC LIMBS (3D Foot Elevation + Alternating Diagonal Gait) ---
    var airDragWiggleA = dragLift * Math.sin(tick * 8.2) * 0.65;
    var airDragWiggleB = dragLift * Math.sin(tick * 8.2 + Math.PI) * 0.65;
    var diagA = Math.sin(walkPhase) * walkBlend * (1 - sleepBlend) + airDragWiggleA;
    var diagB = Math.sin(walkPhase + Math.PI) * walkBlend * (1 - sleepBlend) + airDragWiggleB;
    var liftA = Math.max(0, Math.cos(walkPhase)) * walkBlend * (1 - sleepBlend) + dragLift * 0.7;
    var liftB = Math.max(0, Math.cos(walkPhase + Math.PI)) * walkBlend * (1 - sleepBlend) + dragLift * 0.7;
    var tuck = 1.0 - 0.48 * sleepBlend;

    function drawTopLeg(hipX, hipY, sideSign, isFront, swing, lift) {
      ctx.save();
      var baseForward = isFront ? 5.0 : -4.6;
      var reachOut = (isFront ? 13.4 : 12.8) * tuck + lift * 1.1;
      var sleepPull = (isFront ? -2.2 : 2.2) * sleepBlend;
      var stepFwd = swing * 4.8 + sleepPull;

      var elbowX = hipX + (isFront ? 2.1 : -2.1) + stepFwd * 0.45;
      var elbowY = hipY + sideSign * (reachOut * 0.55);
      var footX = hipX + baseForward + stepFwd;
      var footY = hipY + sideSign * reachOut;

      // Dynamic 3D shadow depth when foot lifts off the page!
      var footSh = 1.1 + lift * 2.6 + dragLift * 2.2;
      ctx.strokeStyle = 'rgba(0, 0, 0, ' + (0.22 - lift * 0.06).toFixed(2) + ')';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX + 0.8, hipY + 1.2);
      ctx.lineTo(elbowX + footSh * 0.55, elbowY + footSh * 0.65);
      ctx.lineTo(footX + footSh, footY + footSh);
      ctx.stroke();

      ctx.strokeStyle = armorDark;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.strokeStyle = bodyMain;
      ctx.lineWidth = 2.7;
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

      ctx.fillStyle = armorMid;
      ctx.strokeStyle = bodyHi;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(elbowX, elbowY, 1.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 3 splayed robotic toes (spread slightly wider while reaching during swing lift)
      var toeAngle = Math.atan2(footY - elbowY, footX - elbowX);
      var toeSpread = 0.50 + lift * 0.14;
      var toeOffsets = [-toeSpread, 0, toeSpread];
      for (var tIdx = 0; tIdx < 3; tIdx++) {
        var ta = toeAngle + toeOffsets[tIdx];
        var tx = footX + Math.cos(ta) * (4.2 + lift * 0.4);
        var ty = footY + Math.sin(ta) * (4.2 + lift * 0.4);
        ctx.strokeStyle = armorDark;
        ctx.lineWidth = 1.85;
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

    drawTopLeg(5.2, -7.0 + sway * 0.25 + turnBend * 0.8, -1, true, diagA, liftA);
    drawTopLeg(5.2, 7.0 + sway * 0.25 + turnBend * 0.8, 1, true, diagB, liftB);
    drawTopLeg(-8.2, -6.2 - sway * 0.25 - turnBend * 0.8, -1, false, diagB, liftB);
    drawTopLeg(-8.2, 6.2 - sway * 0.25 - turnBend * 0.8, 1, false, diagA, liftA);

    // --- C. SCULPTED ARMORED TORSO (TOP-DOWN WITH SUBTLE TURN FLEX) ---
    ctx.save();
    ctx.translate(0, sway * 0.2);
    ctx.rotate(turnBend * 0.06);

    var sheenShift = clamp(turnBend * 0.1, -0.1, 0.1);
    var torsoGrad = ctx.createLinearGradient(0, -11, 0, 11);
    torsoGrad.addColorStop(0, bodyHi);
    torsoGrad.addColorStop(clamp(0.24 + sheenShift, 0.12, 0.36), bodyMain);
    torsoGrad.addColorStop(0.5, armorDark);
    torsoGrad.addColorStop(clamp(0.76 + sheenShift, 0.64, 0.88), bodyMain);
    torsoGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#07141A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-15.0, 0);
    ctx.bezierCurveTo(-13.2, -9.2 - breath, 2, -11.2 - breath, 10.6, -7.6);
    ctx.lineTo(10.6, 7.6);
    ctx.bezierCurveTo(2, 11.2 + breath, -13.2, 9.2 + breath, -15.0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (var side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(1, side);

      ctx.strokeStyle = bodyHi;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-10.8, 4.4);
      ctx.quadraticCurveTo(-1, 9.0, 8.2, 6.6);
      ctx.stroke();
      ctx.globalAlpha = 1.0;

      var sidePlates = [-8.2, -3.4, 1.7];
      for (var sp = 0; sp < sidePlates.length; sp++) {
        ctx.fillStyle = armorMid;
        ctx.strokeStyle = '#0A1218';
        ctx.lineWidth = 0.65;
        drawRoundRect(ctx, sidePlates[sp], 3.3, 3.7, 4.3, 1.0);
        ctx.fill();
        ctx.stroke();
      }

      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.85 * glowScale;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-9.2, 5.8);
      ctx.lineTo(-3.8, 6.6);
      ctx.lineTo(1.5, 6.0);
      ctx.lineTo(6.3, 5.1);
      ctx.stroke();
      ctx.globalAlpha = 1.0;
      ctx.restore();
    }

    // --- D. GLOWING DORSAL SPINE BARCODE CHEVRON RIDGE ---
    ctx.save();
    ctx.fillStyle = armorDark;
    drawRoundRect(ctx, -13.2, -3.3, 23.0, 6.6, 2.9);
    ctx.fill();

    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 6 * glowScale;
    var chevronXs = [-10.8, -7.0, -3.0, 1.0, 4.8];
    var chevronWidths = [1.8, 2.15, 2.55, 2.35, 1.8];
    for (var ci = 0; ci < chevronXs.length; ci++) {
      var chx = chevronXs[ci];
      var halfSpan = 2.5 + Math.sin(((ci + 0.5) / chevronXs.length) * Math.PI) * 1.4;
      ctx.strokeStyle = (ci % 2 === 0) ? accent : accentBright;
      ctx.lineWidth = chevronWidths[ci];
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(chx - 1.5, -halfSpan);
      ctx.lineTo(chx + 1.2, 0);
      ctx.lineTo(chx - 1.5, halfSpan);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#0D161E';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-12.6, 0);
    ctx.lineTo(9.2, 0);
    ctx.stroke();
    ctx.restore();

    // --- E. ARMORED HEAD & DUAL PROTRUDING CAMERA-LENS EYE TURRETS (Leads Turns!) ---
    ctx.save();
    var neckX = 10.5;
    ctx.translate(neckX, 0);
    ctx.rotate(turnBend * 0.24); // Head turns into curves first for organic 3D reptile movement!

    // Protruding left & right eye turrets
    for (var eSide = -1; eSide <= 1; eSide += 2) {
      ctx.save();
      ctx.translate(5.8, eSide * 8.4);
      ctx.rotate(eSide * (0.14 + lookX * 0.08));

      ctx.fillStyle = armorDark;
      ctx.strokeStyle = bodyHi;
      ctx.lineWidth = 0.88;
      drawRoundRect(ctx, -4.2, -2.4, 8.4, 4.8, 1.9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = armorMid;
      ctx.fillRect(-1.4, -2.1, 2.8, 4.2);

      if (eyeClose < 0.7) {
        ctx.fillStyle = accent;
        ctx.shadowColor = accentGlow;
        ctx.shadowBlur = 5 * glowScale;
        ctx.beginPath();
        ctx.ellipse(0.6, eSide * 2.05, 2.5, 1.1 * (1 - eyeClose * 0.6), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#071016';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.ellipse(0.9, eSide * 2.2, 1.05, 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-1.4, eSide * 2.1);
        ctx.lineTo(1.9, eSide * 2.1);
        ctx.stroke();
      }
      ctx.restore();
    }

    var topHeadGrad = ctx.createLinearGradient(0, -9, 15, 9);
    topHeadGrad.addColorStop(0, bodyHi);
    topHeadGrad.addColorStop(0.28, bodyMain);
    topHeadGrad.addColorStop(0.5, armorMid);
    topHeadGrad.addColorStop(0.75, bodyMain);
    topHeadGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = topHeadGrad;
    ctx.strokeStyle = '#07141A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-1.4, -7.6);
    ctx.lineTo(10.2, -7.0);
    ctx.quadraticCurveTo(15.2, -5.6, 15.4, 0);
    ctx.quadraticCurveTo(15.2, 5.6, 10.2, 7.0);
    ctx.lineTo(-1.4, 7.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = armorDark;
    drawRoundRect(ctx, 0.5, -4.3, 12.6, 8.6, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#3B4D5E';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = accent;
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 4 * glowScale;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(1.8, -1.7);
    ctx.lineTo(7.0, -1.7);
    ctx.lineTo(9.1, -3.4);
    ctx.lineTo(12.2, -3.4);
    ctx.moveTo(1.8, 1.7);
    ctx.lineTo(7.0, 1.7);
    ctx.lineTo(9.1, 3.4);
    ctx.lineTo(12.2, 3.4);
    ctx.stroke();

    ctx.fillStyle = accentBright;
    ctx.beginPath();
    ctx.arc(12.2, -3.4, 0.82, 0, Math.PI * 2);
    ctx.arc(12.2, 3.4, 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- F. TOP-DOWN SANTA HAT (Dec 1 – Dec 31 ONLY) ---
    if (isChristmas) {
      ctx.save();
      ctx.translate(5.2, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.0, 6.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(-1.1, 0, 4.2, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-1.8, -3.4);
      ctx.quadraticCurveTo(-8.8, -4.4, -10.8, 1.4);
      ctx.quadraticCurveTo(-5.8, 4.4, -1.8, 3.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFF7E0';
      ctx.beginPath();
      ctx.arc(-11.0, 1.7, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- G. FORWARD HOLOGRAPHIC CHECKMARK RECEIPT TONGUE ---
    if (tongueProgress > 0.02) {
      var reach = 9.8 * Math.sin(tongueProgress * Math.PI);
      ctx.save();
      ctx.strokeStyle = holoColor;
      ctx.shadowColor = holoColor;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.95;
      ctx.beginPath();
      ctx.moveTo(14.8, 0);
      ctx.lineTo(14.8 + reach, 0);
      ctx.stroke();

      if (reach > 3.5) {
        var hx = 12.0 + reach;
        ctx.fillStyle = 'rgba(72, 236, 255, 0.25)';
        ctx.strokeStyle = holoColor;
        ctx.lineWidth = 1.1;
        drawRoundRect(ctx, hx, -5.2, 9.6, 10.4, 1.7);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(hx + 2.2, -0.2);
        ctx.lineTo(hx + 4.3, 2.0);
        ctx.lineTo(hx + 7.7, -2.0);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore(); // end head
    ctx.restore(); // end torso
    ctx.restore(); // end popScale
  }

  // Upright screen-space floating Zzz sleep indicators (never upside-down or sideways!)
  function drawSleepZzz(ctx, cx, cy, tick, sleepBlend, accent) {
    if (sleepBlend < 0.6) return;
    var fade = clamp((sleepBlend - 0.6) / 0.4, 0, 1);
    var z1 = (tick * 0.48) % 1;
    var z2 = ((tick * 0.48) + 0.5) % 1;
    ctx.save();
    ctx.fillStyle = accent;
    ctx.font = '800 8.5px "JetBrains Mono", monospace';
    ctx.globalAlpha = Math.sin(z1 * Math.PI) * fade;
    ctx.fillText('z', cx + 10 + z1 * 5, cy - 14 - z1 * 10);
    ctx.font = '800 10.5px "JetBrains Mono", monospace';
    ctx.globalAlpha = Math.sin(z2 * Math.PI) * 0.88 * fade;
    ctx.fillText('Z', cx + 15 + z2 * 6, cy - 18 - z2 * 11);
    ctx.restore();
  }

  // =========================================================================
  // 3. SEAMLESS FREE-ROAMING AUTONOMOUS CHAMELEON CONTROLLER
  // =========================================================================
  var ChameleonMascot = {
    mode: 'roaming',     // 'roaming' | 'docked' | 'off'
    roamArea: 'all',     // 'all' (Edges & Page) | 'edges' (Screen Edges Only)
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

    // Continuous Surface & Motion State
    surface: 'edge',       // 'edge' | 'page'
    surfaceBlend: 0,       // 0 = pure side profile, 1 = pure top-down (smooth 3D roll morph!)
    sleepBlend: 0,         // 0 = awake, 1 = curled asleep
    walkBlend: 0,          // 0 = feet planted, 1 = full stride
    dragLift: 0,           // 0 = grounded, 1 = picked up
    state: 'perch',        // 'perch'|'patrol'|'corner_turn'|'yaw_turn'|'climb_onto_page'|'page_crawl'|'page_perch'|'climb_onto_edge'|'sleep'|'celebrate'|'drag'|'settle_edge'|'settle_page'
    edge: 'bottom',        // 'bottom' | 'right' | 'top' | 'left'
    dir: -1,               // +1 = CCW perimeter, -1 = CW perimeter (matches CSS scaleX across ALL 4 edges!)
    visualDir: -1,         // Smoothly animated during 3D yaw turns
    edgeAngle: 0,          // Current rim surface tangent angle (0, -pi/2, pi, pi/2; continuous during corners!)
    heading: Math.PI,      // Exact world forward nose angle (radians, 0 = +X)
    turnBend: 0,           // Smoothed angular velocity for serpentine 3D spine/head curving
    x: 240,                // True visual body center X (viewport px)
    y: 620,                // True visual body center Y (viewport px)
    currentSpeed: 0,
    edgeCruiseSpeed: 36,
    pageCruiseSpeed: 34,
    targetX: 200,
    targetY: 360,
    exitingToEdge: null,
    pageTripsCount: 0,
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
    wanderSeed: 0,

    // Active Smooth Transitions
    corner: null,     // { nextEdge, pivotX, pivotY, startAngle, endAngle, progress }
    yawTurn: null,    // { fromDir, toDir, t, duration }
    climb: null,      // { to, duration, t, startX, startY, endX, endY, targetEdge, targetDir, targetHeading, startBlend, endBlend }
    settle: null,     // { to, duration, t, startX, startY, endX, endY, startBlend, endBlend, startHeading, endHeading, targetEdge, targetDir }

    drag: {
      active: false,
      moved: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      origX: 0,
      origY: 0,
      targetX: 0,
      targetY: 0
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
        var savedArea = localStorage.getItem(STORAGE_ROAM_AREA_KEY);
        if (savedArea === 'all' || savedArea === 'edges') {
          this.roamArea = savedArea;
        }
      } catch (e) {
        this.mode = 'roaming';
        this.roamArea = 'all';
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

      // Exact body-center lines along each rim + corner tangent limits
      var cornerMargin = EDGE_INSET + CORNER_RADIUS;
      return {
        vw: vw,
        vh: vh,
        topRim: topRim,
        bottomRim: bottomRim,
        edgeBottomY: bottomRim - EDGE_INSET,
        edgeTopY: topRim + EDGE_INSET,
        edgeLeftX: EDGE_INSET,
        edgeRightX: vw - EDGE_INSET,
        cornerMinX: cornerMargin,
        cornerMaxX: Math.max(cornerMargin + 8, vw - cornerMargin),
        cornerMinY: topRim + cornerMargin,
        cornerMaxY: Math.max(topRim + cornerMargin + 8, bottomRim - cornerMargin),
        pageMinX: 46,
        pageMaxX: Math.max(54, vw - 46),
        pageMinY: topRim + 46,
        pageMaxY: Math.max(topRim + 56, bottomRim - 46)
      };
    },

    // Keep-out rectangles so Chroma gracefully steers around the live camera viewfinder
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

    // Soft repulsive steering vector so Chroma glides organically around keep-out boxes
    getAvoidanceForce: function(px, py) {
      var rects = this.getKeepOutRects();
      var fx = 0;
      var fy = 0;
      var pad = 34;
      for (var i = 0; i < rects.length; i++) {
        var r = rects[i];
        var cx = clamp(px, r.left, r.right);
        var cy = clamp(py, r.top, r.bottom);
        var dx = px - cx;
        var dy = py - cy;
        var dist = Math.hypot(dx, dy);
        if (dist < pad) {
          if (dist < 0.5) {
            // Inside box: push out toward nearest face
            var dLeft = px - r.left;
            var dRight = r.right - px;
            var dTop = py - r.top;
            var dBot = r.bottom - py;
            var minF = Math.min(dLeft, dRight, dTop, dBot);
            if (minF === dBot) fy += 2.2;
            else if (minF === dTop) fy -= 2.2;
            else if (minF === dLeft) fx -= 2.2;
            else fx += 2.2;
          } else {
            var strength = Math.pow((pad - dist) / pad, 1.5) * 2.1;
            fx += (dx / dist) * strength;
            fy += (dy / dist) * strength;
          }
        }
      }
      return { x: fx, y: fy };
    },

    pickSafePageWaypoint: function() {
      var b = this.getSafeBounds();
      for (var attempt = 0; attempt < 22; attempt++) {
        var candX = b.pageMinX + Math.random() * Math.max(12, b.pageMaxX - b.pageMinX);
        var candY = b.pageMinY + Math.random() * Math.max(12, b.pageMaxY - b.pageMinY);
        var dist = Math.hypot(candX - this.x, candY - this.y);
        if (dist > 72 && !this.isPointInKeepOut(candX, candY)) {
          return { x: candX, y: candY };
        }
      }
      return {
        x: b.pageMinX + Math.random() * Math.max(12, b.pageMaxX - b.pageMinX),
        y: Math.min(b.pageMaxY, Math.max(b.pageMinY, b.bottomRim - 74))
      };
    },

    // --- SEAMLESS CORNER ARC START ---
    startCornerTurn: function(nextEdge) {
      var b = this.getSafeBounds();
      var fromEdge = this.edge;
      var pivotX = b.cornerMaxX;
      var pivotY = b.cornerMaxY;

      var pair = fromEdge + '_' + nextEdge;
      if (pair === 'bottom_right' || pair === 'right_bottom') {
        pivotX = b.cornerMaxX;
        pivotY = b.cornerMaxY;
      } else if (pair === 'right_top' || pair === 'top_right') {
        pivotX = b.cornerMaxX;
        pivotY = b.cornerMinY;
      } else if (pair === 'top_left' || pair === 'left_top') {
        pivotX = b.cornerMinX;
        pivotY = b.cornerMinY;
      } else {
        // left_bottom or bottom_left
        pivotX = b.cornerMinX;
        pivotY = b.cornerMaxY;
      }

      var startAngle = getEdgeAngle(fromEdge);
      // dir = +1 (CCW): edgeAngle decreases by pi/2; dir = -1 (CW): edgeAngle increases by pi/2
      var delta = -this.dir * (Math.PI / 2);
      this.corner = {
        nextEdge: nextEdge,
        pivotX: pivotX,
        pivotY: pivotY,
        startAngle: startAngle,
        endAngle: startAngle + delta,
        delta: delta,
        traveled: 0,
        arcLen: CORNER_RADIUS * (Math.PI / 2)
      };
      this.state = 'corner_turn';
    },

    // --- SEAMLESS 3D YAW TURNAROUND ON EDGE ---
    startEdgeReverse: function() {
      this.yawTurn = {
        fromDir: this.dir,
        toDir: -this.dir,
        t: 0,
        duration: 0.36
      };
      this.state = 'yaw_turn';
    },

    // --- SEAMLESS 3D ROLL FROM EDGE ONTO PAGE ---
    startClimbOntoPage: function(destX, destY) {
      if (this.roamArea === 'edges') {
        this.state = 'patrol';
        this.stateTimer = 3.6 + Math.random() * 3.5;
        return;
      }
      var b = this.getSafeBounds();
      var wp = (typeof destX === 'number' && typeof destY === 'number')
        ? { x: clamp(destX, b.pageMinX, b.pageMaxX), y: clamp(destY, b.pageMinY, b.pageMaxY) }
        : this.pickSafePageWaypoint();

      // Inward normal from current edge so Chroma climbs cleanly over the bezel lip
      var ea = this.edgeAngle;
      var inX = Math.sin(ea);
      var inY = -Math.cos(ea);
      var curHeading = getEdgeHeading(this.edge, this.dir);
      this.heading = curHeading;

      var climbEndX = clamp(this.x + inX * 26 + Math.cos(curHeading) * 14, b.pageMinX - 8, b.pageMaxX + 8);
      var climbEndY = clamp(this.y + inY * 26 + Math.sin(curHeading) * 14, b.pageMinY - 8, b.pageMaxY + 8);
      if (this.isPointInKeepOut(climbEndX, climbEndY)) {
        // Defer climb if right next to live viewfinder
        this.state = 'patrol';
        this.stateTimer = 2.4 + Math.random() * 2.0;
        return;
      }

      this.targetX = wp.x;
      this.targetY = wp.y;
      this.exitingToEdge = null;
      this.pageTripsCount = 1;
      this.wanderSeed = Math.random() * Math.PI * 2;

      this.climb = {
        to: 'page',
        t: 0,
        duration: 0.56,
        startX: this.x,
        startY: this.y,
        endX: climbEndX,
        endY: climbEndY,
        startBlend: this.surfaceBlend,
        endBlend: 1,
        targetHeading: Math.atan2(wp.y - climbEndY, wp.x - climbEndX)
      };
      this.state = 'climb_onto_page';
    },

    // --- STEER TOWARD AN EDGE FOR SEAMLESS EXIT ---
    beginExitToEdge: function(preferredEdge) {
      var b = this.getSafeBounds();
      var choices = [
        { edge: 'bottom', x: clamp(this.x, b.cornerMinX, b.cornerMaxX), y: b.edgeBottomY - 20, d: Math.abs(b.edgeBottomY - this.y) },
        { edge: 'left',   x: b.edgeLeftX + 20, y: clamp(this.y, b.cornerMinY, b.cornerMaxY), d: Math.abs(this.x - b.edgeLeftX) },
        { edge: 'right',  x: b.edgeRightX - 20, y: clamp(this.y, b.cornerMinY, b.cornerMaxY), d: Math.abs(b.edgeRightX - this.x) }
      ];
      var chosen = choices[0];
      if (preferredEdge) {
        for (var i = 0; i < choices.length; i++) {
          if (choices[i].edge === preferredEdge) { chosen = choices[i]; break; }
        }
      } else {
        choices.sort(function(a, c) { return a.d - c.d; });
        chosen = Math.random() < 0.72 ? choices[0] : choices[Math.floor(Math.random() * choices.length)];
      }
      this.exitingToEdge = chosen.edge;
      this.targetX = chosen.x;
      this.targetY = chosen.y;
      this.state = 'page_crawl';
      this.stateTimer = 9.0;
    },

    // --- SEAMLESS 3D ROLL FROM PAGE BACK ONTO EDGE ---
    startClimbOntoEdge: function(edgeName) {
      var b = this.getSafeBounds();
      var targetEdge = edgeName || 'bottom';
      var endX = this.x;
      var endY = this.y;

      if (targetEdge === 'bottom') {
        endX = clamp(this.x, b.cornerMinX, b.cornerMaxX);
        endY = b.edgeBottomY;
      } else if (targetEdge === 'top') {
        endX = clamp(this.x, b.cornerMinX, b.cornerMaxX);
        endY = b.edgeTopY;
      } else if (targetEdge === 'left') {
        endX = b.edgeLeftX;
        endY = clamp(this.y, b.cornerMinY, b.cornerMaxY);
      } else {
        targetEdge = 'right';
        endX = b.edgeRightX;
        endY = clamp(this.y, b.cornerMinY, b.cornerMaxY);
      }

      // Pick edge dir (+1 or -1) closest to Chroma's current heading so it NEVER flips 180deg!
      var hPos = getEdgeHeading(targetEdge, 1);
      var hNeg = getEdgeHeading(targetEdge, -1);
      var diffPos = Math.abs(normalizeAngle(hPos - this.heading));
      var diffNeg = Math.abs(normalizeAngle(hNeg - this.heading));
      var chosenDir = (diffPos <= diffNeg) ? 1 : -1;
      var targetHeading = (chosenDir === 1) ? hPos : hNeg;

      this.dir = chosenDir;
      this.visualDir = chosenDir;
      this.exitingToEdge = null;
      this.climb = {
        to: 'edge',
        t: 0,
        duration: 0.56,
        startX: this.x,
        startY: this.y,
        endX: endX,
        endY: endY,
        targetEdge: targetEdge,
        targetDir: chosenDir,
        targetHeading: targetHeading,
        startBlend: this.surfaceBlend,
        endBlend: 0
      };
      this.state = 'climb_onto_edge';
    },

    snapToEdgeImmediate: function(edgeName) {
      var b = this.getSafeBounds();
      this.surface = 'edge';
      this.surfaceBlend = 0;
      this.exitingToEdge = null;
      this.edge = edgeName || 'bottom';
      this.edgeAngle = getEdgeAngle(this.edge);
      if (this.edge === 'bottom') {
        this.y = b.edgeBottomY;
        this.x = clamp(this.x, b.cornerMinX, b.cornerMaxX);
        this.dir = this.x > b.vw / 2 ? -1 : 1;
      } else if (this.edge === 'top') {
        this.y = b.edgeTopY;
        this.x = clamp(this.x, b.cornerMinX, b.cornerMaxX);
        this.dir = this.x > b.vw / 2 ? 1 : -1;
      } else if (this.edge === 'left') {
        this.x = b.edgeLeftX;
        this.y = clamp(this.y, b.cornerMinY, b.cornerMaxY);
        this.dir = this.y > (b.topRim + b.bottomRim) / 2 ? -1 : 1;
      } else {
        this.edge = 'right';
        this.x = b.edgeRightX;
        this.y = clamp(this.y, b.cornerMinY, b.cornerMaxY);
        this.dir = this.y > (b.topRim + b.bottomRim) / 2 ? 1 : -1;
      }
      this.visualDir = this.dir;
      this.heading = getEdgeHeading(this.edge, this.dir);
      this.currentSpeed = 0;
      this.state = 'perch';
      this.stateTimer = 2.0 + Math.random() * 2.2;
      this.positionActorDom();
    },

    snapToInitialPerch: function() {
      var b = this.getSafeBounds();
      this.surface = 'edge';
      this.surfaceBlend = 0;
      this.edge = 'bottom';
      this.edgeAngle = 0;
      this.x = Math.max(b.cornerMinX, b.vw - 74);
      this.y = b.edgeBottomY;
      this.dir = -1;
      this.visualDir = -1;
      this.heading = Math.PI;
      this.currentSpeed = 0;
      this.state = 'perch';
      this.stateTimer = 2.0;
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
        self.drag.targetX = self.x;
        self.drag.targetY = self.y;
        try { actor.setPointerCapture(e.pointerId); } catch (err) {}
      });

      actor.addEventListener('pointermove', function(e) {
        if (!self.drag.active || e.pointerId !== self.drag.pointerId) return;
        var dx = e.clientX - self.drag.startX;
        var dy = e.clientY - self.drag.startY;
        if (!self.drag.moved && (Math.abs(dx) > 7 || Math.abs(dy) > 7)) {
          self.drag.moved = true;
          self.state = 'drag';
          self.corner = null;
          self.yawTurn = null;
          self.climb = null;
          self.settle = null;
          self.hideBubble();
        }
        if (self.drag.moved) {
          var b = self.getSafeBounds();
          self.drag.targetX = clamp(self.drag.origX + dx, EDGE_INSET, b.vw - EDGE_INSET);
          self.drag.targetY = clamp(self.drag.origY + dy, b.edgeTopY, b.edgeBottomY);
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
        // Transform world gaze vector into Chroma's local heading frame
        var cosH = Math.cos(-self.heading);
        var sinH = Math.sin(-self.heading);
        var lx = dx * cosH - dy * sinH;
        var ly = dx * sinH + dy * cosH;
        self.targetLookX = clamp(lx / 200, -1, 1);
        self.targetLookY = clamp(ly / 200, -1, 1);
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

    // Smoothly glides/settles after user releases drag (never teleports!)
    dropAtCurrentPosition: function() {
      var b = this.getSafeBounds();
      var dBottom = Math.abs(this.y - b.edgeBottomY);
      var dTop = Math.abs(this.y - b.edgeTopY);
      var dLeft = Math.abs(this.x - b.edgeLeftX);
      var dRight = Math.abs(this.x - b.edgeRightX);
      var minD = Math.min(dBottom, dTop, dLeft, dRight);

      var snapToEdge = (this.roamArea === 'edges') || minD <= 42 || this.isPointInKeepOut(this.x, this.y);
      if (snapToEdge) {
        var targetEdge = 'bottom';
        if (minD === dBottom) targetEdge = 'bottom';
        else if (minD === dLeft) targetEdge = 'left';
        else if (minD === dRight) targetEdge = 'right';
        else targetEdge = 'top';

        var endX = this.x;
        var endY = this.y;
        if (targetEdge === 'bottom') { endX = clamp(this.x, b.cornerMinX, b.cornerMaxX); endY = b.edgeBottomY; }
        else if (targetEdge === 'top') { endX = clamp(this.x, b.cornerMinX, b.cornerMaxX); endY = b.edgeTopY; }
        else if (targetEdge === 'left') { endX = b.edgeLeftX; endY = clamp(this.y, b.cornerMinY, b.cornerMaxY); }
        else { endX = b.edgeRightX; endY = clamp(this.y, b.cornerMinY, b.cornerMaxY); }

        var hPos = getEdgeHeading(targetEdge, 1);
        var hNeg = getEdgeHeading(targetEdge, -1);
        var chosenDir = Math.abs(normalizeAngle(hPos - this.heading)) <= Math.abs(normalizeAngle(hNeg - this.heading)) ? 1 : -1;

        this.dir = chosenDir;
        this.visualDir = chosenDir;
        this.settle = {
          to: 'edge',
          t: 0,
          duration: 0.30,
          startX: this.x,
          startY: this.y,
          endX: endX,
          endY: endY,
          startBlend: this.surfaceBlend,
          endBlend: 0,
          startHeading: this.heading,
          endHeading: getEdgeHeading(targetEdge, chosenDir),
          startEdgeAngle: this.edgeAngle,
          endEdgeAngle: getEdgeAngle(targetEdge),
          targetEdge: targetEdge,
          targetDir: chosenDir
        };
        this.state = 'settle_edge';
      } else {
        this.settle = {
          to: 'page',
          t: 0,
          duration: 0.26,
          startX: this.x,
          startY: this.y,
          endX: clamp(this.x, b.pageMinX, b.pageMaxX),
          endY: clamp(this.y, b.pageMinY, b.pageMaxY),
          startBlend: this.surfaceBlend,
          endBlend: 1,
          startHeading: this.heading,
          endHeading: this.heading
        };
        this.state = 'settle_page';
      }
    },

    clampToBounds: function() {
      var b = this.getSafeBounds();
      if (this.surface === 'page' || this.surfaceBlend > 0.5) {
        this.x = clamp(this.x, b.pageMinX, b.pageMaxX);
        this.y = clamp(this.y, b.pageMinY, b.pageMaxY);
        if (this.isPointInKeepOut(this.x, this.y)) {
          var wp = this.pickSafePageWaypoint();
          this.targetX = wp.x;
          this.targetY = wp.y;
          this.state = 'page_crawl';
          this.stateTimer = 6.0;
        }
        return;
      }
      if (this.edge === 'bottom') {
        this.y = b.edgeBottomY;
        this.x = clamp(this.x, b.cornerMinX, b.cornerMaxX);
      } else if (this.edge === 'top') {
        this.y = b.edgeTopY;
        this.x = clamp(this.x, b.cornerMinX, b.cornerMaxX);
      } else if (this.edge === 'left') {
        this.x = b.edgeLeftX;
        this.y = clamp(this.y, b.cornerMinY, b.cornerMaxY);
      } else {
        this.x = b.edgeRightX;
        this.y = clamp(this.y, b.cornerMinY, b.cornerMaxY);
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
      this.corner = null;
      this.yawTurn = null;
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

      this.showBubble(this.getContextualMessage(), 3400);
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
      tips.push('🦎 Chroma: Drag me onto the page or any screen rim!');
      tips.push('⚡ 1-Tap Master Bundle exports PDF/X-4 + SVG + ZPL.');
      tips.push('🔒 100% air-gapped — zero data leaves your device.');
      var chosen = tips[this.tipIndex % tips.length];
      this.tipIndex++;
      return chosen;
    },

    celebrate: function(customMsg) {
      if (this.mode !== 'roaming') return;
      this.idleSeconds = 0;
      this.corner = null;
      this.yawTurn = null;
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
      var bx = clamp(this.x - bw / 2, 12, b.vw - bw - 12);
      var preferBelow = (this.surface === 'edge' && this.edge === 'top') || (this.y < b.topRim + 95);
      var by = preferBelow ? (this.y + 42) : Math.max(b.topRim + 8, this.y - 78);
      this.bubbleEl.style.left = Math.round(bx) + 'px';
      this.bubbleEl.style.top = Math.round(by) + 'px';
      this.bubbleEl.style.maxWidth = bw + 'px';
    },

    // Pure subpixel GPU translation — all rotation/morph happens seamlessly inside canvas!
    positionActorDom: function() {
      if (!this.actorEl) return;
      var tx = (this.x - HALF_CANVAS).toFixed(2);
      var ty = (this.y - HALF_CANVAS).toFixed(2);
      this.actorEl.style.transform = 'translate3d(' + tx + 'px, ' + ty + 'px, 0)';
      if (this.bubbleEl && this.bubbleEl.classList.contains('visible')) {
        this.positionBubble();
      }
    },

    updateBehavior: function(dt) {
      this.tick += dt * 2.5;
      this.idleSeconds += dt;
      this.lookX += (this.targetLookX - this.lookX) * Math.min(1, dt * 8.5);
      this.lookY += (this.targetLookY - this.lookY) * Math.min(1, dt * 8.5);

      // Smooth continuous sleep/wake blend
      var targetSleep = (this.state === 'sleep') ? 1 : 0;
      var sleepRate = targetSleep > this.sleepBlend ? 1.25 : 3.4;
      this.sleepBlend += (targetSleep - this.sleepBlend) * Math.min(1, dt * sleepRate);
      if (Math.abs(this.sleepBlend - targetSleep) < 0.004) this.sleepBlend = targetSleep;

      // Smooth continuous drag lift blend
      var targetLift = (this.state === 'drag') ? 1 : 0;
      this.dragLift += (targetLift - this.dragLift) * Math.min(1, dt * 11);

      // Natural blinking
      var now = Date.now();
      if (now > this.nextBlink) {
        this.blink = 1.0;
        this.nextBlink = now + 2600 + Math.random() * 3200;
      }
      if (this.blink > 0) {
        this.blink = Math.max(0, this.blink - dt * 5.8);
      }

      if (this.tongueTimer > 0) {
        this.tongueTimer = Math.max(0, this.tongueTimer - dt * 1.45);
      }
      if (this.hopPhase > 0) {
        this.hopPhase = Math.max(0, this.hopPhase - dt * 2.4);
      }

      var prevX = this.x;
      var prevY = this.y;
      var prevHeading = this.heading;
      var b = this.getSafeBounds();

      // --- 1. DRAGGING (Silky inertial follow + live surface preview under finger!) ---
      if (this.state === 'drag') {
        var follow = 1 - Math.exp(-dt * 24);
        var dxDrag = this.drag.targetX - this.x;
        var dyDrag = this.drag.targetY - this.y;
        this.x += dxDrag * follow;
        this.y += dyDrag * follow;
        if (Math.hypot(dxDrag, dyDrag) > 2.5) {
          this.heading = lerpAngle(this.heading, Math.atan2(dyDrag, dxDrag), Math.min(1, dt * 8));
        }
        // Smoothly preview top-down over page interior or side-profile aligned near any screen rim
        var ddB = Math.abs(this.y - b.edgeBottomY);
        var ddT = Math.abs(this.y - b.edgeTopY);
        var ddL = Math.abs(this.x - b.edgeLeftX);
        var ddR = Math.abs(this.x - b.edgeRightX);
        var minDD = Math.min(ddB, ddT, ddL, ddR);
        var wantPageDrag = (this.roamArea === 'all') && minDD > 46 && !this.isPointInKeepOut(this.x, this.y);
        this.surfaceBlend += ((wantPageDrag ? 1 : 0) - this.surfaceBlend) * Math.min(1, dt * 8.5);
        if (!wantPageDrag) {
          var nearEdge = (minDD === ddB) ? 'bottom' : (minDD === ddL ? 'left' : (minDD === ddR ? 'right' : 'top'));
          this.edgeAngle = lerpAngle(this.edgeAngle, getEdgeAngle(nearEdge), Math.min(1, dt * 10));
        }
        this.currentSpeed = 0;
        this.walkBlend += (0 - this.walkBlend) * Math.min(1, dt * 10);
        this.turnBend += (0 - this.turnBend) * Math.min(1, dt * 8);
        return;
      }

      // --- 2. SMOOTH DRAG RELEASE SETTLE ---
      if ((this.state === 'settle_edge' || this.state === 'settle_page') && this.settle) {
        var st = this.settle;
        st.t += dt;
        var e = easeOutCubic(st.t / st.duration);
        this.x = lerp(st.startX, st.endX, e);
        this.y = lerp(st.startY, st.endY, e);
        this.surfaceBlend = lerp(st.startBlend, st.endBlend, e);
        this.heading = lerpAngle(st.startHeading, st.endHeading, e);
        if (typeof st.startEdgeAngle === 'number' && typeof st.endEdgeAngle === 'number') {
          this.edgeAngle = lerpAngle(st.startEdgeAngle, st.endEdgeAngle, e);
        }
        if (st.t >= st.duration) {
          this.x = st.endX;
          this.y = st.endY;
          this.surfaceBlend = st.endBlend;
          this.heading = st.endHeading;
          if (st.to === 'edge') {
            this.surface = 'edge';
            this.edge = st.targetEdge;
            this.dir = st.targetDir;
            this.visualDir = st.targetDir;
            this.edgeAngle = getEdgeAngle(this.edge);
            this.state = 'perch';
            this.stateTimer = 1.6 + Math.random() * 1.8;
          } else {
            this.surface = 'page';
            this.state = 'page_perch';
            this.stateTimer = 1.6 + Math.random() * 1.8;
          }
          this.settle = null;
        }
        this.walkBlend += (0 - this.walkBlend) * Math.min(1, dt * 9);
        this.turnBend += (0 - this.turnBend) * Math.min(1, dt * 8);
        return;
      }

      this.stateTimer -= dt;

      // --- 3. CELEBRATE ---
      if (this.state === 'celebrate') {
        this.currentSpeed += (0 - this.currentSpeed) * Math.min(1, dt * 10);
        this.walkBlend += (0 - this.walkBlend) * Math.min(1, dt * 10);
        this.turnBend += (0 - this.turnBend) * Math.min(1, dt * 8);
        if (this.stateTimer <= 0) {
          this.state = (this.surface === 'page') ? 'page_perch' : 'perch';
          this.stateTimer = 1.8 + Math.random() * 2.0;
        }
        return;
      }

      // --- 4. SLEEP (Curled up gracefully on either edge or page) ---
      if (this.state === 'sleep') {
        this.currentSpeed = 0;
        this.walkBlend += (0 - this.walkBlend) * Math.min(1, dt * 8);
        this.turnBend += (0 - this.turnBend) * Math.min(1, dt * 6);
        if (this.stateTimer <= 0 && Math.random() < 0.018) {
          if (this.surface === 'page') {
            var wakeWp = this.pickSafePageWaypoint();
            this.targetX = wakeWp.x;
            this.targetY = wakeWp.y;
            this.state = 'page_crawl';
            this.stateTimer = 7.5;
          } else {
            this.state = 'patrol';
            this.stateTimer = 4.2 + Math.random() * 4.0;
          }
        }
        return;
      }

      // --- 5. SEAMLESS 3D ROLL: EDGE -> PAGE ---
      if (this.state === 'climb_onto_page' && this.climb) {
        var cl = this.climb;
        cl.t += dt;
        var p = clamp(cl.t / cl.duration, 0, 1);
        var s = smoothstep(p);
        this.surfaceBlend = lerp(cl.startBlend, cl.endBlend, s);
        this.x = lerp(cl.startX, cl.endX, s);
        this.y = lerp(cl.startY, cl.endY, s);
        this.heading = lerpAngle(this.heading, cl.targetHeading, Math.min(1, dt * 4.5));
        this.currentSpeed = lerp(this.currentSpeed, this.pageCruiseSpeed * 0.85, Math.min(1, dt * 5));
        if (p >= 1) {
          this.surface = 'page';
          this.surfaceBlend = 1;
          this.climb = null;
          this.state = 'page_crawl';
          this.stateTimer = 8.5;
        }
      }

      // --- 6. SEAMLESS 3D ROLL: PAGE -> EDGE ---
      else if (this.state === 'climb_onto_edge' && this.climb) {
        var ce = this.climb;
        ce.t += dt;
        var pe = clamp(ce.t / ce.duration, 0, 1);
        var se = smoothstep(pe);
        this.surfaceBlend = lerp(ce.startBlend, ce.endBlend, se);
        this.x = lerp(ce.startX, ce.endX, se);
        this.y = lerp(ce.startY, ce.endY, se);
        this.heading = lerpAngle(this.heading, ce.targetHeading, Math.min(1, dt * 6.5));
        this.currentSpeed = lerp(this.currentSpeed, this.edgeCruiseSpeed * 0.72, Math.min(1, dt * 5));
        if (pe >= 1) {
          this.surface = 'edge';
          this.surfaceBlend = 0;
          this.edge = ce.targetEdge;
          this.dir = ce.targetDir;
          this.visualDir = ce.targetDir;
          this.edgeAngle = getEdgeAngle(this.edge);
          this.heading = ce.targetHeading;
          this.x = ce.endX;
          this.y = ce.endY;
          this.climb = null;
          // Continue smoothly gliding along the newly landed edge!
          this.state = 'patrol';
          this.stateTimer = 3.2 + Math.random() * 3.5;
        }
      }

      // --- 7. TOP-DOWN PAGE STATES ---
      else if (this.surface === 'page') {
        this.surfaceBlend += (1 - this.surfaceBlend) * Math.min(1, dt * 8);

        if (this.state === 'page_perch') {
          this.currentSpeed += (0 - this.currentSpeed) * Math.min(1, dt * 7.5);
          if (this.roamArea === 'edges') {
            this.beginExitToEdge();
            return;
          }
          if (this.idleSeconds > 20) {
            this.state = 'sleep';
            this.stateTimer = 10;
            return;
          }
          // Gentle curious head look-around while resting on the page
          var curious = Math.sin(this.tick * 0.65) * 0.25;
          this.turnBend += (curious - this.turnBend) * Math.min(1, dt * 3.5);

          if (this.stateTimer <= 0) {
            if (this.pageTripsCount >= 3 || (this.pageTripsCount >= 2 && Math.random() < 0.55)) {
              this.beginExitToEdge();
            } else {
              var nextWp = this.pickSafePageWaypoint();
              this.targetX = nextWp.x;
              this.targetY = nextWp.y;
              this.pageTripsCount++;
              this.wanderSeed = Math.random() * Math.PI * 2;
              this.state = 'page_crawl';
              this.stateTimer = 9.0;
            }
          }
        } else if (this.state === 'page_crawl') {
          var dx = this.targetX - this.x;
          var dy = this.targetY - this.y;
          var dist = Math.hypot(dx, dy);

          if (dist < 12 || this.stateTimer <= 0) {
            if (this.exitingToEdge) {
              this.startClimbOntoEdge(this.exitingToEdge);
            } else {
              this.state = 'page_perch';
              this.stateTimer = 2.0 + Math.random() * 2.5;
            }
          } else {
            // Desired vector + gentle organic arc + soft repulsive avoidance around camera viewfinder
            var ux = dx / dist;
            var uy = dy / dist;
            var avoid = this.exitingToEdge ? { x: 0, y: 0 } : this.getAvoidanceForce(this.x, this.y);
            // Subtle organic sinusoidal meander when far from destination
            var arcWeight = this.exitingToEdge ? 0 : (clamp((dist - 40) / 140, 0, 1) * 0.28);
            var arcSway = Math.sin(this.tick * 0.55 + this.wanderSeed) * arcWeight;
            var steerX = ux - uy * arcSway + avoid.x;
            var steerY = uy + ux * arcSway + avoid.y;
            var desiredAngle = Math.atan2(steerY, steerX);

            // Cap maximum turn rate so Chroma arcs smoothly like a real reptile
            var angleDiff = normalizeAngle(desiredAngle - this.heading);
            var maxTurn = 2.75 * dt;
            var appliedTurn = clamp(angleDiff, -maxTurn, maxTurn);
            this.heading = normalizeAngle(this.heading + appliedTurn);

            // Smooth arrival deceleration + subtle natural chameleon stride surge
            var arrivalFactor = this.exitingToEdge ? clamp(dist / 32, 0.55, 1) : clamp(dist / 54, 0.24, 1);
            var turnSlowdown = 1 - Math.min(0.38, Math.abs(angleDiff) * 0.28);
            var cadenceSurge = 1 + 0.11 * Math.sin(this.walkPhase * 2);
            var targetSpeed = this.pageCruiseSpeed * arrivalFactor * turnSlowdown * cadenceSurge;
            this.currentSpeed += (targetSpeed - this.currentSpeed) * Math.min(1, dt * 5.2);

            var stepP = Math.min(dist + 2, this.currentSpeed * dt);
            var nx = clamp(this.x + Math.cos(this.heading) * stepP, b.edgeLeftX + 6, b.edgeRightX - 6);
            var ny = clamp(this.y + Math.sin(this.heading) * stepP, b.edgeTopY + 6, b.edgeBottomY - 6);
            this.x = nx;
            this.y = ny;

            // If target itself landed inside a newly activated keep-out box, pick a fresh safe target smoothly
            if (!this.exitingToEdge && this.isPointInKeepOut(this.targetX, this.targetY)) {
              var altWp = this.pickSafePageWaypoint();
              this.targetX = altWp.x;
              this.targetY = altWp.y;
            }
          }
        }
      }

      // --- 8. SIDE-PROFILE SCREEN EDGE STATES ---
      else {
        this.surfaceBlend += (0 - this.surfaceBlend) * Math.min(1, dt * 8);

        if (this.state === 'yaw_turn' && this.yawTurn) {
          var yt = this.yawTurn;
          yt.t += dt;
          var yp = clamp(yt.t / yt.duration, 0, 1);
          var ys = smoothstep(yp);
          this.visualDir = Math.cos(ys * Math.PI) * yt.fromDir;
          this.currentSpeed += (0 - this.currentSpeed) * Math.min(1, dt * 11);
          if (yp >= 1) {
            this.dir = yt.toDir;
            this.visualDir = yt.toDir;
            this.heading = getEdgeHeading(this.edge, this.dir);
            this.yawTurn = null;
            this.state = 'patrol';
            this.stateTimer = 3.2 + Math.random() * 3.8;
          }
        } else if (this.state === 'corner_turn' && this.corner) {
          var cn = this.corner;
          var targetCornerSpeed = this.edgeCruiseSpeed * 0.92;
          this.currentSpeed += (targetCornerSpeed - this.currentSpeed) * Math.min(1, dt * 6);
          var stepArc = this.currentSpeed * dt;
          cn.traveled += stepArc;
          var cp = clamp(cn.traveled / cn.arcLen, 0, 1);
          this.edgeAngle = cn.startAngle + cn.delta * cp;
          // Exact tangent quarter-circle path hugging the rounded corner!
          this.x = cn.pivotX - CORNER_RADIUS * Math.sin(this.edgeAngle);
          this.y = cn.pivotY + CORNER_RADIUS * Math.cos(this.edgeAngle);
          this.heading = this.dir >= 0 ? this.edgeAngle : normalizeAngle(this.edgeAngle + Math.PI);

          if (cp >= 1) {
            this.edge = cn.nextEdge;
            this.edgeAngle = getEdgeAngle(this.edge);
            this.heading = getEdgeHeading(this.edge, this.dir);
            this.clampToBounds();
            this.corner = null;
            this.state = 'patrol';
            if (this.stateTimer < 1.2) this.stateTimer = 2.4 + Math.random() * 2.8;
          }
        } else if (this.state === 'perch') {
          this.currentSpeed += (0 - this.currentSpeed) * Math.min(1, dt * 7.5);
          if (this.idleSeconds > 20) {
            this.state = 'sleep';
            this.stateTimer = 10;
            return;
          }
          if (this.stateTimer <= 0) {
            if (this.roamArea === 'all' && Math.random() < 0.46) {
              this.startClimbOntoPage();
            } else if (Math.random() < 0.30) {
              this.startEdgeReverse();
            } else {
              this.state = 'patrol';
              this.stateTimer = 3.2 + Math.random() * 4.0;
            }
          }
        } else if (this.state === 'patrol') {
          this.edgeAngle = getEdgeAngle(this.edge);
          this.heading = getEdgeHeading(this.edge, this.dir);
          this.visualDir = this.dir;

          // Subtle natural reptile stride surge + smooth acceleration
          var edgeCadence = 1 + 0.10 * Math.sin(this.walkPhase * 2);
          var desiredSpd = this.edgeCruiseSpeed * (this.edge === 'left' || this.edge === 'right' ? 0.9 : 1.0) * edgeCadence;
          this.currentSpeed += (desiredSpd - this.currentSpeed) * Math.min(1, dt * 5.0);

          var vx = Math.cos(this.heading);
          var vy = Math.sin(this.heading);
          this.x += vx * this.currentSpeed * dt;
          this.y += vy * this.currentSpeed * dt;

          // Keep feet locked to exact rim contact line & detect smooth corner tangent entry
          var hitCorner = false;
          if (this.edge === 'bottom') {
            this.y = b.edgeBottomY;
            if (this.dir > 0 && this.x >= b.cornerMaxX) { this.x = b.cornerMaxX; hitCorner = true; }
            else if (this.dir < 0 && this.x <= b.cornerMinX) { this.x = b.cornerMinX; hitCorner = true; }
          } else if (this.edge === 'right') {
            this.x = b.edgeRightX;
            if (this.dir > 0 && this.y <= b.cornerMinY) { this.y = b.cornerMinY; hitCorner = true; }
            else if (this.dir < 0 && this.y >= b.cornerMaxY) { this.y = b.cornerMaxY; hitCorner = true; }
          } else if (this.edge === 'top') {
            this.y = b.edgeTopY;
            if (this.dir > 0 && this.x <= b.cornerMinX) { this.x = b.cornerMinX; hitCorner = true; }
            else if (this.dir < 0 && this.x >= b.cornerMaxX) { this.x = b.cornerMaxX; hitCorner = true; }
          } else if (this.edge === 'left') {
            this.x = b.edgeLeftX;
            if (this.dir > 0 && this.y >= b.cornerMaxY) { this.y = b.cornerMaxY; hitCorner = true; }
            else if (this.dir < 0 && this.y <= b.cornerMinY) { this.y = b.cornerMinY; hitCorner = true; }
          }

          if (hitCorner) {
            // Smoothly arc around the 90-deg corner (78%) or perform a 3D yaw turnaround (22%)
            if (Math.random() < 0.78) {
              this.startCornerTurn(getNextEdgeForCorner(this.edge, this.dir));
            } else {
              this.startEdgeReverse();
            }
          } else if (this.stateTimer <= 0) {
            if (this.roamArea === 'all' && Math.random() < 0.52) {
              this.startClimbOntoPage();
            } else {
              this.state = 'perch';
              this.stateTimer = 2.0 + Math.random() * 2.6;
            }
          }
        }
      }

      // --- 9. STRIDE-LOCKED FOOT PHASE & SERPENTINE TURN-BEND KINEMATICS ---
      var movedDist = Math.hypot(this.x - prevX, this.y - prevY);
      if (movedDist > 0.02) {
        this.walkPhase += movedDist * 0.215;
      }
      var speedRatio = clamp((movedDist / Math.max(dt, 0.004)) / this.edgeCruiseSpeed, 0, 1);
      var targetWalkBlend = (this.state === 'patrol' || this.state === 'corner_turn' || this.state === 'page_crawl' || this.state === 'climb_onto_page' || this.state === 'climb_onto_edge')
        ? clamp(speedRatio * 1.15, 0.25, 1)
        : 0;
      this.walkBlend += (targetWalkBlend - this.walkBlend) * Math.min(1, dt * 8.5);

      if (this.state !== 'page_perch') {
        var angVel = normalizeAngle(this.heading - prevHeading) / Math.max(dt, 0.008);
        var desiredBend = clamp(angVel / 2.2, -1, 1);
        this.turnBend += (desiredBend - this.turnBend) * Math.min(1, dt * 7.5);
      }
    },

    renderFrame: function() {
      if (!this.ctx || !this.canvasEl) return;
      var ctx = this.ctx;
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var pal = this.getThemePalette();

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      var renderOpts = {
        tick: this.tick,
        walkPhase: this.walkPhase,
        walkBlend: this.walkBlend,
        sleepBlend: this.sleepBlend,
        dragLift: this.dragLift,
        turnBend: this.turnBend,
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
        isChristmas: this.isChristmas,
        showShadow: true
      };

      var sb = clamp(this.surfaceBlend, 0, 1);

      ctx.save();
      ctx.translate(HALF_CANVAS, HALF_CANVAS);

      if (sb <= 0.005) {
        // Pure Side Profile (edge walking, corner arcing, and smooth 3D yaw turnaround!)
        ctx.rotate(this.edgeAngle);
        var vDir = this.visualDir;
        var absV = Math.abs(vDir);
        var safeSx = (vDir >= 0 ? 1 : -1) * Math.max(0.16, absV);
        // Subtle 3D thickness bloom at midpoint of yaw turnaround
        var yawSy = 1 + (1 - Math.min(1, absV)) * 0.06;
        ctx.scale(safeSx, yawSy);
        drawChameleonSideLocal(ctx, renderOpts);
      } else if (sb >= 0.995) {
        // Pure Top-Down 3D Crawling on the Page
        ctx.rotate(this.heading);
        drawChameleonTopDownLocal(ctx, renderOpts);
      } else {
        // SEAMLESS 3D ROLL MORPH (Edge Side Profile <-> Top-Down Page View in aligned heading space!)
        ctx.rotate(this.heading);
        var sideAlpha = clamp(1 - sb * 1.12, 0, 1);
        var topAlpha = clamp(sb * 1.12, 0, 1);

        if (sideAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = sideAlpha;
          // 3D perspective foreshortening along the wall-normal axis as Chroma rolls onto the page
          ctx.scale(1, (this.dir >= 0 ? 1 : -1) * (1 - sb * 0.56));
          drawChameleonSideLocal(ctx, renderOpts);
          ctx.restore();
        }
        if (topAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = topAlpha;
          // Unfolds from edge-on into full bird's-eye top-down silhouette
          ctx.scale(1, 0.44 + 0.56 * sb);
          drawChameleonTopDownLocal(ctx, renderOpts);
          ctx.restore();
        }
      }
      ctx.restore();

      // Always render floating sleep Zzz upright in screen coordinates!
      if (this.sleepBlend >= 0.6) {
        drawSleepZzz(ctx, HALF_CANVAS, HALF_CANVAS, this.tick, this.sleepBlend, pal.accent);
      }

      ctx.restore();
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
        frameCounter++;
        // Crisp 30fps lightweight breathing when fully asleep; silky 60fps everywhere else
        if (self.state === 'sleep' && self.sleepBlend >= 0.99 && frameCounter % 2 !== 0) {
          self.animFrame = requestAnimationFrame(loop);
          return;
        }
        var dt = Math.min(0.065, Math.max(0.004, (now - self.lastTs) / 1000));
        self.lastTs = now;

        if (frameCounter % 15 === 0) {
          self.checkAutoDodge();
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
        this.surfaceBlend = 1;
        this.x = x;
        this.y = y;
        var wp = this.pickSafePageWaypoint();
        this.targetX = wp.x;
        this.targetY = wp.y;
        this.heading = Math.atan2(wp.y - y, wp.x - x);
        this.state = 'page_crawl';
        this.stateTimer = 7.0;
        this.positionActorDom();
        this.renderFrame();
      } else {
        this.startClimbOntoPage();
        this.renderFrame();
      }
    },

    returnToEdge: function(edgeName) {
      if (this.surface === 'page') {
        this.beginExitToEdge(edgeName || 'bottom');
      } else {
        this.snapToEdgeImmediate(edgeName || 'bottom');
        this.renderFrame();
      }
    },

    getState: function() {
      return {
        mode: this.mode,
        roamArea: this.roamArea,
        surface: this.surface,
        surfaceBlend: Number(this.surfaceBlend.toFixed(2)),
        state: this.state,
        edge: this.edge,
        dir: this.dir,
        x: Math.round(this.x),
        y: Math.round(this.y),
        angleDeg: Math.round((this.heading * 180) / Math.PI),
        sleepBlend: Number(this.sleepBlend.toFixed(2)),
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

    setRoamArea: function(area) {
      if (area !== 'all' && area !== 'edges') return;
      this.roamArea = area;
      try { localStorage.setItem(STORAGE_ROAM_AREA_KEY, area); } catch (e) {}
      if (area === 'edges' && (this.surface === 'page' || this.state === 'climb_onto_page')) {
        this.climb = null;
        this.beginExitToEdge();
      }
    },

    getRoamArea: function() {
      return this.roamArea;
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

    // Renders live Chroma cleanly into the Header docked badge canvas
    drawPreviewOnCanvas: function(canvas, tickVal, isChristmas, extraOpts) {
      if (!canvas) return;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = canvas.width / dpr;
      var h = canvas.height / dpr;
      var ex = extraOpts || {};
      var pal = this.getThemePalette();

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      var sc = Math.min(w / 62, h / 62) * 0.96;
      ctx.translate(w / 2 + 1, h / 2 + 1.5);
      ctx.scale(sc, sc);

      drawChameleonSideLocal(ctx, {
        tick: tickVal || 0,
        walkPhase: 0,
        walkBlend: 0,
        sleepBlend: 0,
        dragLift: 0,
        tongueProgress: ex.tongueProgress || 0,
        blink: ex.blink || 0,
        lookX: typeof ex.lookX === 'number' ? ex.lookX : 0.2,
        lookY: typeof ex.lookY === 'number' ? ex.lookY : 0,
        hopY: ex.hopY || 0,
        accent: pal.accent,
        accentBright: pal.accentBright,
        accentGlow: pal.accentGlow,
        holoColor: pal.holoColor,
        bodyMain: pal.bodyMain,
        bodyDark: pal.bodyDark,
        bodyHi: pal.bodyHi,
        armorDark: pal.armorDark,
        armorMid: pal.armorMid,
        isChristmas: Boolean(isChristmas || this.isChristmas),
        showShadow: false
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
