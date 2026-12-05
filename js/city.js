/* изометрический рендер города в SVG */
var IsoCity = (function () {
  var TW = 64, TH = 32, N = 7;
  var VBW = 560, VBH = 440;
  var OX = 280, OY = 118;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rgb(hex) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
  }
  function toHex(c) { return "#" + c.map(function (v) { v = clamp(Math.round(v),0,255).toString(16); return v.length<2 ? "0"+v : v; }).join(""); }
  function shade(hex, k) { var c = rgb(hex); return toHex([c[0]*(1+k), c[1]*(1+k), c[2]*(1+k)]); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return toHex([x[0]+(y[0]-x[0])*t, x[1]+(y[1]-x[1])*t, x[2]+(y[2]-x[2])*t]); }

  function px(x, y) { return [OX + (x - y) * TW / 2, OY + (x + y) * TH / 2]; }
  function poly(pts, fill, extra) {
    var s = "";
    for (var i = 0; i < pts.length; i++) s += (i ? " " : "") + (Math.round(pts[i][0]*10)/10) + "," + (Math.round(pts[i][1]*10)/10);
    return "<polygon points=\"" + s + "\" fill=\"" + fill + "\"" + (extra || "") + "/>";
  }
  function diamond(cx, cy, w, h, fill, extra) {
    return poly([[cx, cy-h/2],[cx+w/2, cy],[cx, cy+h/2],[cx-w/2, cy]], fill, extra);
  }
  function hash(x, y, s) { var n = (x*73856093) ^ (y*19349663) ^ ((s||0)*83492791); n = (n ^ (n>>13)) * 1274126177; return Math.abs(n % 1000) / 1000; }

  /* коробка: (cx,cy) — центр основания на земле */
  function box(cx, cy, w, h, top, left, right) {
    var hw = w/2, hh = w/4;
    var s = "";
    s += poly([[cx-hw, cy],[cx, cy+hh],[cx, cy+hh-h],[cx-hw, cy-h]], left);
    s += poly([[cx, cy+hh],[cx+hw, cy],[cx+hw, cy-h],[cx, cy+hh-h]], right);
    s += poly([[cx-hw, cy-h],[cx, cy-h-hh],[cx+hw, cy-h],[cx, cy-h+hh]], top);
    return s;
  }
  function facePt(cx, cy, w, h, u, v, side) {
    var hw = w/2, hh = w/4;
    var A = side === "L" ? [cx-hw, cy] : [cx, cy+hh];
    var B = side === "L" ? [cx, cy+hh] : [cx+hw, cy];
    var D = [A[0], A[1]-h], C = [B[0], B[1]-h];
    var bx = A[0] + (B[0]-A[0])*u, by = A[1] + (B[1]-A[1])*u;
    var tx = D[0] + (C[0]-D[0])*u, ty = D[1] + (C[1]-D[1])*u;
    return [bx + (tx-bx)*v, by + (ty-by)*v];
  }
  function win(cx, cy, w, h, u0, u1, v0, v1, side, fill) {
    var p1 = facePt(cx, cy, w, h, u0, v0, side);
    var p2 = facePt(cx, cy, w, h, u1, v0, side);
    var p3 = facePt(cx, cy, w, h, u1, v1, side);
    var p4 = facePt(cx, cy, w, h, u0, v1, side);
    return poly([p1,p2,p3,p4], fill);
  }
  function roof(cx, cy, w, h, rh, color, dark) {
    var hw = w/2 + 3, hh = w/4 + 1.5;
    var L = [cx-hw, cy-h], B = [cx, cy-h-hh], R = [cx+hw, cy-h], F = [cx, cy-h+hh];
    var A = [cx, cy-h-rh];
    var s = "";
    s += poly([L, F, A], dark);
    s += poly([F, R, A], color);
    s += poly([L, B, A], shade(color, 0.10));
    s += poly([B, R, A], shade(color, -0.06));
    return s;
  }
  function shadow(cx, cy, rx, ry, op) {
    return "<ellipse cx=\"" + cx + "\" cy=\"" + cy + "\" rx=\"" + rx + "\" ry=\"" + ry + "\" fill=\"#16233F\" opacity=\"" + (op || 0.10) + "\"/>";
  }
  function tree(cx, cy, s, c1, c2) {
    var out = shadow(cx, cy+2, 13*s, 5*s, 0.10);
    out += "<rect x=\"" + (cx-1.6*s) + "\" y=\"" + (cy-16*s) + "\" width=\"" + (3.2*s) + "\" height=\"" + (16*s) + "\" rx=\"" + (1.4*s) + "\" fill=\"#8A6440\"/>";
    out += "<circle cx=\"" + cx + "\" cy=\"" + (cy-26*s) + "\" r=\"" + (11*s) + "\" fill=\"" + c1 + "\"/>";
    out += "<circle cx=\"" + (cx-6*s) + "\" cy=\"" + (cy-21*s) + "\" r=\"" + (8*s) + "\" fill=\"" + c2 + "\"/>";
    out += "<circle cx=\"" + (cx+6*s) + "\" cy=\"" + (cy-22*s) + "\" r=\"" + (8.5*s) + "\" fill=\"" + c1 + "\"/>";
    return out;
  }

  var GREENS = ["#2E9E63", "#39B472", "#1F8A55", "#47C183"];

  function plotArt(p, cx, cy, mat, loc) {
    var t = p.t, lvl = p.lvl || 1;
    var wall = mat.wall, wall2 = mat.wall2, roofC = mat.roof, trim = mat.trim;
    var s = "";
    if (t === "house" || t === "tavern" || t === "workshop" || t === "market" || t === "sawmill") {
      var w = t === "house" ? 23 : 27, h = 17 + (lvl-1)*3;
      s += shadow(cx, cy+6, 16, 5.5, 0.14);
      s += box(cx, cy+3, w, h, shade(wall, 0.10), wall2, shade(wall, -0.10));
      if (t === "tavern") s += poly([[cx-8, cy-4],[cx+8, cy-4],[cx+8, cy-0.5],[cx-8, cy-0.5]], roofC);
      s += roof(cx, cy+3, w, h, 10, roofC, shade(roofC, -0.22));
      s += win(cx, cy+3, w, h, 0.16, 0.38, 0.34, 0.62, "L", trim);
      s += win(cx, cy+3, w, h, 0.56, 0.80, 0.36, 0.64, "R", trim);
      if (t === "market") {
        s += "<rect x=\"" + (cx+16) + "\" y=\"" + (cy+2) + "\" width=\"" + 16 + "\" height=\"" + 3 + "\" rx=\"1.5\" fill=\"" + roofC + "\"/>";
        s += "<rect x=\"" + (cx+17) + "\" y=\"" + (cy+5) + "\" width=\"2\" height=\"" + 8 + "\" fill=\"#8A6440\"/>";
        s += "<rect x=\"" + (cx+29) + "\" y=\"" + (cy+5) + "\" width=\"2\" height=\"" + 8 + "\" fill=\"#8A6440\"/>";
      }
      return s;
    }
    if (t === "townhall") {
      s += shadow(cx, cy+8, 21, 7, 0.14);
      s += box(cx, cy+3, 34, 25, shade(wall, 0.12), wall2, shade(wall, -0.10));
      s += box(cx, cy-5, 15, 12, shade(wall, 0.18), shade(wall, -0.06), shade(wall, -0.16));
      s += roof(cx, cy-5, 15, 12, 9, roofC, shade(roofC, -0.22));
      s += roof(cx, cy+3, 34, 25, 7, shade(roofC, 0.06), shade(roofC, -0.2));
      s += "<rect x=\"" + (cx-1.5) + "\" y=\"" + (cy-27) + "\" width=\"2\" height=\"11\" fill=\"#6B7A90\"/>";
      s += "<polygon points=\"" + (cx+0) + "," + (cy-27) + " " + (cx+10) + "," + (cy-24) + " " + (cx+0) + "," + (cy-21) + "\" fill=\"#FFB302\"/>";
      return s;
    }
    if (t === "school" || t === "hospital") {
      s += shadow(cx, cy+7, 18, 6, 0.14);
      s += box(cx, cy+3, 30, 21, shade(wall, 0.12), wall2, shade(wall, -0.08));
      s += roof(cx, cy+3, 30, 21, 9, roofC, shade(roofC, -0.2));
      s += win(cx, cy+3, 30, 21, 0.12, 0.32, 0.32, 0.60, "L", trim);
      s += win(cx, cy+3, 30, 21, 0.40, 0.60, 0.32, 0.60, "L", trim);
      s += win(cx, cy+3, 30, 21, 0.52, 0.74, 0.34, 0.62, "R", trim);
      if (t === "hospital") s += "<rect x=\"" + (cx-1.5) + "\" y=\"" + (cy-26) + "\" width=\"3\" height=\"10\" fill=\"#E33A57\"/><rect x=\"" + (cx-5) + "\" y=\"" + (cy-22.5) + "\" width=\"10\" height=\"3\" fill=\"#E33A57\"/>";
      if (t === "school") s += "<circle cx=\"" + cx + "\" cy=\"" + (cy-24) + "\" r=\"3.6\" fill=\"#FFF6E6\" stroke=\"" + shade(roofC,-0.3) + "\" stroke-width=\"1.4\"/>";
      return s;
    }
    if (t === "wall") {
      s += box(cx, cy+4, 52, 12, shade(mat.wall, 0.14), mat.wall2, shade(mat.wall, -0.12));
      s += box(cx-18, cy-2, 10, 16, mat.wall, mat.wall2, shade(mat.wall, -0.1));
      s += box(cx+18, cy-2, 10, 16, mat.wall, mat.wall2, shade(mat.wall, -0.1));
      return s;
    }
    if (t === "road") {
      s += diamond(cx, cy, 58, 29, "#D9CDB9");
      s += "<line x1=\"" + (cx-26) + "\" y1=\"" + (cy+13) + "\" x2=\"" + (cx+26) + "\" y2=\"" + (cy-13) + "\" stroke=\"#C4B49C\" stroke-width=\"9\" stroke-linecap=\"round\"/>";
      s += "<line x1=\"" + (cx-26) + "\" y1=\"" + (cy+13) + "\" x2=\"" + (cx+26) + "\" y2=\"" + (cy-13) + "\" stroke=\"#FFFBF2\" stroke-width=\"1.6\" stroke-dasharray=\"5 6\" opacity=\"0.85\"/>";
      return s;
    }
    if (t === "well") {
      s += shadow(cx, cy+4, 13, 5, 0.12);
      s += box(cx, cy+2, 22, 12, "#D8D3C8", "#B9B3A6", "#9C968A");
      s += "<rect x=\"" + (cx-13) + "\" y=\"" + (cy-20) + "\" width=\"2\" height=\"12\" fill=\"#8A6440\"/>";
      s += "<rect x=\"" + (cx+11) + "\" y=\"" + (cy-20) + "\" width=\"2\" height=\"12\" fill=\"#8A6440\"/>";
      s += roof(cx, cy-12, 20, 10, 8, roofC, shade(roofC,-0.2));
      return s;
    }
    if (t === "park" || t === "garden") {
      s += diamond(cx, cy, 56, 28, t === "park" ? "#71BE7C" : "#8FD08A", " opacity=\"0.95\"");
      s += tree(cx-8, cy+2, 0.85, GREENS[0], GREENS[3]);
      s += tree(cx+9, cy-4, 0.7, GREENS[1], GREENS[2]);
      s += tree(cx+2, cy+10, 0.55, GREENS[3], GREENS[0]);
      return s;
    }
    if (t === "field" || t === "vineyard") {
      var base0 = t === "field" ? "#E8C877" : "#8FBE6A";
      s += diamond(cx, cy, 58, 29, base0);
      var d = t === "field" ? "#C9A34E" : "#5E9B4C";
      for (var i = -2; i <= 2; i++) {
        var a = [cx + i*11 - 16, cy + i*5.5 + 8], b = [cx + i*11 + 16, cy + i*5.5 - 8];
        s += "<line x1=\"" + a[0] + "\" y1=\"" + a[1] + "\" x2=\"" + b[0] + "\" y2=\"" + b[1] + "\" stroke=\"" + d + "\" stroke-width=\"2.4\" opacity=\"0.75\"/>";
      }
      return s;
    }
    if (t === "mine" || t === "quarry") {
      s += diamond(cx, cy, 56, 28, "#B8A88F");
      s += "<ellipse cx=\"" + cx + "\" cy=\"" + (cy+2) + "\" rx=\"16\" ry=\"8\" fill=\"#3B3A38\"/>";
      s += "<path d=\"M" + (cx-20) + " " + (cy+6) + " q10 -9 20 -3 q10 -7 20 3 z\" fill=\"#8C7B66\"/>";
      s += "<rect x=\"" + (cx+12) + "\" y=\"" + (cy-10) + "\" width=\"" + 16 + "\" height=\"" + 10 + "\" rx=\"2\" fill=\"#9A8B77\"/>";
      s += "<circle cx=\"" + (cx+14) + "\" cy=\"" + (cy-1) + "\" r=\"2.4\" fill=\"#4B4B4B\"/><circle cx=\"" + (cx+26) + "\" cy=\"" + (cy-1) + "\" r=\"2.4\" fill=\"#4B4B4B\"/>";
      return s;
    }
    if (t === "port" || t === "fishery") {
      s += "<rect x=\"" + (cx-4) + "\" y=\"" + (cy-6) + "\" width=\"10\" height=\"" + 24 + "\" fill=\"#B08252\" transform=\"skewY(-14) translate(0,6)\"/>";
      s += "<path d=\"M" + (cx-16) + " " + (cy+10) + " q16 8 32 0 l-4 8 q-12 5 -24 0 z\" fill=\"#FFF6E6\"/>";
      s += "<rect x=\"" + (cx-1) + "\" y=\"" + (cy+2) + "\" width=\"2\" height=\"10\" fill=\"#8A6440\"/>";
      s += "<polygon points=\"" + (cx+1) + "," + (cy+2) + " " + (cx+11) + "," + (cy+6) + " " + (cx+1) + "," + (cy+10) + "\" fill=\"#FF5470\"/>";
      return s;
    }
    if (t === "solar") {
      s += diamond(cx, cy, 56, 28, "#C9C2B4");
      for (var r = 0; r < 2; r++) for (var c = 0; c < 2; c++) {
        var sx = cx - 14 + c*14 + r*7, sy = cy - 6 + r*8 - c*3;
        s += poly([[sx, sy],[sx+13, sy-6],[sx+13, sy+3],[sx, sy+9]], "#2E5A8A");
        s += poly([[sx, sy],[sx+13, sy-6],[sx+13, sy-4],[sx, sy+2]], "#5B8FC7");
      }
      return s;
    }
    if (t === "windmill") {
      s += shadow(cx, cy+6, 12, 5, 0.12);
      s += poly([[cx-7, cy+4],[cx+7, cy+4],[cx+4, cy-30],[cx-4, cy-30]], "#F2EDE3");
      s += "<circle cx=\"" + cx + "\" cy=\"" + (cy-32) + "\" r=\"2.6\" fill=\"#7C6A56\"/>";
      for (var k = 0; k < 4; k++) {
        var ang = k * Math.PI/2 + 0.35;
        s += "<line x1=\"" + cx + "\" y1=\"" + (cy-32) + "\" x2=\"" + (cx + Math.cos(ang)*20) + "\" y2=\"" + (cy-32 + Math.sin(ang)*20) + "\" stroke=\"#FFFDF6\" stroke-width=\"5\" stroke-linecap=\"round\"/>";
      }
      return s;
    }
    if (t === "waterw") {
      s += shadow(cx, cy+6, 13, 5, 0.12);
      s += poly([[cx-10, cy+4],[cx+10, cy+4],[cx+7, cy-20],[cx-7, cy-20]], "#D9DEE4");
      s += box(cx, cy-20, 20, 10, "#9FD9E8", "#6FB9D2", "#4E9BB8");
      s += "<rect x=\"" + (cx-2) + "\" y=\"" + (cy-34) + "\" width=\"4\" height=\"5\" fill=\"#6FB9D2\"/>";
      return s;
    }
    if (t === "resort") {
      s += diamond(cx, cy, 56, 28, "#F0DFB8");
      s += box(cx-10, cy+2, 22, 16, mat.wall, mat.wall2, shade(mat.wall,-0.1));
      s += roof(cx-10, cy+2, 22, 16, 9, roofC, shade(roofC,-0.2));
      s += "<rect x=\"" + (cx+8) + "\" y=\"" + (cy-12) + "\" width=\"2\" height=\"16\" fill=\"#8A6440\"/>";
      s += "<path d=\"M" + (cx+1) + " " + (cy-12) + " q10 -6 19 0 z\" fill=\"#FF5470\"/>";
      return s;
    }
    if (t === "apiary") {
      s += diamond(cx, cy, 56, 28, "#A5D18E");
      for (var a = 0; a < 3; a++) {
        var ax = cx - 14 + a*14, ay = cy + (a%2 ? 2 : -2);
        s += "<rect x=\"" + (ax-6) + "\" y=\"" + (ay-10) + "\" width=\"12\" height=\"12\" rx=\"2\" fill=\"#F0B74A\"/>";
        s += "<rect x=\"" + (ax-6) + "\" y=\"" + (ay-6) + "\" width=\"12\" height=\"2\" fill=\"#D99A2B\"/>";
      }
      return s;
    }
    if (t === "lighthouse") {
      s += shadow(cx, cy+6, 11, 4, 0.12);
      s += poly([[cx-8, cy+4],[cx+8, cy+4],[cx+5, cy-42],[cx-5, cy-42]], "#FFF6E6");
      for (var q = 0; q < 3; q++) {
        s += poly([[cx-8+q*0.9, cy+4-q*14],[cx+8-q*0.9, cy+4-q*14],[cx+7.4-q*0.9, cy-3-q*14],[cx-7.4+q*0.9, cy-3-q*14]], "#E33A57");
      }
      s += "<rect x=\"" + (cx-5) + "\" y=\"" + (cy-50) + "\" width=\"10\" height=\"8\" fill=\"#FFE38A\"/>";
      s += roof(cx, cy-54, 14, 7, 6, "#E33A57", "#B32E46");
      return s;
    }
    return "";
  }

  function decorations(loc, plots) {
    var out = "";
    var f = loc.features || [];
    if (f.indexOf("mountains") >= 0 || f.indexOf("fjord") >= 0) {
      for (var i = 0; i < 5; i++) {
        var mx = 90 + i*95 + hash(i,1,3)*20, my = 150 - hash(i,2,4)*40;
        var mh = 70 + hash(i,3,5)*40;
        out += "<polygon points=\"" + (mx-mh*0.7) + "," + my + " " + mx + "," + (my-mh) + " " + (mx+mh*0.7) + "," + my + "\" fill=\"#8FA9B8\"/>";
        out += "<polygon points=\"" + mx + "," + (my-mh) + " " + (mx+mh*0.7) + "," + my + " " + (mx+mh*0.22) + "," + my + "\" fill=\"#A9C0CC\"/>";
        out += "<polygon points=\"" + (mx-mh*0.18) + "," + (my-mh*0.72) + " " + mx + "," + (my-mh) + " " + (mx+mh*0.18) + "," + (my-mh*0.72) + "\" fill=\"#FFFFFF\" opacity=\"0.9\"/>";
      }
    }
    if (f.indexOf("dunes") >= 0) {
      for (var d = 0; d < 6; d++) {
        var dx = 60 + d*90, dy = 140 + hash(d,7,2)*30;
        out += "<path d=\"M" + (dx-60) + " " + dy + " q60 -34 120 0 q-60 14 -120 0 z\" fill=\"#EBC58A\" opacity=\"0.85\"/>";
      }
    }
    if (f.indexOf("forest") >= 0 || f.indexOf("pines") >= 0) {
      for (var t = 0; t < 7; t++) {
        var tx = 40 + t*72 + hash(t,9,1)*24, ty = 120 + hash(t,10,2)*40;
        out += tree(tx, ty, 0.9 + hash(t,11,3)*0.5, GREENS[1], GREENS[0]);
      }
    }
    return out;
  }

  function render(city, opts) {
    opts = opts || {};
    var loc = byId(LOCS, city.loc), mat = byId(MATS, city.mat);
    var g = loc.ground;
    var out = [];
    var id = "sky" + (opts.seed || 1);
    out.push("<svg viewBox=\"0 40 " + VBW + " 400\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"" + (city.name || "Город") + "\">");
    var wid = "wt" + (opts.seed || 1);
    out.push("<defs><linearGradient id=\"" + id + "\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"" + g.sky[0] + "\"/><stop offset=\"1\" stop-color=\"" + g.sky[1] + "\"/></linearGradient>");
    out.push("<linearGradient id=\"" + wid + "\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"" + shade(g.water, 0.12) + "\"/><stop offset=\"1\" stop-color=\"" + shade(g.water, -0.16) + "\"/></linearGradient></defs>");
    out.push("<rect width=\"" + VBW + "\" height=\"" + VBH + "\" fill=\"url(#" + id + ")\"/>");

    var seaSides = loc.features.indexOf("sea") >= 0 || loc.features.indexOf("island") >= 0 || loc.features.indexOf("fjord") >= 0;
    if (seaSides) {
      out.push("<rect x=\"0\" y=\"" + (OY - 2) + "\" width=\"" + VBW + "\" height=\"" + (VBH - OY + 2) + "\" fill=\"url(#" + wid + ")\"/>");
      out.push("<rect x=\"0\" y=\"" + (OY - 2) + "\" width=\"" + VBW + "\" height=\"2.5\" fill=\"#FFFFFF\" opacity=\"0.5\"/>");
      for (var wi = 0; wi < 7; wi++) {
        var wy = OY + 18 + wi * 30 + hash(wi, 2, 5) * 10;
        var wx = 10 + hash(wi, 3, 6) * 320;
        out.push("<path d=\"M" + wx + " " + wy + " q 11 -5 22 0 q 11 5 22 0\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\"" + (0.34 - wi * 0.035).toFixed(2) + "\"/>");
        out.push("<path d=\"M" + (wx + 250) + " " + (wy + 12) + " q 9 -4 18 0\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\"0.22\"/>");
      }
    }
    out.push(decorations(loc, city.plots));

    out.push("<ellipse cx=\"" + OX + "\" cy=\"" + (OY + 110) + "\" rx=\"" + (N*TW/2 + 26) + "\" ry=\"" + (N*TH/2 + 12) + "\" fill=\"#0E2A4A\" opacity=\"0.13\"/>");
    var shoreCol = loc.id === "desert" ? "#EFD9A8" : (loc.id === "north" ? "#E6EEF4" : (loc.id === "forest" || loc.id === "valley" ? "#CFE0B4" : "#F5DFAC"));
    out.push(diamond(OX, OY + 96, N*TW + 34, N*TH + 17, shoreCol));
    out.push(diamond(OX, OY + 96, N*TW + 34, N*TH + 17, "none", " stroke=\"#FFFFFF\" stroke-opacity=\".4\" stroke-width=\"1.5\""));

    var map = {};
    (city.plots || []).forEach(function (p) { map[p.x + "," + p.y] = p; });
    var blds = [];

    for (var d2 = 0; d2 < N*2-1; d2++) {
      for (var x = 0; x < N; x++) {
        var y = d2 - x;
        if (y < 0 || y >= N) continue;
        var c = px(x, y);
        var cx = c[0], cy = c[1];
        var edgeTile = (x === 0 || y === 0 || x === N-1 || y === N-1);
        var baseCol = (x + y) % 2 ? g.base : g.alt;
        if (edgeTile && (loc.id === "island" || loc.id === "coast")) baseCol = mix(baseCol, "#F6E3B4", 0.35);
        if (edgeTile && loc.id === "north") baseCol = mix(baseCol, "#FFFFFF", 0.25);
        out.push(diamond(cx, cy, TW, TH, baseCol, " stroke=\"" + g.edge + "\" stroke-width=\"0.6\" stroke-opacity=\".35\""));
        if (hash(x, y, 7) > 0.62 && !map[x + "," + y]) {
          var gh = hash(x, y, 9);
          if (loc.features.indexOf("forest") >= 0 || loc.features.indexOf("pines") >= 0) {
            if (gh > 0.78) out.push(tree(cx + (gh-0.5)*20, cy + 4, 0.5, GREENS[2], GREENS[1]));
          } else if (loc.id === "desert") {
            if (gh > 0.8) out.push("<circle cx=\"" + (cx+6) + "\" cy=\"" + (cy-2) + "\" r=\"3\" fill=\"#C9A86F\"/>");
          } else if (loc.id === "valley" || loc.id === "north") {
            if (gh > 0.82) out.push("<ellipse cx=\"" + (cx+8) + "\" cy=\"" + (cy+2) + "\" rx=\"6\" ry=\"3.5\" fill=\"#9AA79E\"/>");
          }
        }
        var p = map[x + "," + y];
        if (p) blds.push({ d: x + y, x: x, cy: cy, p: p, cx: cx });
      }
    }

    /* постройки отдельным проходом: дальние раньше, ближние поверх */
    blds.sort(function (a, b) { return a.d - b.d || a.x - b.x; });
    for (var bi = 0; bi < blds.length; bi++) {
      out.push(plotArt(blds[bi].p, blds[bi].cx, blds[bi].cy, mat, loc));
    }
    out.push("</svg>");
    return out.join("");
  }

  return { render: render, TW: TW, TH: TH, N: N };
})();
