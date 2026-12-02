import { COLORS } from '../config/colors.js';
import { GAME_CONFIG } from '../config/gameConfig.js';
import { BRANCH_STATE } from '../entities/BranchObstacle.js';
import { degToRad } from '../physics/Reflection.js';

/**
 * Multi-layered HTML5 Canvas renderer for the 540x960 Botanical Pastel Luxury diorama.
 */
export class Renderer {
  constructor(canvas, spriteManager = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = spriteManager;
    this.worldWidth = GAME_CONFIG.WORLD_WIDTH;
    this.worldHeight = GAME_CONFIG.WORLD_HEIGHT;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    if (!this.canvas || typeof window === 'undefined') return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.worldWidth * this.dpr);
    this.canvas.height = Math.round(this.worldHeight * this.dpr);
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * this.worldWidth,
      y: ((clientY - rect.top) / rect.height) * this.worldHeight
    };
  }

  render(state, { camera, particles, animations } = {}) {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const shake = camera ? camera.getShakeOffset() : { x: 0, y: 0 };
    const px = camera ? camera.smoothParallaxX : 0;
    const py = camera ? camera.smoothParallaxY : 0;

    // LAYER 1: Warm ivory atmosphere, sunlight, distant hills, and parallax bonsai backdrop
    this._drawBackground(ctx, px, py);

    ctx.save();
    ctx.translate(shake.x, shake.y);

    // Background decorations (bonsai silhouettes, bridges, lanterns)
    this._drawDecorations(ctx, state.decorations, animations, px, py);

    // LAYER 2: Stone terraces, reservoirs, and cisterns
    this._drawTerraces(ctx, state.terraces);
    this._drawReservoirs(ctx, state.reservoirs);
    this._drawCisterns(ctx, state.cisterns);

    // LAYER 3: Mechanical objects & branch obstacles
    this._drawBumpers(ctx, state.bumpers);
    this._drawBranches(ctx, state.branches, animations);
    this._drawPumps(ctx, state.pumps, state);

    // LAYER 4: Water parcels & particles
    this._drawParcels(ctx, state.parcels);
    if (particles) {
      particles.render(ctx);
    }

    // Selection gizmo & rotation ring on top for clear mobile touch feedback
    this._drawSelectionGizmo(ctx, state.getSelectedEntity());

    // LAYER 5: Ambient drifting blossoms & soft botanical frame
    if (animations) {
      animations.renderAmbientLeaves(ctx);
    }

    ctx.restore();
    ctx.restore();
  }

  _drawBackground(ctx, px, py) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.worldHeight);
    grad.addColorStop(0, COLORS.ivory);
    grad.addColorStop(0.55, '#FAF3E6');
    grad.addColorStop(1, '#F3EAD9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);

    // Top-left warm morning sunlight halo
    const sunGrad = ctx.createRadialGradient(85 + px * 0.3, 90 + py * 0.3, 18, 85, 90, 250);
    sunGrad.addColorStop(0, 'rgba(243, 216, 138, 0.42)');
    sunGrad.addColorStop(0.6, 'rgba(245, 185, 156, 0.14)');
    sunGrad.addColorStop(1, 'rgba(255, 248, 237, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);

    // Distant serene sage hills (subtle parallax)
    ctx.save();
    ctx.translate(px * 0.4, py * 0.3);
    ctx.fillStyle = 'rgba(168, 185, 154, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-20, 740);
    ctx.quadraticCurveTo(130, 650, 280, 725);
    ctx.quadraticCurveTo(420, 785, 560, 690);
    ctx.lineTo(560, 980);
    ctx.lineTo(-20, 980);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(168, 185, 154, 0.32)';
    ctx.beginPath();
    ctx.moveTo(-20, 825);
    ctx.quadraticCurveTo(180, 770, 340, 825);
    ctx.quadraticCurveTo(460, 860, 560, 800);
    ctx.lineTo(560, 980);
    ctx.lineTo(-20, 980);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle shoji-frame border inside canvas
    ctx.strokeStyle = 'rgba(57, 58, 50, 0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, this.worldWidth - 16, this.worldHeight - 16);
  }

  _drawDecorations(ctx, decorations, animations, px, py) {
    for (const dec of decorations) {
      if (dec.type === 'bonsai') {
        this._drawBonsaiTree(ctx, dec, animations, px * 0.65, py * 0.5);
      } else if (dec.type === 'lantern') {
        this._drawGardenLantern(ctx, dec.x, dec.y, dec.scale || 1);
      } else if (dec.type === 'bridge') {
        this._drawWoodenBridge(ctx, dec.x, dec.y, dec.width || 100);
      }
    }
  }

  _drawBonsaiTree(ctx, dec, animations, ox, oy) {
    const sway = animations ? animations.getSwayAngle(dec.x * 0.02, 0.03) : 0;
    const scale = dec.scale || 1;
    ctx.save();
    ctx.translate(dec.x + ox, dec.y + oy);
    ctx.scale((dec.flip ? -1 : 1) * scale, scale);
    ctx.rotate(sway);

    // Ceramic bonsai tray pot
    ctx.fillStyle = COLORS.terracotta;
    ctx.strokeStyle = COLORS.charcoal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-34, 42, 68, 18, 6);
    ctx.fill();
    ctx.stroke();

    // Winding trunk
    ctx.strokeStyle = COLORS.woodDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-4, 42);
    ctx.bezierCurveTo(-18, 18, 16, 4, 4, -22);
    ctx.stroke();

    // Foliage pads (deep moss & sage with muted lavender flowers)
    const pads = [
      { x: -24, y: -8, rx: 28, ry: 15, c: COLORS.moss },
      { x: 18, y: -22, rx: 32, ry: 17, c: COLORS.moss },
      { x: -2, y: -36, rx: 26, ry: 14, c: COLORS.sage }
    ];
    for (const pad of pads) {
      ctx.fillStyle = pad.c;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(pad.x, pad.y, pad.rx, pad.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Muted lavender blossoms
    const blossoms = [
      [-28, -12],
      [-15, -4],
      [14, -28],
      [28, -18],
      [0, -40]
    ];
    for (const [bx, by] of blossoms) {
      ctx.fillStyle = COLORS.lavender;
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawGardenLantern(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = COLORS.stoneMid;
    ctx.strokeStyle = COLORS.charcoal;
    ctx.lineWidth = 1.6;

    // Pedestal
    ctx.beginPath();
    ctx.roundRect(-10, -2, 20, 26, 4);
    ctx.fill();
    ctx.stroke();

    // Warm paper lantern chamber
    ctx.fillStyle = COLORS.butter;
    ctx.beginPath();
    ctx.roundRect(-11, -20, 22, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Curved stone roof
    ctx.fillStyle = COLORS.stoneDark;
    ctx.beginPath();
    ctx.moveTo(-18, -20);
    ctx.quadraticCurveTo(0, -35, 18, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawWoodenBridge(ctx, x, y, width) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = COLORS.charcoal;
    ctx.fillStyle = COLORS.woodLight;
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(-width * 0.5, 4);
    ctx.quadraticCurveTo(0, -14, width * 0.5, 4);
    ctx.lineTo(width * 0.5, 12);
    ctx.quadraticCurveTo(0, -4, -width * 0.5, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Handrail posts
    for (let i = -2; i <= 2; i++) {
      const px = (i / 2) * (width * 0.4);
      const arch = -6 * (1 - (i * i) / 5);
      ctx.fillStyle = COLORS.woodDark;
      ctx.fillRect(px - 2, arch - 12, 4, 14);
    }
    ctx.restore();
  }

  _drawTerraces(ctx, terraces) {
    for (const t of terraces) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(degToRad(t.angle || 0));

      const hw = t.width * 0.5;
      const hh = t.height * 0.5;

      // Soft shadow
      ctx.fillStyle = 'rgba(57, 58, 50, 0.1)';
      ctx.beginPath();
      ctx.roundRect(-hw + 3, -hh + 5, t.width, t.height, 8);
      ctx.fill();

      // Stone base
      ctx.fillStyle = COLORS.stoneLight;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, t.width, t.height, 8);
      ctx.fill();
      ctx.stroke();

      // Top moss cap
      ctx.fillStyle = COLORS.sage;
      ctx.beginPath();
      ctx.roundRect(-hw + 2, -hh, t.width - 4, Math.min(10, t.height * 0.45), [7, 7, 3, 3]);
      ctx.fill();

      ctx.restore();
    }
  }

  _drawReservoirs(ctx, reservoirs) {
    for (const r of reservoirs) {
      ctx.save();
      ctx.translate(r.x, r.y);
      const hw = r.width * 0.5;
      const hh = r.height * 0.5;

      // Stone basin outer rim
      ctx.fillStyle = COLORS.stoneMid;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, r.width, r.height, 12);
      ctx.fill();
      ctx.stroke();

      // Inner hollowed basin
      ctx.fillStyle = '#EAE2D3';
      ctx.beginPath();
      ctx.roundRect(-hw + 6, -hh + 6, r.width - 12, r.height - 12, 8);
      ctx.fill();

      // Water volume inside reservoir
      const fillH = Math.max(4, (r.height - 14) * r.fillRatio);
      if (r.currentWater > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-hw + 6, -hh + 6, r.width - 12, r.height - 12, 8);
        ctx.clip();

        const waterTop = hh - 6 - fillH;
        ctx.fillStyle = COLORS.waterCore;
        ctx.beginPath();
        ctx.moveTo(-hw + 6, hh);
        for (let x = -hw + 6; x <= hw - 6; x += 10) {
          const wave = Math.sin(r.ripplePhase + x * 0.08) * 2.2;
          ctx.lineTo(x, waterTop + wave);
        }
        ctx.lineTo(hw - 6, hh);
        ctx.closePath();
        ctx.fill();

        // Top foam highlight
        ctx.strokeStyle = COLORS.waterLight;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = -hw + 8; x <= hw - 8; x += 10) {
          const wave = Math.sin(r.ripplePhase + x * 0.08) * 2.2;
          if (x === -hw + 8) ctx.moveTo(x, waterTop + wave);
          else ctx.lineTo(x, waterTop + wave);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Count pill above/below reservoir
      ctx.fillStyle = COLORS.ivory;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-24, hh - 10, 48, 20, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.charcoal;
      ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${r.currentWater}/${r.maxWater}`, 0, hh);

      ctx.restore();
    }
  }

  _drawCisterns(ctx, cisterns) {
    for (const c of cisterns) {
      ctx.save();
      ctx.translate(c.x, c.y);
      const hw = c.width * 0.5;
      const hh = c.height * 0.5;

      // Soft completion halo
      if (c.completed) {
        ctx.fillStyle = COLORS.butterGlow;
        ctx.beginPath();
        ctx.roundRect(-hw - 7, -hh - 7, c.width + 14, c.height + 14, 16);
        ctx.fill();
      }

      // Carved stone cistern body
      ctx.fillStyle = COLORS.stoneLight;
      ctx.strokeStyle = c.completed ? COLORS.moss : COLORS.charcoal;
      ctx.lineWidth = c.completed ? 2.6 : 2.2;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, c.width, c.height, 12);
      ctx.fill();
      ctx.stroke();

      // Inner cavity
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-hw + 6, -hh + 6, c.width - 12, c.height - 12, 8);
      ctx.clip();

      ctx.fillStyle = '#E6DDD0';
      ctx.fillRect(-hw + 6, -hh + 6, c.width - 12, c.height - 12);

      // Live water fill up to maxCapacity
      const visualRatio = Math.min(1, c.currentWater / Math.max(1, c.maxCapacity));
      const fillH = (c.height - 12) * visualRatio;
      if (fillH > 0) {
        const topY = hh - 6 - fillH;
        const amp = 1.6 + c.rippleIntensity * 3.5;
        ctx.fillStyle = c.completed ? COLORS.waterDeep : COLORS.waterCore;
        ctx.beginPath();
        ctx.moveTo(-hw + 6, hh);
        for (let x = -hw + 6; x <= hw - 6; x += 8) {
          ctx.lineTo(x, topY + Math.sin(c.ripplePhase + x * 0.14) * amp);
        }
        ctx.lineTo(hw - 6, hh);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = COLORS.white;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = -hw + 8; x <= hw - 8; x += 8) {
          const wy = topY + Math.sin(c.ripplePhase + x * 0.14) * amp;
          if (x === -hw + 8) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }

      // Target water threshold dashed marker
      const reqRatio = Math.min(1, c.requiredWater / Math.max(1, c.maxCapacity));
      const reqY = hh - 6 - (c.height - 12) * reqRatio;
      ctx.strokeStyle = COLORS.butter;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(-hw + 6, reqY);
      ctx.lineTo(hw - 6, reqY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Rebound-required splash-guard indicator at rim
      if (c.directRejectTimer > 0) {
        ctx.fillStyle = COLORS.peach;
        ctx.strokeStyle = COLORS.charcoal;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-48, -hh - 26, 96, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = COLORS.charcoal;
        ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BOUNCE FIRST!', 0, -hh - 16);
      }

      // Lotus completion emblem or progress badge
      ctx.fillStyle = c.completed ? COLORS.butter : COLORS.ivory;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-26, hh - 10, 52, 20, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.charcoal;
      ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${c.currentWater}/${c.requiredWater}`, 0, hh);

      ctx.restore();
    }
  }

  _drawBumpers(ctx, bumpers) {
    for (const b of bumpers) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(degToRad(b.angle));
      const hw = b.width * 0.5;
      const hh = b.height * 0.5;

      // Selection / hint glow
      if (b.selected || b.highlighted) {
        ctx.fillStyle = b.highlighted ? COLORS.butterGlow : COLORS.peachGlow;
        ctx.beginPath();
        ctx.roundRect(-hw - 6, -hh - 6, b.width + 12, b.height + 12, 12);
        ctx.fill();
      }

      // Shadow
      ctx.fillStyle = 'rgba(57, 58, 50, 0.14)';
      ctx.beginPath();
      ctx.roundRect(-hw + 2, -hh + 4, b.width, b.height, 8);
      ctx.fill();

      // Terracotta bumper body
      ctx.fillStyle = b.flashTimer > 0 ? COLORS.peach : COLORS.terracotta;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, b.width, b.height, 8);
      ctx.fill();
      ctx.stroke();

      // Top highlight strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.roundRect(-hw + 5, -hh + 2.5, b.width - 10, 4, 2);
      ctx.fill();

      // Center brass pivot pin
      ctx.fillStyle = COLORS.butter;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawBranches(ctx, branches, animations) {
    for (const br of branches) {
      const seg = br.getWorldSegment();
      ctx.save();

      // Warning pulse aura before growing branch extends
      if (br.state === BRANCH_STATE.WARNING) {
        ctx.strokeStyle = `rgba(245, 185, 156, ${0.45 + br.warningPulse * 0.45})`;
        ctx.lineWidth = br.thickness + 14;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }

      if (br.selected || br.highlighted) {
        ctx.strokeStyle = br.highlighted ? COLORS.butterGlow : COLORS.peachGlow;
        ctx.lineWidth = br.thickness + 10;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }

      // Organic bark outline & fill
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = br.thickness + 4;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      ctx.strokeStyle = br.isPruned ? COLORS.stoneMid : COLORS.woodDark;
      ctx.lineWidth = br.thickness;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Moss/leaf crown at knot tip
      if (!br.isPruned) {
        const sway = animations ? animations.getSwayAngle(br.x * 0.05, 1.5) : 0;
        ctx.fillStyle = br.variant === 'rotating' ? COLORS.terracotta : COLORS.moss;
        ctx.strokeStyle = COLORS.charcoal;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(seg.x2, seg.y2 + sway, br.thickness * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Prunable blossom marker
        if (br.prunable) {
          ctx.fillStyle = COLORS.lavender;
          ctx.beginPath();
          ctx.arc((seg.x1 + seg.x2) * 0.5, (seg.y1 + seg.y2) * 0.5, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Base pivot knot
      ctx.fillStyle = COLORS.woodLight;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(seg.x1, seg.y1, br.thickness * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawPumps(ctx, pumps, state) {
    for (const pump of pumps) {
      const rad = degToRad(pump.angle);
      const half = pump.length * 0.5;
      const r = pump.radius;

      ctx.save();
      ctx.translate(pump.x, pump.y);
      ctx.rotate(rad);

      // Selection / hint glow
      if (pump.selected || pump.highlighted) {
        ctx.fillStyle = pump.highlighted ? COLORS.butterGlow : COLORS.peachGlow;
        ctx.beginPath();
        ctx.roundRect(-half - 8, -r - 8, pump.length + 16, r * 2 + 16, 16);
        ctx.fill();
      }

      // Short subtle outlet aim preview dots (shows launch direction without solving bounce)
      if (pump.selected || pump.active) {
        ctx.fillStyle = pump.active ? 'rgba(143, 199, 184, 0.55)' : 'rgba(201, 121, 89, 0.45)';
        for (let d = 1; d <= 4; d++) {
          ctx.beginPath();
          ctx.arc(half + d * 14, 0, 2.6 - d * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Outer terracotta/timber housing trough
      ctx.fillStyle = COLORS.terracotta;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-half, -r, pump.length, r * 2, 12);
      ctx.fill();
      ctx.stroke();

      // Inner hollowed screw channel
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-half + 6, -r + 4, pump.length - 12, r * 2 - 8, 8);
      ctx.clip();

      ctx.fillStyle = '#EBD9C5';
      ctx.fillRect(-half + 6, -r + 4, pump.length - 12, r * 2 - 8);

      // Central shaft
      ctx.fillStyle = COLORS.woodDark;
      ctx.fillRect(-half, -2.5, pump.length, 5);

      // Animated helical Archimedes screw blades
      ctx.strokeStyle = COLORS.terracottaDark;
      ctx.lineWidth = 4;
      const pitch = 22;
      const shift = (pump.helixPhase / (Math.PI * 2)) * pitch;
      for (let x = -half - pitch + shift; x < half + pitch; x += pitch) {
        ctx.beginPath();
        ctx.moveTo(x, -r + 4);
        ctx.lineTo(x + pitch * 0.55, r - 4);
        ctx.stroke();
      }
      ctx.restore();

      // Intake basket (left in local coords) & Brass outlet collar (right)
      ctx.fillStyle = pump.active ? COLORS.sage : COLORS.stoneMid;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-half - 5, -r - 2, 14, r * 2 + 4, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pump.active ? COLORS.butter : COLORS.stoneLight;
      ctx.beginPath();
      ctx.roundRect(half - 9, -r - 2, 14, r * 2 + 4, 5);
      ctx.fill();
      ctx.stroke();

      // Power status dot on pivot
      ctx.fillStyle = pump.active && state.energy > 0 ? COLORS.moss : COLORS.ivory;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawParcels(ctx, parcels) {
    for (const p of parcels) {
      if (p.state !== 'FREE' && p.state !== 'IN_PUMP') continue;

      // Motion trail for free parcels
      if (p.state === 'FREE' && p.trail.length > 1) {
        ctx.strokeStyle = p.reboundCount > 0 ? 'rgba(143, 199, 184, 0.45)' : 'rgba(207, 234, 225, 0.45)';
        ctx.lineWidth = p.radius * 1.1;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) {
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
        }
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.reboundCount > 0 ? COLORS.waterDeep : COLORS.waterCore;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Specular ivory-white droplet glint
      ctx.fillStyle = COLORS.white;
      ctx.beginPath();
      ctx.arc(-p.radius * 0.3, -p.radius * 0.3, p.radius * 0.32, 0, Math.PI * 2);
      ctx.fill();

      // Subtle butter ring once rebounded (visual confirmation!)
      if (p.reboundCount > 0) {
        ctx.strokeStyle = COLORS.butter;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  _drawSelectionGizmo(ctx, entity) {
    if (!entity || (entity.type !== 'pump' && entity.type !== 'bumper')) return;
    if (entity.locked) return;

    const handle = entity.getHandlePosition();
    const orbitRadius = Math.hypot(handle.x - entity.x, handle.y - entity.y);

    ctx.save();
    // Dashed rotation ring
    ctx.strokeStyle = 'rgba(201, 121, 89, 0.48)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(entity.x, entity.y, orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Touch-friendly drag rotation handle
    ctx.fillStyle = COLORS.peach;
    ctx.strokeStyle = COLORS.charcoal;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(handle.x, handle.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner grip dot
    ctx.fillStyle = COLORS.charcoal;
    ctx.beginPath();
    ctx.arc(handle.x, handle.y, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Live angle badge
    ctx.fillStyle = COLORS.ivory;
    ctx.strokeStyle = COLORS.charcoal;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(entity.x - 24, entity.y - 36, 48, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.charcoal;
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(entity.angle)}°`, entity.x, entity.y - 26);

    ctx.restore();
  }
}
