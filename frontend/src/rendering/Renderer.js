import { COLORS } from '../config/colors.js';
import { GAME_CONFIG } from '../config/gameConfig.js';
import { BRANCH_STATE } from '../entities/BranchObstacle.js';
import { degToRad } from '../physics/Reflection.js';

/**
 * Multi-layered 60 FPS HTML5 Canvas renderer for the 540x960 Botanical Pastel Luxury diorama.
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

    // LAYER 1: Warm ivory atmosphere, drifting sunbeams, distant pagoda hills, sun motes
    this._drawBackground(ctx, px, py, animations);
    if (animations) {
      animations.renderSunMotes(ctx);
    }

    ctx.save();
    ctx.translate(shake.x, shake.y);

    // Background garden props (bonsai trees, lanterns, wooden bridges)
    this._drawDecorations(ctx, state.decorations, animations, px, py);

    // LAYER 2: Stone terraces with pebbles & grass tufts, reservoirs, and blooming cisterns
    this._drawTerraces(ctx, state.terraces, animations);
    this._drawReservoirs(ctx, state.reservoirs);
    this._drawCisterns(ctx, state.cisterns, animations);

    // LAYER 3: Mechanical bumpers, animated branches, and Archimedes screw-pumps
    this._drawBumpers(ctx, state.bumpers);
    this._drawBranches(ctx, state.branches, animations);
    this._drawPumps(ctx, state.pumps, state, animations);

    // LAYER 4: Velocity-stretched water droplets, expanding ripples, and particles
    this._drawParcels(ctx, state.parcels);
    if (animations) {
      animations.renderRipples(ctx);
    }
    if (particles) {
      particles.render(ctx);
    }

    // Selection gizmo & rotation ring
    this._drawSelectionGizmo(ctx, state.getSelectedEntity());

    // LAYER 5: Ambient drifting blossoms
    if (animations) {
      animations.renderAmbientLeaves(ctx);
    }

    ctx.restore();
    ctx.restore();
  }

  _drawBackground(ctx, px, py, animations) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.worldHeight);
    grad.addColorStop(0, COLORS.ivory);
    grad.addColorStop(0.55, '#FAF3E6');
    grad.addColorStop(1, '#F3EAD9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);

    // Breathing volumetric sunbeams from top-left morning sun
    const beamAlpha = 0.08 + (animations ? animations.getPulse(0.9, 0.2) * 0.06 : 0.03);
    ctx.save();
    ctx.fillStyle = `rgba(243, 216, 138, ${beamAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(260, 0);
    ctx.lineTo(440, 620);
    ctx.lineTo(140, 620);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(140, 0);
    ctx.lineTo(270, 520);
    ctx.lineTo(20, 520);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const sunGrad = ctx.createRadialGradient(85 + px * 0.3, 90 + py * 0.3, 18, 85, 90, 260);
    sunGrad.addColorStop(0, 'rgba(243, 216, 138, 0.48)');
    sunGrad.addColorStop(0.58, 'rgba(245, 185, 156, 0.16)');
    sunGrad.addColorStop(1, 'rgba(255, 248, 237, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);

    // Distant serene sage hills & subtle miniature garden pavilion silhouette (parallax)
    ctx.save();
    ctx.translate(px * 0.4, py * 0.3);

    // Soft far hill
    ctx.fillStyle = 'rgba(168, 185, 154, 0.20)';
    ctx.beginPath();
    ctx.moveTo(-20, 725);
    ctx.quadraticCurveTo(130, 635, 280, 710);
    ctx.quadraticCurveTo(420, 775, 560, 675);
    ctx.lineTo(560, 980);
    ctx.lineTo(-20, 980);
    ctx.closePath();
    ctx.fill();

    // Miniature distant pagoda roof accent on right hill
    ctx.fillStyle = 'rgba(82, 107, 74, 0.16)';
    ctx.beginPath();
    ctx.moveTo(418, 690);
    ctx.quadraticCurveTo(452, 675, 486, 690);
    ctx.lineTo(476, 698);
    ctx.lineTo(428, 698);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(438, 698, 28, 22);

    // Closer moss ridge
    ctx.fillStyle = 'rgba(168, 185, 154, 0.33)';
    ctx.beginPath();
    ctx.moveTo(-20, 825);
    ctx.quadraticCurveTo(180, 768, 340, 824);
    ctx.quadraticCurveTo(460, 860, 560, 798);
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
        this._drawGardenLantern(ctx, dec.x, dec.y, dec.scale || 1, animations);
      } else if (dec.type === 'bridge') {
        this._drawWoodenBridge(ctx, dec.x, dec.y, dec.width || 100);
      }
    }
  }

  _drawBonsaiTree(ctx, dec, animations, ox, oy) {
    const sway = animations ? animations.getSwayAngle(dec.x * 0.02, 0.035) : 0;
    const scale = dec.scale || 1;
    ctx.save();
    ctx.translate(dec.x + ox, dec.y + oy);
    ctx.scale((dec.flip ? -1 : 1) * scale, scale);

    // Ground shadow
    ctx.fillStyle = 'rgba(57, 58, 50, 0.1)';
    ctx.beginPath();
    ctx.ellipse(0, 60, 38, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ceramic bonsai tray pot
    ctx.fillStyle = COLORS.terracotta;
    ctx.strokeStyle = COLORS.charcoal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-34, 42, 68, 18, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.sage;
    ctx.fillRect(-26, 39, 52, 5);

    ctx.rotate(sway);

    // Winding trunk & secondary fork
    ctx.strokeStyle = COLORS.woodDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-4, 42);
    ctx.bezierCurveTo(-18, 18, 16, 4, 4, -22);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.quadraticCurveTo(-18, -2, -24, -8);
    ctx.stroke();

    // Individually swaying foliage pads
    const pads = [
      { x: -24, y: -8, rx: 28, ry: 15, c: COLORS.moss, seed: 0.4 },
      { x: 18, y: -22, rx: 32, ry: 17, c: COLORS.moss, seed: 1.3 },
      { x: -2, y: -36, rx: 26, ry: 14, c: COLORS.sage, seed: 2.2 }
    ];
    for (const pad of pads) {
      const pSway = animations ? animations.getSwayAngle(pad.seed, 2.2) : 0;
      ctx.fillStyle = pad.c;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(pad.x + pSway, pad.y, pad.rx, pad.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Muted lavender & soft peach blossoms
    const blossoms = [
      [-28, -12, COLORS.lavender],
      [-15, -4, COLORS.peach],
      [14, -28, COLORS.lavender],
      [28, -18, COLORS.lavender],
      [0, -40, COLORS.butter]
    ];
    for (const [bx, by, bc] of blossoms) {
      ctx.fillStyle = bc;
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawGardenLantern(ctx, x, y, scale, animations) {
    const glow = animations ? animations.getPulse(2.1, x * 0.1) : 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Warm lantern ambient halo
    ctx.fillStyle = `rgba(243, 216, 138, ${(0.18 + glow * 0.18).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, -11, 24, 0, Math.PI * 2);
    ctx.fill();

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

    // Shoji lattice bar
    ctx.strokeStyle = COLORS.charcoal;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -2);
    ctx.stroke();

    // Curved stone roof
    ctx.fillStyle = COLORS.stoneDark;
    ctx.lineWidth = 1.6;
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

    for (let i = -2; i <= 2; i++) {
      const px = (i / 2) * (width * 0.4);
      const arch = -6 * (1 - (i * i) / 5);
      ctx.fillStyle = COLORS.woodDark;
      ctx.fillRect(px - 2, arch - 12, 4, 14);
    }
    ctx.restore();
  }

  _drawTerraces(ctx, terraces, animations) {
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

      // Subtle pebbles & swaying botanical grass tufts
      const tuftSway = animations ? animations.getSwayAngle(t.x * 0.04, 2.4) : 0;
      ctx.strokeStyle = COLORS.moss;
      ctx.lineWidth = 1.6;
      for (let gx = -hw + 16; gx <= hw - 16; gx += 38) {
        ctx.beginPath();
        ctx.moveTo(gx, -hh);
        ctx.quadraticCurveTo(gx + tuftSway, -hh - 6, gx + tuftSway * 1.4 - 2, -hh - 9);
        ctx.moveTo(gx + 3, -hh);
        ctx.quadraticCurveTo(gx + 3 + tuftSway, -hh - 5, gx + 4 + tuftSway * 1.3, -hh - 8);
        ctx.stroke();
      }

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

      // Shimmering water volume inside reservoir
      const fillH = Math.max(4, (r.height - 14) * r.fillRatio);
      if (r.currentWater > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-hw + 6, -hh + 6, r.width - 12, r.height - 12, 8);
        ctx.clip();

        const waterTop = hh - 6 - fillH;
        const wGrad = ctx.createLinearGradient(0, waterTop, 0, hh);
        wGrad.addColorStop(0, COLORS.waterCore);
        wGrad.addColorStop(1, COLORS.waterDeep);
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.moveTo(-hw + 6, hh);
        for (let x = -hw + 6; x <= hw - 6; x += 8) {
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
        for (let x = -hw + 8; x <= hw - 8; x += 8) {
          const wave = Math.sin(r.ripplePhase + x * 0.08) * 2.2;
          if (x === -hw + 8) ctx.moveTo(x, waterTop + wave);
          else ctx.lineTo(x, waterTop + wave);
        }
        ctx.stroke();

        // Floating miniature lily pad
        const lilyBob = Math.sin(r.ripplePhase * 0.9) * 1.6;
        ctx.fillStyle = COLORS.sage;
        ctx.beginPath();
        ctx.ellipse(-hw * 0.25, waterTop + lilyBob + 2, 9, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Count pill
      ctx.fillStyle = COLORS.ivory;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-24, hh - 10, 48, 20, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.charcoal;
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${r.currentWater}/${r.maxWater}`, 0, hh);

      ctx.restore();
    }
  }

  _drawCisterns(ctx, cisterns, animations) {
    for (const c of cisterns) {
      ctx.save();
      ctx.translate(c.x, c.y);
      const hw = c.width * 0.5;
      const hh = c.height * 0.5;

      // Soft completion halo
      if (c.completed) {
        const pulse = animations ? animations.getPulse(2.6, c.x * 0.03) : 0.5;
        ctx.fillStyle = `rgba(243, 216, 138, ${(0.35 + pulse * 0.25).toFixed(3)})`;
        ctx.beginPath();
        ctx.roundRect(-hw - 8, -hh - 8, c.width + 16, c.height + 16, 17);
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
        for (let x = -hw + 6; x <= hw - 6; x += 7) {
          ctx.lineTo(x, topY + Math.sin(c.ripplePhase + x * 0.14) * amp);
        }
        ctx.lineTo(hw - 6, hh);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = COLORS.white;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = -hw + 8; x <= hw - 8; x += 7) {
          const wy = topY + Math.sin(c.ripplePhase + x * 0.14) * amp;
          if (x === -hw + 8) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();

        // Blooming lotus floating on cistern surface (petals open as fillRatio increases)
        const bloom = c.fillRatio;
        const lotusY = topY + Math.sin(c.ripplePhase) * amp - 1;
        ctx.save();
        ctx.translate(0, lotusY);
        const spread = 0.25 + bloom * 0.65;
        for (let i = -2; i <= 2; i++) {
          ctx.save();
          ctx.rotate(i * spread * 0.55);
          ctx.fillStyle = i === 0 ? COLORS.butter : COLORS.lavender;
          ctx.strokeStyle = COLORS.charcoal;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(0, -5, 3.2, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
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
        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BOUNCE FIRST!', 0, -hh - 16);
      }

      // Progress badge
      ctx.fillStyle = c.completed ? COLORS.butter : COLORS.ivory;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-26, hh - 10, 52, 20, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.charcoal;
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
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

      // Subtle mechanical spring recoil along normal when hit
      const recoil = b.flashTimer > 0 ? Math.sin((b.flashTimer / 0.22) * Math.PI) * 2.4 : 0;
      ctx.translate(0, recoil);

      const hw = b.width * 0.5;
      const hh = b.height * 0.5;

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

      // Top glossy highlight strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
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

      if (!br.isPruned) {
        const sway = animations ? animations.getSwayAngle(br.x * 0.05, 1.8) : 0;
        ctx.fillStyle = br.variant === 'rotating' ? COLORS.terracotta : COLORS.moss;
        ctx.strokeStyle = COLORS.charcoal;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(seg.x2, seg.y2 + sway, br.thickness * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (br.prunable) {
          const pulse = animations ? animations.getPulse(3.2, br.x) : 0.5;
          ctx.fillStyle = COLORS.lavender;
          ctx.beginPath();
          ctx.arc(
            (seg.x1 + seg.x2) * 0.5,
            (seg.y1 + seg.y2) * 0.5,
            5.2 + pulse * 1.4,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.stroke();
        }
      }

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

  _drawPumps(ctx, pumps, state, animations) {
    const march = animations ? (animations.time * 26) % 14 : 0;

    for (const pump of pumps) {
      const rad = degToRad(pump.angle);
      const half = pump.length * 0.5;
      const r = pump.radius;

      ctx.save();
      ctx.translate(pump.x, pump.y);
      ctx.rotate(rad);

      if (pump.selected || pump.highlighted) {
        ctx.fillStyle = pump.highlighted ? COLORS.butterGlow : COLORS.peachGlow;
        ctx.beginPath();
        ctx.roundRect(-half - 8, -r - 8, pump.length + 16, r * 2 + 16, 16);
        ctx.fill();
      }

      // Smooth animated marching outlet pearls (60 FPS aiming guide)
      if (pump.selected || pump.active) {
        ctx.fillStyle = pump.active ? 'rgba(103, 163, 147, 0.7)' : 'rgba(201, 121, 89, 0.55)';
        for (let d = 0; d < 4; d++) {
          const dist = half + 10 + ((d * 14 + march) % 56);
          const alpha = 1 - (dist - half - 10) / 56;
          ctx.globalAlpha = Math.max(0.15, alpha);
          ctx.beginPath();
          ctx.arc(dist, 0, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Outer terracotta/timber housing trough with subtle 3D shading
      const barrelGrad = ctx.createLinearGradient(0, -r, 0, r);
      barrelGrad.addColorStop(0, '#DF8E6F');
      barrelGrad.addColorStop(0.55, COLORS.terracotta);
      barrelGrad.addColorStop(1, COLORS.terracottaDark);
      ctx.fillStyle = barrelGrad;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-half, -r, pump.length, r * 2, 12);
      ctx.fill();
      ctx.stroke();

      // Cutaway viewing slot revealing spinning Archimedes screw blades
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-half + 6, -r + 4, pump.length - 12, r * 2 - 8, 8);
      ctx.clip();

      ctx.fillStyle = '#EFE1CE';
      ctx.fillRect(-half + 6, -r + 4, pump.length - 12, r * 2 - 8);

      // Central shaft
      ctx.fillStyle = COLORS.woodDark;
      ctx.fillRect(-half, -2.5, pump.length, 5);

      // Animated helical Archimedes screw blades
      ctx.strokeStyle = COLORS.terracottaDark;
      ctx.lineWidth = 4.2;
      const pitch = 22;
      const shift = (pump.helixPhase / (Math.PI * 2)) * pitch;
      for (let x = -half - pitch + shift; x < half + pitch; x += pitch) {
        ctx.beginPath();
        ctx.moveTo(x, -r + 4);
        ctx.lineTo(x + pitch * 0.55, r - 4);
        ctx.stroke();
      }

      // Highlight glass sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(-half + 6, -r + 4, pump.length - 12, 4);
      ctx.restore();

      // Intake basket & Brass outlet collar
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

      // Spinning gear indicator on pivot
      ctx.save();
      ctx.rotate(pump.helixPhase);
      ctx.fillStyle = pump.active && state.energy > 0 ? COLORS.moss : COLORS.ivory;
      ctx.strokeStyle = COLORS.charcoal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 0);
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 4);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }
  }

  _drawParcels(ctx, parcels) {
    for (const p of parcels) {
      if (p.state !== 'FREE' && p.state !== 'IN_PUMP') continue;

      if (p.state === 'FREE' && p.trail.length > 1) {
        ctx.strokeStyle =
          p.reboundCount > 0 ? 'rgba(103, 163, 147, 0.42)' : 'rgba(143, 199, 184, 0.42)';
        ctx.lineWidth = p.radius * 1.15;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) {
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
        }
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(p.x, p.y);

      // Velocity-aligned droplet stretch for fluid 60 FPS motion
      const speed = p.state === 'FREE' ? Math.hypot(p.vx, p.vy) : 0;
      if (speed > 40) {
        ctx.rotate(Math.atan2(p.vy, p.vx));
        const stretch = 1 + Math.min(0.4, speed / 1100);
        ctx.scale(stretch, 1 / Math.sqrt(stretch));
      }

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
      ctx.arc(-p.radius * 0.28, -p.radius * 0.28, p.radius * 0.34, 0, Math.PI * 2);
      ctx.fill();

      if (p.reboundCount > 0) {
        ctx.strokeStyle = COLORS.butter;
        ctx.lineWidth = 1.25;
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
    ctx.strokeStyle = 'rgba(201, 121, 89, 0.48)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(entity.x, entity.y, orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = COLORS.peach;
    ctx.strokeStyle = COLORS.charcoal;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(handle.x, handle.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.charcoal;
    ctx.beginPath();
    ctx.arc(handle.x, handle.y, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.ivory;
    ctx.strokeStyle = COLORS.charcoal;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(entity.x - 24, entity.y - 36, 48, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.charcoal;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(entity.angle)}°`, entity.x, entity.y - 26);

    ctx.restore();
  }
}
