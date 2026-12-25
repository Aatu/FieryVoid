(function (global) {
  "use strict";
  const { escapeHtml, hexToRgba, getFleetLeadImagePath, getCanvasDpr } = global.FVCampaignPlayUtils;
  let _getShipSprite = () => null;
  function getShipSprite(imagePath) { return _getShipSprite(imagePath); }

  // ── High-Resolution Hybrid Icons (FV Lead-Ship Fleets + Shaded Metallic Structures) ──
  function drawCampaignIcon(ctx, type, x, y, r, color, isSelected, entity) {
    const col = color || "#6ad4ff";
    ctx.save();
    ctx.translate(x, y);

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    const hullGrad = ctx.createLinearGradient(-r, -r, r, r);
    hullGrad.addColorStop(0, "#e6f0fa");
    hullGrad.addColorStop(0.55, "#7489a0");
    hullGrad.addColorStop(1, "#253444");

    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (type === "fleet") {
      // Unidentified long-range sensor contact blip (Tier 1 intel)
      if (entity && entity.data && entity.data.isContact) {
        const ringR = r + 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(18, 22, 28, 0.88)";
        ctx.fill();
        ctx.save();
        ctx.setLineDash([Math.max(2.5, r * 0.3), Math.max(2, r * 0.22)]);
        ctx.strokeStyle = "#f0b24a";
        ctx.lineWidth = Math.max(1.3, r * 0.14);
        ctx.stroke();
        ctx.restore();

        // Radar diamond blip
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.65);
        ctx.lineTo(r * 0.65, 0);
        ctx.lineTo(0, r * 0.65);
        ctx.lineTo(-r * 0.65, 0);
        ctx.closePath();
        ctx.fillStyle = "rgba(240, 178, 74, 0.35)";
        ctx.fill();
        ctx.strokeStyle = "#ffd98a";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = "#fff4d2";
        ctx.font = `bold ${Math.max(8, Math.round(r * 0.85))}px Consolas, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", 0, 0.5);
        ctx.restore();
        return;
      }

      // Option 4 Hybrid Fleet: Player-colored tactical glow & ring + actual FV lead-ship sprite
      const ringR = r + 2.5;
      const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, ringR + 2);
      halo.addColorStop(0, hexToRgba(col, 0.42));
      halo.addColorStop(0.75, hexToRgba(col, 0.14));
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, ringR + 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(4, 15, 25, 0.86)";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.stroke();

      const leadPath = getFleetLeadImagePath(entity);
      const leadImg = leadPath ? getShipSprite(leadPath) : null;
      if (leadImg) {
        const maxDim = ringR * 1.72;
        const aspect = (leadImg.naturalWidth || 1) / Math.max(1, leadImg.naturalHeight || 1);
        const dw = aspect >= 1 ? maxDim : maxDim * aspect;
        const dh = aspect >= 1 ? maxDim / aspect : maxDim;
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, ringR - 0.8, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(leadImg, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      } else {
        // Fallback: Shaded metallic 3-ship delta cruiser formation with player-colored livery
        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = "#cfe0f2";
        ctx.lineWidth = 0.7;
        // Lead cruiser
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.88);
        ctx.lineTo(r * 0.24, -r * 0.22);
        ctx.lineTo(r * 0.34, r * 0.52);
        ctx.lineTo(0, r * 0.36);
        ctx.lineTo(-r * 0.34, r * 0.52);
        ctx.lineTo(-r * 0.24, -r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Livery stripe
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.65);
        ctx.lineTo(r * 0.12, -r * 0.1);
        ctx.lineTo(0, r * 0.24);
        ctx.lineTo(-r * 0.12, -r * 0.1);
        ctx.closePath();
        ctx.fill();
        // Flanking escorts
        [-1, 1].forEach(side => {
          ctx.fillStyle = hullGrad;
          ctx.beginPath();
          ctx.moveTo(side * r * 0.56, -r * 0.08);
          ctx.lineTo(side * r * 0.74, r * 0.56);
          ctx.lineTo(side * r * 0.42, r * 0.46);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(side * r * 0.56, r * 0.28, Math.max(1.1, r * 0.1), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Crisp player-color ownership pip on bottom-right rim
      const pipR = Math.max(2.2, r * 0.24);
      ctx.beginPath();
      ctx.arc(ringR * 0.68, ringR * 0.68, pipR, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    } else if (type === "jump_gate") {
      // Shaded Metallic Babylon 5 Jump Gate with player-colored hyperspace vortex & emitter tips
      const vortexR = r * 0.88;
      const vortex = ctx.createRadialGradient(0, 0, r * 0.06, 0, 0, vortexR);
      vortex.addColorStop(0, "#ffffff");
      vortex.addColorStop(0.38, col);
      vortex.addColorStop(0.76, hexToRgba(col, 0.32));
      vortex.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = vortex;
      ctx.beginPath();
      ctx.arc(0, 0, vortexR, 0, Math.PI * 2);
      ctx.fill();

      // Inner dashed energy ring
      ctx.save();
      ctx.setLineDash([Math.max(2, r * 0.22), Math.max(1.5, r * 0.16)]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = Math.max(0.8, r * 0.08);
      ctx.stroke();
      ctx.restore();

      // 4 beveled metallic struts pointing inward
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = "#cfe0f2";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-r * 0.16, -r * 1.12);
        ctx.lineTo(r * 0.16, -r * 1.12);
        ctx.lineTo(r * 0.10, -r * 0.44);
        ctx.lineTo(-r * 0.10, -r * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Player-colored emitter tip
        ctx.beginPath();
        ctx.arc(0, -r * 0.46, Math.max(1.4, r * 0.14), 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.restore();
      }
    } else if (type === "star_base") {
      // Shaded Metallic Starbase: tactical field, 6 metallic spokes, outer armored ring, dashed player trim & core
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(col, 0.16);
      ctx.fill();
      ctx.save();
      ctx.setLineDash([Math.max(2, r * 0.22), Math.max(1.5, r * 0.16)]);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.0, r * 0.09);
      ctx.stroke();
      ctx.restore();

      // 6 metallic radial spokes
      ctx.strokeStyle = hullGrad;
      ctx.lineWidth = Math.max(1.8, r * 0.22);
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -r * 0.92, Math.sin(a) * -r * 0.92);
        ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
        ctx.stroke();
      }

      // Outer armored ring
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = hullGrad;
      ctx.lineWidth = Math.max(2.0, r * 0.22);
      ctx.stroke();

      // Player-colored ring trim
      ctx.save();
      ctx.setLineDash([Math.max(2.5, r * 0.30), Math.max(2, r * 0.22)]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.0, r * 0.10);
      ctx.stroke();
      ctx.restore();

      // Central beveled hexagonal command hub
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(a) * r * 0.50;
        const py = Math.sin(a) * r * 0.50;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = hullGrad;
      ctx.fill();
      ctx.strokeStyle = "#dbe8f6";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Glowing player-color core
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.27, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    } else if (type === "shipyard") {
      // Shaded Metallic Drydock Gantry with player-colored stripes, clamps, keel under construction & welding sparks
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.84)";
      ctx.fill();
      ctx.strokeStyle = hexToRgba(col, 0.45);
      ctx.lineWidth = 0.9;
      ctx.stroke();

      const armW = r * 0.30;
      const armH = r * 1.48;
      // Left & right metallic gantry arms + base bridge
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = "#c8d8ea";
      ctx.lineWidth = 0.7;
      ctx.fillRect(-r * 0.86, -r * 0.78, armW, armH);
      ctx.strokeRect(-r * 0.86, -r * 0.78, armW, armH);
      ctx.fillRect(r * 0.56, -r * 0.78, armW, armH);
      ctx.strokeRect(r * 0.56, -r * 0.78, armW, armH);
      ctx.fillRect(-r * 0.86, r * 0.42, r * 1.72, r * 0.34);
      ctx.strokeRect(-r * 0.86, r * 0.42, r * 1.72, r * 0.34);

      // Player-colored gantry stripes & docking clamps
      ctx.fillStyle = col;
      ctx.fillRect(-r * 0.79, -r * 0.56, armW * 0.55, r * 0.36);
      ctx.fillRect(r * 0.63, -r * 0.56, armW * 0.55, r * 0.36);
      ctx.fillRect(-r * 0.56, -r * 0.34, r * 0.28, r * 0.11);
      ctx.fillRect(r * 0.28, -r * 0.34, r * 0.28, r * 0.11);
      ctx.fillRect(-r * 0.56, r * 0.10, r * 0.28, r * 0.11);
      ctx.fillRect(r * 0.28, r * 0.10, r * 0.28, r * 0.11);

      // Cruiser hull under construction inside bay
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.70);
      ctx.lineTo(r * 0.24, -r * 0.12);
      ctx.lineTo(r * 0.18, r * 0.34);
      ctx.lineTo(0, r * 0.24);
      ctx.lineTo(-r * 0.18, r * 0.34);
      ctx.lineTo(-r * 0.24, -r * 0.12);
      ctx.closePath();
      ctx.fillStyle = "#3c5268";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Welding sparks
      ctx.fillStyle = "#fff7b2";
      ctx.beginPath();
      ctx.arc(-r * 0.26, -r * 0.28, Math.max(1.1, r * 0.09), 0, Math.PI * 2);
      ctx.arc(r * 0.26, r * 0.15, Math.max(1.1, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "sensor_station") {
      // Shaded Metallic Long Range Sensor Station: orbital dish array + player-colored sensor wave arcs
      const aura = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.15);
      aura.addColorStop(0, hexToRgba(col, 0.32));
      aura.addColorStop(0.7, hexToRgba(col, 0.10));
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Concentric radar wave arcs toward upper-right
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.1, r * 0.11);
      ctx.beginPath();
      ctx.arc(r * 0.08, -r * 0.08, r * 0.58, -Math.PI * 0.45, Math.PI * 0.02);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.08, -r * 0.08, r * 0.92, -Math.PI * 0.48, Math.PI * 0.06);
      ctx.stroke();

      // Metallic orbital base pylon (lower-left)
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = "#d8e7f6";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.78);
      ctx.lineTo(-r * 0.38, r * 0.22);
      ctx.lineTo(-r * 0.14, r * 0.46);
      ctx.lineTo(-r * 0.50, r * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shaded metallic parabolic dish angled toward upper-right
      ctx.beginPath();
      ctx.arc(-r * 0.06, r * 0.06, r * 0.58, Math.PI * 0.35, Math.PI * 1.15);
      ctx.closePath();
      ctx.fillStyle = hullGrad;
      ctx.fill();
      ctx.strokeStyle = "#e6f2ff";
      ctx.lineWidth = Math.max(1.0, r * 0.10);
      ctx.stroke();

      // Player-colored focal boom & emitter node
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.3, r * 0.13);
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, r * 0.24);
      ctx.lineTo(r * 0.16, -r * 0.16);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(r * 0.18, -r * 0.18, Math.max(1.6, r * 0.18), 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else if (type === "hyperspace_beacon") {
      // Shaded Metallic Hyperspace Beacon (HSB): navigational spire buoy + pulsing hyperspace diamond
      const aura = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.1);
      aura.addColorStop(0, hexToRgba(col, 0.42));
      aura.addColorStop(0.65, hexToRgba(col, 0.12));
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed beacon broadcast ring
      ctx.save();
      ctx.setLineDash([Math.max(2, r * 0.26), Math.max(2, r * 0.24)]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(col, 0.72);
      ctx.lineWidth = Math.max(0.9, r * 0.09);
      ctx.stroke();
      ctx.restore();

      // Metallic vertical navigational spire
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = "#dce8f5";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.96);
      ctx.lineTo(r * 0.24, -r * 0.22);
      ctx.lineTo(r * 0.24, r * 0.22);
      ctx.lineTo(0, r * 0.96);
      ctx.lineTo(-r * 0.24, r * 0.22);
      ctx.lineTo(-r * 0.24, -r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Horizontal stabilizer fins
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, 0);
      ctx.lineTo(-r * 0.24, -r * 0.14);
      ctx.lineTo(-r * 0.24, r * 0.14);
      ctx.closePath();
      ctx.moveTo(r * 0.72, 0);
      ctx.lineTo(r * 0.24, -r * 0.14);
      ctx.lineTo(r * 0.24, r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing player-colored beacon core diamond
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.34);
      ctx.lineTo(r * 0.34, 0);
      ctx.lineTo(0, r * 0.34);
      ctx.lineTo(-r * 0.34, 0);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.85;
      ctx.stroke();
    } else if (type === "supply_base") {
      // Shaded Metallic Supply Base: orbital logistics depot with 4 cargo pods & player-colored docking hub
      const aura = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.12);
      aura.addColorStop(0, hexToRgba(col, 0.30));
      aura.addColorStop(0.7, hexToRgba(col, 0.08));
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
      ctx.fill();

      // Cross docking arms
      ctx.strokeStyle = hullGrad;
      ctx.lineWidth = Math.max(2.0, r * 0.24);
      ctx.beginPath();
      ctx.moveTo(-r * 0.84, 0);
      ctx.lineTo(r * 0.84, 0);
      ctx.moveTo(0, -r * 0.84);
      ctx.lineTo(0, r * 0.84);
      ctx.stroke();

      // 4 armored cargo bay pods in the quadrants
      const bays = [
        [-r * 0.72, -r * 0.72],
        [r * 0.26, -r * 0.72],
        [-r * 0.72, r * 0.26],
        [r * 0.26, r * 0.26]
      ];
      const bw = r * 0.46;
      bays.forEach(([bx, by]) => {
        ctx.fillStyle = hullGrad;
        ctx.fillRect(bx, by, bw, bw);
        ctx.strokeStyle = "#d8e7f6";
        ctx.lineWidth = 0.7;
        ctx.strokeRect(bx, by, bw, bw);
        // Player-colored cargo stripe
        ctx.fillStyle = col;
        ctx.fillRect(bx + bw * 0.18, by + bw * 0.38, bw * 0.64, bw * 0.24);
      });

      // Central octagonal logistics hub
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = "#18293a";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.4, r * 0.14);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    } else if (type === "mining_facility") {
      // Crisp dark circular backing badge + metallic mining deck
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.fillRect(-r * 0.78, r * 0.08, r * 1.56, r * 0.64);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-r * 0.78, r * 0.08, r * 1.56, r * 0.64);

      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, r * 0.08);
      ctx.lineTo(-r * 0.34, -r * 0.84);
      ctx.lineTo(-r * 0.12, r * 0.08);
      ctx.moveTo(r * 0.12, r * 0.08);
      ctx.lineTo(r * 0.34, -r * 0.84);
      ctx.lineTo(r * 0.56, r * 0.08);
      ctx.stroke();

      ctx.fillStyle = "#fff3b0";
      ctx.fillRect(-r * 0.42, r * 0.28, r * 0.26, r * 0.22);
      ctx.fillRect(r * 0.16, r * 0.28, r * 0.26, r * 0.22);
    } else if (type === "freighter") {
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(r * 0.36, -r * 0.45);
      ctx.lineTo(-r * 0.36, -r * 0.45);
      ctx.closePath();
      ctx.fill();

      const pods = [
        [-r * 0.72, -r * 0.36, r * 0.52, r * 0.44],
        [r * 0.20, -r * 0.36, r * 0.52, r * 0.44],
        [-r * 0.72, r * 0.18, r * 0.52, r * 0.46],
        [r * 0.20, r * 0.18, r * 0.52, r * 0.46]
      ];
      pods.forEach(([px, py, pw, ph]) => {
        ctx.fillStyle = col;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 0.8;
        ctx.strokeRect(px, py, pw, ph);
      });

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(0, r * 0.76);
      ctx.stroke();
    } else if (type === "colony") {
      // Planetary Colony dome & spire icon
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.68, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = "#d8e6f4";
      ctx.fillRect(-r * 0.72, r * 0.25, r * 1.44, r * 0.34);
    } else if (type === "outpost") {
      // Frontier Outpost diamond & sensor mast icon
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(r * 0.65, 0);
      ctx.lineTo(0, r * 0.82);
      ctx.lineTo(-r * 0.65, 0);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    } else if (type === "bureaucracy") {
      // Imperial Bureaucracy pillars & pediment icon
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(r * 0.74, -r * 0.28);
      ctx.lineTo(-r * 0.74, -r * 0.28);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = "#dce8f5";
      ctx.fillRect(-r * 0.56, -r * 0.22, r * 0.22, r * 0.68);
      ctx.fillRect(-r * 0.11, -r * 0.22, r * 0.22, r * 0.68);
      ctx.fillRect(r * 0.34, -r * 0.22, r * 0.22, r * 0.68);
      ctx.fillStyle = col;
      ctx.fillRect(-r * 0.72, r * 0.48, r * 1.44, r * 0.22);
    } else if (type === "fleet_hq") {
      // Fleet HQ command chevron & star icon
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.8, r * 0.22);
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, r * 0.18);
      ctx.lineTo(0, -r * 0.52);
      ctx.lineTo(r * 0.62, r * 0.18);
      ctx.moveTo(-r * 0.52, r * 0.62);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 0.52, r * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.72, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = "#fff3b0";
      ctx.fill();
    } else if (type === "mine_field") {
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      const pts = [
        { ox: -r * 0.44, oy: -r * 0.32, mr: r * 0.26 },
        { ox: r * 0.44, oy: -r * 0.16, mr: r * 0.26 },
        { ox: 0, oy: r * 0.44, mr: r * 0.28 }
      ];
      pts.forEach(p => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI / 4) * k;
          ctx.beginPath();
          ctx.moveTo(p.ox + Math.cos(a) * p.mr * 0.7, p.oy + Math.sin(a) * p.mr * 0.7);
          ctx.lineTo(p.ox + Math.cos(a) * (p.mr + r * 0.24), p.oy + Math.sin(a) * (p.mr + r * 0.24));
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(p.ox, p.oy, p.mr, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.ox, p.oy, p.mr * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      });
    }

    ctx.restore();
  }

  function getIconSvg(type, color, size) {
    const s = size || 20;
    const c = escapeHtml(color || "#6ad4ff");
    let inner = "";
    if (type === "fleet") {
      inner = `<circle cx="12" cy="12" r="10.2" fill="rgba(4,15,25,0.85)" stroke="${c}" stroke-width="1.4"/><polygon points="12,3.5 14.8,9.8 15.8,17.2 12,15.2 8.2,17.2 9.2,9.8" fill="#a8bed6" stroke="#e6f0fa" stroke-width="0.7" stroke-linejoin="round"/><polygon points="12,5.5 13.4,10.5 12,14 10.6,10.5" fill="${c}"/><circle cx="18.6" cy="18.6" r="2.2" fill="${c}" stroke="#ffffff" stroke-width="0.8"/>`;
    } else if (type === "jump_gate") {
      inner = `<circle cx="12" cy="12" r="7.5" fill="${c}" fill-opacity="0.32"/><circle cx="12" cy="12" r="4.8" fill="none" stroke="#ffffff" stroke-width="0.9" stroke-dasharray="2.6 1.8"/><polygon points="10.8,1.5 13.2,1.5 12.7,7.5 11.3,7.5" fill="#b4c8de" stroke="#e4eef8" stroke-width="0.5"/><polygon points="10.8,22.5 13.2,22.5 12.7,16.5 11.3,16.5" fill="#b4c8de" stroke="#e4eef8" stroke-width="0.5"/><polygon points="1.5,10.8 1.5,13.2 7.5,12.7 7.5,11.3" fill="#b4c8de" stroke="#e4eef8" stroke-width="0.5"/><polygon points="22.5,10.8 22.5,13.2 16.5,12.7 16.5,11.3" fill="#b4c8de" stroke="#e4eef8" stroke-width="0.5"/><circle cx="12" cy="7.3" r="1.2" fill="${c}" stroke="#fff" stroke-width="0.5"/><circle cx="12" cy="16.7" r="1.2" fill="${c}" stroke="#fff" stroke-width="0.5"/><circle cx="7.3" cy="12" r="1.2" fill="${c}" stroke="#fff" stroke-width="0.5"/><circle cx="16.7" cy="12" r="1.2" fill="${c}" stroke="#fff" stroke-width="0.5"/><circle cx="12" cy="12" r="2.1" fill="#ffffff"/>`;
    } else if (type === "star_base") {
      inner = `<circle cx="12" cy="12" r="9.8" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="0.9" stroke-dasharray="2.4 1.8"/><path d="M12,3 L12,21 M4.2,7.5 L19.8,16.5 M19.8,7.5 L4.2,16.5" stroke="#8da4bc" stroke-width="1.7"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="#9eb4cb" stroke-width="1.8"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="${c}" stroke-width="0.9" stroke-dasharray="3 2.2"/><polygon points="12,7 16.3,9.5 16.3,14.5 12,17 7.7,14.5 7.7,9.5" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.7"/><circle cx="12" cy="12" r="2.6" fill="${c}" stroke="#ffffff" stroke-width="0.7"/><circle cx="12" cy="12" r="1" fill="#ffffff"/>`;
    } else if (type === "shipyard") {
      inner = `<rect x="3.5" y="3.5" width="3" height="17" rx="0.6" fill="#9fb5cc" stroke="#dce7f2" stroke-width="0.6"/><rect x="17.5" y="3.5" width="3" height="17" rx="0.6" fill="#9fb5cc" stroke="#dce7f2" stroke-width="0.6"/><rect x="3.5" y="17" width="17" height="3.5" rx="0.6" fill="#9fb5cc" stroke="#dce7f2" stroke-width="0.6"/><rect x="4.2" y="5.5" width="1.6" height="3.8" fill="${c}"/><rect x="18.2" y="5.5" width="1.6" height="3.8" fill="${c}"/><path d="M6.5,8.5 L9.2,8.5 M14.8,8.5 L17.5,8.5 M6.5,13.5 L9.2,13.5 M14.8,13.5 L17.5,13.5" stroke="${c}" stroke-width="1.2"/><polygon points="12,4.5 14.3,10.5 13.8,15.5 12,14.2 10.2,15.5 9.7,10.5" fill="#465c73" stroke="${c}" stroke-width="0.9"/><circle cx="9.2" cy="8.5" r="0.9" fill="#fff7b2"/><circle cx="14.8" cy="13.5" r="0.9" fill="#fff7b2"/>`;
    } else if (type === "sensor_station") {
      inner = `<circle cx="12" cy="12" r="9.5" fill="${c}" fill-opacity="0.14"/><path d="M13,5.5 A7,7 0 0 1 18.5,11" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/><path d="M13,2.5 A10,10 0 0 1 21.5,11" fill="none" stroke="${c}" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/><polygon points="3.5,19.5 8.5,13.8 11,16.2 6.5,20.8" fill="#8da4bc" stroke="#dce7f2" stroke-width="0.6"/><path d="M14.2,17.2 A6.8,6.8 0 0 1 6.8,9.8 Z" fill="#a8bed6" stroke="#e6f2ff" stroke-width="0.9"/><line x1="9.6" y1="14.4" x2="14" y2="10" stroke="${c}" stroke-width="1.5"/><circle cx="14.2" cy="9.8" r="2.1" fill="${c}" stroke="#ffffff" stroke-width="0.8"/>`;
    } else if (type === "hyperspace_beacon") {
      inner = `<circle cx="12" cy="12" r="9.2" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="0.9" stroke-dasharray="2.4 2"/><polygon points="12,2 14.4,9.6 14.4,14.4 12,22 9.6,14.4 9.6,9.6" fill="#a8bed6" stroke="#e2edf8" stroke-width="0.7"/><polygon points="4.5,12 9.6,10.5 9.6,13.5" fill="#9eb4cb" stroke="#dce7f2" stroke-width="0.6"/><polygon points="19.5,12 14.4,10.5 14.4,13.5" fill="#9eb4cb" stroke="#dce7f2" stroke-width="0.6"/><polygon points="12,8.4 15.6,12 12,15.6 8.4,12" fill="${c}" stroke="#ffffff" stroke-width="0.85"/>`;
    } else if (type === "supply_base") {
      inner = `<path d="M12,3 L12,21 M3,12 L21,12" stroke="#8da4bc" stroke-width="2.1"/><rect x="4" y="4" width="5.2" height="5.2" rx="0.6" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.6"/><rect x="14.8" y="4" width="5.2" height="5.2" rx="0.6" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.6"/><rect x="4" y="14.8" width="5.2" height="5.2" rx="0.6" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.6"/><rect x="14.8" y="14.8" width="5.2" height="5.2" rx="0.6" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.6"/><rect x="5" y="5.9" width="3.2" height="1.4" fill="${c}"/><rect x="15.8" y="5.9" width="3.2" height="1.4" fill="${c}"/><rect x="5" y="16.7" width="3.2" height="1.4" fill="${c}"/><rect x="15.8" y="16.7" width="3.2" height="1.4" fill="${c}"/><circle cx="12" cy="12" r="4.2" fill="#18293a" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="1.6" fill="#ffffff"/>`;
    } else if (type === "mining_facility") {
      inner = `<rect x="4" y="13" width="16" height="6.8" fill="${c}" stroke="#ffffff" stroke-width="0.8"/><polyline points="6.2,13 8.5,3.5 10.8,13" fill="none" stroke="${c}" stroke-width="1.9"/><polyline points="13.2,13 15.5,3.5 17.8,13" fill="none" stroke="${c}" stroke-width="1.9"/><rect x="7.5" y="15" width="3" height="2.4" fill="#fff3b0"/><rect x="13.5" y="15" width="3" height="2.4" fill="#fff3b0"/>`;
    } else if (type === "freighter") {
      inner = `<polygon points="12,3 15.8,8 8.2,8" fill="${c}"/><rect x="4.5" y="8.6" width="5.4" height="4.6" fill="${c}" stroke="rgba(255,255,255,0.7)" stroke-width="0.8"/><rect x="14.1" y="8.6" width="5.4" height="4.6" fill="${c}" stroke="rgba(255,255,255,0.7)" stroke-width="0.8"/><rect x="4.5" y="14.2" width="5.4" height="4.8" fill="${c}" stroke="rgba(255,255,255,0.7)" stroke-width="0.8"/><rect x="14.1" y="14.2" width="5.4" height="4.8" fill="${c}" stroke="rgba(255,255,255,0.7)" stroke-width="0.8"/><line x1="12" y1="8" x2="12" y2="20" stroke="#ffffff" stroke-width="1.5"/>`;
    } else if (type === "colony") {
      inner = `<path d="M4,15 A8,8 0 0 1 20,15 Z" fill="${c}" stroke="#ffffff" stroke-width="0.9"/><rect x="3.5" y="15" width="17" height="3.8" rx="0.8" fill="#c7daee" stroke="#ffffff" stroke-width="0.6"/><circle cx="12" cy="11.5" r="2" fill="#fff3b0"/>`;
    } else if (type === "outpost") {
      inner = `<polygon points="12,3 19.5,12 12,21 4.5,12" fill="${c}" stroke="#ffffff" stroke-width="0.95"/><circle cx="12" cy="12" r="2.8" fill="#ffffff"/><circle cx="12" cy="12" r="9.8" fill="none" stroke="${c}" stroke-width="0.9" stroke-dasharray="2.4 2"/>`;
    } else if (type === "bureaucracy") {
      inner = `<polygon points="12,3.2 20,8.8 4,8.8" fill="${c}" stroke="#ffffff" stroke-width="0.7"/><rect x="5.5" y="9.6" width="2.6" height="7.6" fill="#dce8f5"/><rect x="10.7" y="9.6" width="2.6" height="7.6" fill="#dce8f5"/><rect x="15.9" y="9.6" width="2.6" height="7.6" fill="#dce8f5"/><rect x="4" y="17.8" width="16" height="2.6" rx="0.5" fill="${c}"/>`;
    } else if (type === "fleet_hq") {
      inner = `<polyline points="5,13.5 12,6.5 19,13.5" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><polyline points="6.5,18.5 12,13 17.5,18.5" fill="none" stroke="#dce8f5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="4.2" r="1.8" fill="#fff3b0"/>`;
    } else if (type === "mine_field") {
      inner = `<path d="M7.5,4 L7.5,13 M3,8.5 L12,8.5 M4.5,5.5 L10.5,11.5 M10.5,5.5 L4.5,11.5 M16.5,5.5 L16.5,14.5 M12,10 L21,10 M13.5,7 L19.5,13 M19.5,7 L13.5,13 M12,12 L12,21 M7.5,16.5 L16.5,16.5 M9,13.5 L15,19.5 M15,13.5 L9,19.5" stroke="${c}" stroke-width="1.2"/><circle cx="7.5" cy="8.5" r="2.7" fill="${c}"/><circle cx="16.5" cy="10" r="2.7" fill="${c}"/><circle cx="12" cy="16.5" r="2.9" fill="${c}"/><circle cx="7.5" cy="8.5" r="1.1" fill="#ffffff"/><circle cx="16.5" cy="10" r="1.1" fill="#ffffff"/><circle cx="12" cy="16.5" r="1.2" fill="#ffffff"/>`;
    } else {
      inner = `<circle cx="12" cy="12" r="6" fill="${c}"/>`;
    }
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
  }

  global.FVCampaignPlayIcons = {
    setShipSpriteGetter(fn) { _getShipSprite = typeof fn === 'function' ? fn : (() => null); },
    drawCampaignIcon,
    getIconSvg
  };
})(window);
