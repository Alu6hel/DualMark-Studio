/**
 * DualMark Studio — Autonomous Free-Roaming Cyber-Chameleon Mascot ("Chroma")
 *
 * Inspired by the DualMark cybernetic barcode/QR chameleon:
 * - Teal metallic carapace, glowing amber barcode dorsal crest, coiled QR tail,
 *   rotating camera-aperture iris eye, and holographic cyan checkmark tongue.
 * - Autonomously patrols safe UI perimeters (bottom nav rim, side edges, header ledge),
 *   auto-dodges modals/keyboard/camera, reacts to taps with tongue-zap + live compliance
 *   bubbles, supports drag-and-drop placement, and wears a festive Santa hat Dec 1–31.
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
  var CANVAS_W = 74;
  var CANVAS_H = 56;

  function drawChameleonSprite(ctx, w, h, dpr, opts) {
    var tick = opts.tick || 0;
    var walkPhase = opts.walkPhase || 0;
    var isWalking = Boolean(opts.isWalking);
    var isSleeping = Boolean(opts.isSleeping);
    var tongueProgress = opts.tongueProgress || 0; // 0..1
    var blink = opts.blink || 0; // 0..1
    var lookX = opts.lookX || 0;
    var lookY = opts.lookY || 0;
    var accent = opts.accent || '#F59E0B';
    var accentGlow = opts.accentGlow || 'rgba(245, 158, 11, 0.65)';
    var holoColor = opts.holoColor || '#38E8FF';
    var bodyMain = opts.bodyMain || '#1E6068';
    var bodyDark = opts.bodyDark || '#0F2E35';
    var bodyHi = opts.bodyHi || '#52C4C4';
    var isChristmas = Boolean(opts.isChristmas);
    var hopY = opts.hopY || 0;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Chameleon faces RIGHT in local coords (center ~37, 32)
    var bob = isWalking ? Math.abs(Math.sin(walkPhase * 2)) * -1.8 : Math.sin(tick * 1.4) * 0.6;
    var cy = 33 + bob + hopY;
    var cx = 36;

    // Ground contact shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx - 2, 48.5, 18, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- 1. COILED GLOWING QR TAIL (Left / Rear) ---
    var tailSway = isWalking ? Math.sin(walkPhase) * 0.14 : Math.sin(tick * 0.9) * 0.06;
    var coilTight = isSleeping ? 0.88 : 1.0;
    ctx.save();
    ctx.translate(cx - 15, cy + 4);
    ctx.rotate(tailSway);
    ctx.lineCap = 'round';

    // Outer dark armor tail stroke
    ctx.strokeStyle = bodyDark;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.bezierCurveTo(-5, 3, -14, 0, -14 * coilTight, -7 * coilTight);
    ctx.bezierCurveTo(-14 * coilTight, -13 * coilTight, -6 * coilTight, -14 * coilTight, -5 * coilTight, -8 * coilTight);
    ctx.bezierCurveTo(-4.5 * coilTight, -5.5 * coilTight, -8 * coilTight, -5 * coilTight, -9 * coilTight, -7.5 * coilTight);
    ctx.stroke();

    // Inner glowing amber QR-coil core
    ctx.strokeStyle = accent;
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 5;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([2.2, 1.8]);
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.bezierCurveTo(-5, 3, -14, 0, -14 * coilTight, -7 * coilTight);
    ctx.bezierCurveTo(-14 * coilTight, -13 * coilTight, -6 * coilTight, -14 * coilTight, -5 * coilTight, -8 * coilTight);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // --- 2. FAR LEGS (Behind Body) ---
    var legA = isWalking ? Math.sin(walkPhase) * 4.2 : 0;
    var legB = isWalking ? Math.sin(walkPhase + Math.PI) * 4.2 : 0;
    var liftA = isWalking ? Math.max(0, -Math.cos(walkPhase)) * 2.4 : 0;
    var liftB = isWalking ? Math.max(0, -Math.cos(walkPhase + Math.PI)) * 2.4 : 0;

    function drawLeg(hipX, hipY, swingX, liftY, isFar) {
      ctx.save();
      ctx.strokeStyle = isFar ? '#0B2329' : bodyDark;
      ctx.fillStyle = isFar ? '#144248' : bodyMain;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      var footX = hipX + swingX;
      var footY = 47 - liftY;
      var kneeX = (hipX + footX) / 2 + (isFar ? -1 : 1.2);
      var kneeY = hipY + 5 - liftY * 0.5;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      // Robotic chameleon zygodactyl foot clamp
      ctx.strokeStyle = isFar ? '#0E2E35' : bodyHi;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(footX - 2.6, footY);
      ctx.lineTo(footX + 3.0, footY);
      ctx.stroke();
      ctx.restore();
    }

    drawLeg(cx - 8, cy + 7, legB, liftB, true);
    drawLeg(cx + 7, cy + 7, legA, liftA, true);

    // --- 3. BARCODE DORSAL CREST (Glowing Amber Bars Along Back) ---
    ctx.save();
    var barWidths = [1.5, 2.4, 1.2, 2.6, 1.5, 2.2, 1.4, 2.0];
    var barPulse = 0.8 + 0.2 * Math.sin(tick * 2.2);
    ctx.shadowColor = accentGlow;
    ctx.shadowBlur = 6 * barPulse;
    for (var bi = 0; bi < barWidths.length; bi++) {
      var t = bi / (barWidths.length - 1);
      var bx = (cx - 12) + t * 21;
      var arch = Math.sin(t * Math.PI);
      var by = cy - 7 - arch * 5.5;
      var bh = 4.2 + arch * 3.8;
      ctx.fillStyle = (bi % 2 === 0) ? accent : '#FDE68A';
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-0.35 + t * 0.65);
      ctx.fillRect(-barWidths[bi] / 2, -bh * 0.6, barWidths[bi], bh);
      ctx.restore();
    }
    ctx.restore();

    // --- 4. METALLIC TEAL CARAPACE BODY ---
    ctx.save();
    var bodyGrad = ctx.createLinearGradient(cx - 14, cy - 12, cx + 14, cy + 12);
    bodyGrad.addColorStop(0, bodyHi);
    bodyGrad.addColorStop(0.45, bodyMain);
    bodyGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#071B20';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy + 5);
    ctx.quadraticCurveTo(cx - 13, cy - 10, cx + 1, cy - 10);
    ctx.quadraticCurveTo(cx + 12, cy - 9, cx + 14, cy + 2);
    ctx.quadraticCurveTo(cx + 11, cy + 10, cx - 2, cy + 9);
    ctx.quadraticCurveTo(cx - 11, cy + 9, cx - 15, cy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing circuit trace lines across flank
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 2);
    ctx.lineTo(cx - 3, cy + 2);
    ctx.lineTo(cx, cy - 2);
    ctx.lineTo(cx + 7, cy - 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 5);
    ctx.lineTo(cx + 3, cy + 5);
    ctx.stroke();
    ctx.restore();

    // --- 5. ARMORED HEAD & CASQUE HELMET ---
    ctx.save();
    var headGrad = ctx.createLinearGradient(cx + 6, cy - 14, cx + 22, cy + 6);
    headGrad.addColorStop(0, bodyHi);
    headGrad.addColorStop(0.55, bodyMain);
    headGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#071B20';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + 7, cy - 7);
    ctx.lineTo(cx + 11, cy - 14); // Signature chameleon casque crest
    ctx.lineTo(cx + 19, cy - 9);
    ctx.quadraticCurveTo(cx + 25, cy - 5, cx + 24, cy + 2);
    ctx.quadraticCurveTo(cx + 23, cy + 6, cx + 16, cy + 6);
    ctx.lineTo(cx + 8, cy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Jaw line accent
    ctx.strokeStyle = accent;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx + 13, cy + 3.5);
    ctx.lineTo(cx + 23, cy + 2.5);
    ctx.stroke();

    // --- 6. CAMERA-APERTURE IRIS EYE ---
    var eyeX = cx + 15.8;
    var eyeY = cy - 3.6;
    var eyeR = 5.0;

    // Eye socket bezel
    ctx.fillStyle = '#07151A';
    ctx.strokeStyle = bodyHi;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isSleeping || blink > 0.65) {
      // Closed sleepy amber arc eyelid
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY + 0.5, eyeR * 0.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      // Glowing aperture ring + pupil tracking pointer
      var px = eyeX + lookX * 1.4;
      var py = eyeY + lookY * 1.2;
      ctx.save();
      ctx.fillStyle = accent;
      ctx.shadowColor = accentGlow;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(px, py, eyeR * 0.68, 0, Math.PI * 2);
      ctx.fill();

      // Mechanical shutter pupil
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#061116';
      ctx.beginPath();
      ctx.arc(px, py, eyeR * 0.34, 0, Math.PI * 2);
      ctx.fill();

      // Tiny specular lens gleam
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px - 1.1, py - 1.1, 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- 7. SECRET CHRISTMAS SANTA HAT (Dec 1 – Dec 31 ONLY) ---
    if (isChristmas) {
      ctx.save();
      ctx.translate(cx + 12, cy - 13);
      ctx.rotate(-0.18);
      // Crimson cap cone
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-6, 2);
      ctx.quadraticCurveTo(0, -10, 9, -7);
      ctx.quadraticCurveTo(4, -2, 5, 2);
      ctx.closePath();
      ctx.fill();
      // White plush brim
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-7, 0.5, 13, 3.2, 1.6) : ctx.rect(-7, 0.5, 13, 3.2);
      ctx.fill();
      // Golden/white pom-pom
      ctx.fillStyle = '#FFF7E0';
      ctx.beginPath();
      ctx.arc(9.2, -6.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- 8. HOLOGRAPHIC CYAN CHECKMARK TONGUE ZAP ---
    if (tongueProgress > 0.02) {
      var reach = 14 * Math.sin(tongueProgress * Math.PI);
      ctx.save();
      ctx.strokeStyle = holoColor;
      ctx.fillStyle = 'rgba(56, 232, 255, 0.25)';
      ctx.shadowColor = holoColor;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      // Tongue arc
      ctx.beginPath();
      ctx.moveTo(cx + 22, cy + 3);
      ctx.quadraticCurveTo(cx + 25 + reach * 0.5, cy + 5.5, cx + 23 + reach, cy + 2);
      ctx.stroke();

      // Holographic checkmark receipt tip
      if (reach > 5) {
        var tx = cx + 23 + reach;
        var ty = cy + 1;
        ctx.fillStyle = 'rgba(56, 232, 255, 0.28)';
        ctx.strokeStyle = holoColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(tx - 4, ty - 5, 10, 10, 2) : ctx.rect(tx - 4, ty - 5, 10, 10);
        ctx.fill();
        ctx.stroke();
        // Checkmark inside hologram
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx - 1.5, ty);
        ctx.lineTo(tx + 0.5, ty + 2);
        ctx.lineTo(tx + 3.8, ty - 2.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    // --- 9. NEAR LEGS (In Front of Body) ---
    drawLeg(cx - 6, cy + 7, legA, liftA, false);
    drawLeg(cx + 9, cy + 7, legB, liftB, false);

    // Sleeping "z" micro-indicator
    if (isSleeping) {
      var zFloat = (tick * 0.7) % 1;
      ctx.save();
      ctx.fillStyle = accent;
      ctx.globalAlpha = 1 - zFloat;
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.fillText('z', cx + 21 + zFloat * 3, cy - 11 - zFloat * 6);
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // FREE-ROAMING AUTONOMOUS CHAMELEON CONTROLLER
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

    // Motion & State Machine
    state: 'perch', // 'patrol' | 'perch' | 'sleep' | 'celebrate' | 'drag'
    edge: 'bottom', // 'bottom' | 'right' | 'left' | 'top'
    x: 120,
    y: 0,
    facing: 1, // 1 = forward along edge, -1 = backward
    speed: 36, // px/sec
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

    // Drag tracking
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
      actor.setAttribute('aria-label', 'Chroma DualMark Chameleon Mascot — Tap for status or drag to reposition');
      actor.title = 'Tap Chroma for compliance status, or drag to any edge';

      var canvas = document.createElement('canvas');
      canvas.id = 'canvas-chameleon-roamer';
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(CANVAS_W * dpr);
      canvas.height = Math.round(CANVAS_H * dpr);
      canvas.style.width = CANVAS_W + 'px';
      canvas.style.height = CANVAS_H + 'px';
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
        minX: 38,
        maxX: Math.max(42, vw - 38),
        minY: topRim + 38,
        maxY: Math.max(topRim + 42, bottomRim - 38)
      };
    },

    snapToInitialPerch: function() {
      var b = this.getSafeBounds();
      this.edge = 'bottom';
      this.x = Math.max(b.minX, b.vw - 74);
      this.y = b.bottomRim;
      this.facing = -1;
      this.state = 'perch';
      this.stateTimer = 2.6;
      this.positionActorDom();
    },

    getThemePalette: function() {
      if (this.isChristmas) {
        return {
          accent: '#F5C25B',
          accentGlow: 'rgba(245, 194, 91, 0.72)',
          holoColor: '#6EE7B7',
          bodyMain: '#185A52',
          bodyDark: '#0A2925',
          bodyHi: '#4ED3C0'
        };
      }
      if (!this.compliance.isCompliant) {
        return {
          accent: '#EF4444',
          accentGlow: 'rgba(239, 68, 68, 0.75)',
          holoColor: '#FCA5A5',
          bodyMain: '#1E5B63',
          bodyDark: '#0E2D33',
          bodyHi: '#4EB5BE'
        };
      }
      if (this.activeTheme === 'theme-mascot-cyber') {
        return {
          accent: '#00F0FF',
          accentGlow: 'rgba(0, 240, 255, 0.72)',
          holoColor: '#38BDF8',
          bodyMain: '#175469',
          bodyDark: '#092330',
          bodyHi: '#56D6E8'
        };
      }
      if (this.activeTheme === 'theme-light' || this.activeTheme === 'theme-outdoor') {
        return {
          accent: '#D97706',
          accentGlow: 'rgba(217, 119, 6, 0.55)',
          holoColor: '#0EA5E9',
          bodyMain: '#1A5E65',
          bodyDark: '#0D2F35',
          bodyHi: '#3DAEB4'
        };
      }
      return {
        accent: '#F59E0B',
        accentGlow: 'rgba(245, 158, 11, 0.70)',
        holoColor: '#38E8FF',
        bodyMain: '#1E6068',
        bodyDark: '#0F2E35',
        bodyHi: '#52C4C4'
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
          self.y = Math.max(b.topRim + 16, Math.min(b.bottomRim, self.drag.origY + dy));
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
          self.snapToNearestEdge();
          self.state = 'perch';
          self.stateTimer = 2.0;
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

      // Eye tracking + wake on user interaction
      window.addEventListener('pointermove', function(e) {
        if (self.mode !== 'roaming' || self.isHidden) return;
        var dx = e.clientX - self.x;
        var dy = e.clientY - self.y;
        self.targetLookX = Math.max(-1, Math.min(1, dx / 220)) * self.facing;
        self.targetLookY = Math.max(-1, Math.min(1, dy / 220));
      }, { passive: true });

      window.addEventListener('pointerdown', function() {
        self.idleSeconds = 0;
        if (self.state === 'sleep') {
          self.state = 'perch';
          self.stateTimer = 2.2;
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

    snapToNearestEdge: function() {
      var b = this.getSafeBounds();
      var dBottom = Math.abs(this.y - b.bottomRim);
      var dTop = Math.abs(this.y - b.topRim);
      var dLeft = Math.abs(this.x - 16);
      var dRight = Math.abs(this.x - (b.vw - 16));
      var minD = Math.min(dBottom, dTop, dLeft, dRight);

      if (minD === dBottom) {
        this.edge = 'bottom';
        this.y = b.bottomRim;
        this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
      } else if (minD === dLeft) {
        this.edge = 'left';
        this.x = 12;
        this.y = Math.max(b.minY, Math.min(b.maxY, this.y));
      } else if (minD === dRight) {
        this.edge = 'right';
        this.x = b.vw - 12;
        this.y = Math.max(b.minY, Math.min(b.maxY, this.y));
      } else {
        this.edge = 'top';
        this.y = b.topRim;
        this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
      }
      this.positionActorDom();
    },

    clampToBounds: function() {
      var b = this.getSafeBounds();
      if (this.edge === 'bottom') {
        this.y = b.bottomRim;
        this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
      } else if (this.edge === 'top') {
        this.y = b.topRim;
        this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
      } else if (this.edge === 'left') {
        this.x = 12;
        this.y = Math.max(b.minY, Math.min(b.maxY, this.y));
      } else if (this.edge === 'right') {
        this.x = b.vw - 12;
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
      var keyboardOpen = window.visualViewport && (window.innerHeight - window.visualViewport.height > 150);
      var scannerVideo = document.getElementById('scanner-video');
      var scannerRunning = scannerVideo && scannerVideo.style.display !== 'none';
      var shouldDodge = Boolean(modalOpen || keyboardOpen || scannerRunning);
      if (shouldDodge !== this.isModalDodging) {
        this.isModalDodging = shouldDodge;
        this.overlayEl.classList.toggle('chameleon-dodged', shouldDodge);
        if (shouldDodge) this.hideBubble();
      }
    },

    onTap: function() {
      this.idleSeconds = 0;
      this.state = 'celebrate';
      this.stateTimer = 1.6;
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
      var tips = [];
      if (this.isChristmas) {
        tips.push('🎄 Happy Holidays! ' + mm + 'mm Sunrise 2027 ready.');
      }
      if (!this.compliance.isCompliant) {
        tips.push('⚠ Clearance ' + mm + 'mm (<50mm) — tap 50mm tab to snap!');
      } else {
        tips.push('✓ ' + mm + 'mm Verified — GS1 Sunrise 2027 clear!');
      }
      tips.push('🦎 Chroma: Drag me to any screen edge!');
      tips.push('⚡ 1-Tap Master Bundle exports PDF/X-4 + SVG + Proof.');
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
      var bw = Math.min(230, b.vw - 24);
      var bx = Math.max(12, Math.min(b.vw - bw - 12, this.x - bw / 2));
      var by = (this.edge === 'top') ? (this.y + 44) : Math.max(b.topRim + 8, this.y - 78);
      this.bubbleEl.style.left = Math.round(bx) + 'px';
      this.bubbleEl.style.top = Math.round(by) + 'px';
      this.bubbleEl.style.maxWidth = bw + 'px';
    },

    positionActorDom: function() {
      if (!this.actorEl) return;
      var rot = 0;
      var scaleX = this.facing;
      var offsetX = -CANVAS_W / 2;
      var offsetY = -CANVAS_H + 8;

      if (this.edge === 'bottom') {
        rot = 0;
        offsetY = -CANVAS_H + 8;
      } else if (this.edge === 'top') {
        rot = 180;
        scaleX = -this.facing;
        offsetY = -8;
      } else if (this.edge === 'left') {
        rot = 90;
        offsetX = -CANVAS_W / 2 + 16;
        offsetY = -CANVAS_H / 2;
      } else if (this.edge === 'right') {
        rot = -90;
        offsetX = -CANVAS_W / 2 - 16;
        offsetY = -CANVAS_H / 2;
      }

      if (this.state === 'drag') {
        rot = 0;
        offsetX = -CANVAS_W / 2;
        offsetY = -CANVAS_H / 2;
      }

      this.actorEl.style.transform =
        'translate3d(' + Math.round(this.x + offsetX) + 'px, ' + Math.round(this.y + offsetY) + 'px, 0) ' +
        'rotate(' + rot + 'deg) scaleX(' + scaleX + ')';

      if (this.bubbleEl && this.bubbleEl.classList.contains('visible')) {
        this.positionBubble();
      }
    },

    updateBehavior: function(dt) {
      this.tick += dt * 2.5;
      this.idleSeconds += dt;
      this.lookX += (this.targetLookX - this.lookX) * Math.min(1, dt * 8);
      this.lookY += (this.targetLookY - this.lookY) * Math.min(1, dt * 8);

      // Blinking
      var now = Date.now();
      if (now > this.nextBlink) {
        this.blink = 1.0;
        this.nextBlink = now + 2600 + Math.random() * 3200;
      }
      if (this.blink > 0) {
        this.blink = Math.max(0, this.blink - dt * 5.5);
      }

      // Tongue zap & celebratory hop decay
      if (this.tongueTimer > 0) {
        this.tongueTimer = Math.max(0, this.tongueTimer - dt * 1.4);
      }
      if (this.hopPhase > 0) {
        this.hopPhase = Math.max(0, this.hopPhase - dt * 2.4);
      }

      if (this.state === 'drag') return;

      this.stateTimer -= dt;
      var b = this.getSafeBounds();

      if (this.state === 'celebrate') {
        if (this.stateTimer <= 0) {
          this.state = 'perch';
          this.stateTimer = 2.0 + Math.random() * 2.0;
        }
        return;
      }

      if (this.state === 'sleep') {
        if (this.stateTimer <= 0 && Math.random() < 0.02) {
          this.state = 'patrol';
          this.stateTimer = 4 + Math.random() * 4;
        }
        return;
      }

      if (this.state === 'perch') {
        if (this.idleSeconds > 20) {
          this.state = 'sleep';
          this.stateTimer = 10;
          return;
        }
        if (this.stateTimer <= 0) {
          this.state = 'patrol';
          this.stateTimer = 3.5 + Math.random() * 4.5;
          if (Math.random() < 0.35) this.facing = -this.facing;
        }
        return;
      }

      // Patrol movement along current safe edge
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
              this.x = b.vw - 12;
              this.y = b.maxY;
              this.facing = -1; // climb upward
            } else {
              this.facing = -1;
            }
          } else if (this.x <= b.minX) {
            this.x = b.minX;
            if (Math.random() < 0.55) {
              this.edge = 'left';
              this.x = 12;
              this.y = b.maxY;
              this.facing = -1; // climb upward
            } else {
              this.facing = 1;
            }
          }
        } else if (this.edge === 'right') {
          this.x = b.vw - 12;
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
          this.x = 12;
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
            this.x = 12;
            this.y = b.minY;
            this.facing = 1;
          } else if (this.x >= b.maxX) {
            this.edge = 'right';
            this.x = b.vw - 12;
            this.y = b.minY;
            this.facing = 1;
          }
        }

        if (this.stateTimer <= 0) {
          this.state = 'perch';
          this.stateTimer = 2.5 + Math.random() * 3.5;
        }
      }
    },

    renderFrame: function() {
      if (!this.ctx || !this.canvasEl) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var pal = this.getThemePalette();
      drawChameleonSprite(this.ctx, CANVAS_W, CANVAS_H, dpr, {
        tick: this.tick,
        walkPhase: this.walkPhase,
        isWalking: this.state === 'patrol',
        isSleeping: this.state === 'sleep',
        tongueProgress: this.tongueTimer,
        blink: this.blink,
        lookX: this.lookX,
        lookY: this.lookY,
        hopY: this.hopPhase > 0 ? -Math.sin(this.hopPhase * Math.PI) * 7 : 0,
        accent: pal.accent,
        accentGlow: pal.accentGlow,
        holoColor: pal.holoColor,
        bodyMain: pal.bodyMain,
        bodyDark: pal.bodyDark,
        bodyHi: pal.bodyHi,
        isChristmas: this.isChristmas
      });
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

        // Periodic modal/keyboard dodge check (~4x/sec)
        if (frameCounter % 15 === 0) {
          self.checkAutoDodge();
        }

        // Throttle to ~10fps when sleeping to save battery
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
      var sx = w / CANVAS_W;
      var sy = h / CANVAS_H;
      var sc = Math.min(sx, sy);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.translate((canvas.width - CANVAS_W * dpr * sc) / 2, (canvas.height - CANVAS_H * dpr * sc) / 2);
      ctx.scale(sc, sc);
      var pal = this.getThemePalette();
      drawChameleonSprite(ctx, CANVAS_W, CANVAS_H, dpr, {
        tick: tickVal || 0,
        walkPhase: 0,
        isWalking: false,
        isSleeping: false,
        tongueProgress: 0,
        blink: 0,
        lookX: 0.2,
        lookY: 0,
        accent: pal.accent,
        accentGlow: pal.accentGlow,
        holoColor: pal.holoColor,
        bodyMain: pal.bodyMain,
        bodyDark: pal.bodyDark,
        bodyHi: pal.bodyHi,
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
