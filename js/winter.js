// „Снежният проход“: спускане от върха до коледно село. Борове под сняг, преспи, лифт, хижи със светнали прозорци, снежни човеци, гирлянди и падащ сняг
import * as THREE from 'three';
import { STEP } from './track.js';

const V = (...a) => new THREE.Vector3(...a),
  C = h => new THREE.Color(h),
  TAU = Math.PI * 2;

export function winter({ S, scene, inst, spot, yaw, R, q, wl, h, L, P, put, solid, box, cyl, merge, geom, canvasTex, crowdAt = [] }) {
  const N = P.n - 1,
    from = i => Math.min(Math.abs(i - P.line), Math.abs(i - P.end)) * STEP, // колко метра е до старта или финала
    down = i => i / P.end, // 0 горе на билото, 1 долу в селото
    apart = (at = []) => (x, z, r) => at.every(t => Math.hypot(t[0] - x, t[1] - z) > r) && !!at.push([x, z]);
  // към пътя ли гледа нещо на x, z
  const face = (i, x, z) => Math.atan2(P.x[i] - x, P.z[i] - z);

  // --- борове, натежали от сняг: долу тъмно, отгоре бяло
  const spruce = (() => {
    const pos = [],
      nor = [],
      col = [],
      ix = [],
      v = (x, y, z, a, b, c, k) => {
        pos.push(x, y, z);
        nor.push(a, b, c);
        col.push(k.r, k.g, k.b);
        return pos.length / 3 - 1;
      },
      dark = C('#174437'),
      mid = C('#2f7a58'),
      snow = C('#eef3ff'),
      wood = C('#4a3527'),
      K = 6;
    for (let i = 0; i <= 4; i++) {
      const a = (i / 4) * TAU,
        x = Math.cos(a),
        z = Math.sin(a),
        p = v(x * 0.15, 0, z * 0.15, x, 0, z, wood);
      v(x * 0.1, 1.2, z * 0.1, x, 0, z, wood);
      if (i < 4) ix.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
    }
    for (const [y0, y1, r] of [
      [0.7, 2.5, 1.1],
      [1.75, 3.6, 0.85],
      [2.8, 5.1, 0.58],
    ]) {
      const o = pos.length / 3;
      for (let i = 0; i <= K; i++) {
        const a = (i / K) * TAU + y0,
          x = Math.cos(a),
          z = Math.sin(a),
          w = 1 + 0.14 * Math.sin(i * 2.7 + y0 * 3);
        v(x * r * w, y0, z * r * w, x * 0.85, 0.2, z * 0.85, dark);
        v(x * r * w * 0.74, y0 + (y1 - y0) * 0.25, z * r * w * 0.74, x * 0.6, 0.8, z * 0.6, i % 2 ? snow : mid);
        v(0, y1, 0, x * 0.4, 0.92, z * 0.4, snow);
        if (i < K) {
          const k = o + i * 3;
          ix.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4);
        }
      }
    }
    return geom(pos, nor, col, ix);
  })();
  const bark = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: THREE.DoubleSide });
  const wood = (n, a, b, sz) =>
    inst(
      spruce,
      bark,
      spot(n * q, a, b, (x, y, z, nn, i) => {
        if (from(nn.i) < 60 && nn.d < 34) return null; // край старта и в селото е поляна
        const s = sz * (0.6 + R() * 0.85);
        return {
          i,
          p: V(x, y - 0.2, z),
          q: new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.07, R() * 6.28, (R() - 0.5) * 0.07)),
          s: V(s * (0.85 + R() * 0.3), s, s * (0.85 + R() * 0.3)),
          c: C('#ffffff').multiplyScalar(0.82 + R() * 0.2),
        };
      }),
      150,
    );
  wood(1900, wl + 5, 140, 1.85);
  wood(260, wl + 4.4, 26, 1.05);

  // --- преспи край мантинелата и скали със снежни шапки
  const lump = new THREE.SphereGeometry(1, 8, 3, 0, TAU, 0, 1.75); // долната половина е в земята
  {
    const p = lump.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V(p.getX(i), p.getY(i), p.getZ(i));
      v.multiplyScalar(0.9 + 0.16 * Math.sin(v.x * 3.1 + v.z * 2.3) * Math.cos(v.y * 2.7));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    lump.computeVertexNormals();
  }
  const heaps = [];
  for (let i = 2; i < N; i++)
    for (const sd of [-1, 1]) {
      if (R() < 0.5 || from(i) < 70) continue; // там стои публиката
      const w = 1.5 + R() * 2.2;
      heaps.push({
        i,
        p: S.at(i, sd * (wl + 1.5 + w * 0.42 + R() * 0.7), -0.72),
        q: yaw(P.h[i] + (R() - 0.5) * 0.35),
        s: V(w * 0.72, 0.62 + R() * 0.75, STEP * (0.75 + R() * 0.55)),
        c: C('#e9effb').multiplyScalar(0.94 + R() * 0.1),
      });
    }
  const powder = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 });
  inst(lump, powder, heaps, 120);
  const rock = new THREE.IcosahedronGeometry(1, 1),
    rk = rock.attributes.position,
    rc = [];
  for (let i = 0; i < rk.count; i++) {
    const v = V(rk.getX(i), rk.getY(i), rk.getZ(i));
    v.multiplyScalar(0.8 + 0.34 * Math.sin(v.x * 4 + v.z * 3) * Math.cos(v.y * 5));
    rk.setXYZ(i, v.x, v.y * 0.75, v.z);
  }
  rock.computeVertexNormals();
  for (let i = 0; i < rk.count; i++) {
    const c = rock.attributes.normal.getY(i) > 0.42 ? C('#f1f5ff') : C('#7c8297');
    rc.push(c.r, c.g, c.b);
  }
  rock.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
  inst(
    rock,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    spot(260 * q, wl + 6, 90, (x, y, z, n, i) => {
      const s = 0.6 + Math.pow(R(), 2.2) * 2;
      return { i, p: V(x, y + s * 0.1, z), q: yaw(R() * 6), s: V(s * (0.8 + R() * 0.5), s * (0.7 + R() * 0.7), s) };
    }),
    90,
  );

  // --- високи червено-бели пръти: зиме по тях се познава къде свършва пътят
  const rods = [];
  for (let i = 3; i < N; i += 5) for (const sd of [-1, 1]) if (P.k[i] * sd < 0.006) rods.push({ p: S.at(i, sd * (h + 1.5), 0.95), q: yaw(P.h[i]) });
  inst(
    merge([0, 1, 2, 3, 4].map(k => [cyl(0.05, 0.05, 0.42, 6), k % 2 ? '#fbf5f1' : '#e0301e', [0, -0.95 + k * 0.42 + 0.21, 0]])),
    solid,
    rods,
    90,
  );

  // --- хижи: дървени стени, светнали прозорци, дебел сняг на покрива
  const glass = canvasTex(256, 128, (x, w, H) => {
    x.fillStyle = '#ffcf7a';
    x.fillRect(0, 0, w, H);
    const g = x.createRadialGradient(w / 2, H * 0.7, 6, w / 2, H * 0.6, w * 0.6);
    g.addColorStop(0, '#fff3cf');
    g.addColorStop(1, 'rgba(255,170,70,.7)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, H);
    x.fillStyle = '#5b341b';
    for (const k of [0, 0.25, 0.5, 0.75, 1]) x.fillRect(k * w - 6, 0, 12, H);
    x.fillRect(0, H / 2 - 4, w, 8);
    x.fillRect(0, 0, w, 8);
    x.fillRect(0, H - 8, w, 8);
  });
  const lit = new THREE.MeshBasicMaterial({ map: glass, color: C('#ffffff').multiplyScalar(1.5) });
  // снежният покрив: два дебели наклона
  const roofs = (W, D, y, k) => {
    const a = Math.atan(k),
      len = (W / 2 + 0.9) / Math.cos(a);
    return [1, -1].flatMap(s => [
      [box(len, 0.16, D + 1.5), '#5b3a24', [(s * (W / 2 + 0.9)) / 2, y + ((W / 2 - 0.45) * k) / 2 - 0.08, 0], [0, 0, -s * a]],
      [box(len + 0.05, 0.42, D + 1.7), '#f4f7ff', [(s * (W / 2 + 0.95)) / 2, y + ((W / 2 - 0.45) * k) / 2 + 0.2, 0], [0, 0, -s * a]],
    ]);
  };
  const chalet = (W, D, H, c1, c2) => {
    const k = 0.72,
      top = H + (W / 2) * k,
      gab = new THREE.BufferGeometry(),
      pts = [];
    // триъгълникът под покрива отпред и отзад
    for (const e of [1, -1]) {
      const T = [[-W / 2, H, (e * D) / 2], [W / 2, H, (e * D) / 2], [0, top, (e * D) / 2]];
      for (const j of e > 0 ? [0, 1, 2] : [1, 0, 2]) pts.push(...T[j]);
    }
    gab.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    gab.computeVertexNormals();
    const body = merge([
      [box(W + 0.3, 7, D + 0.3), '#8d8a88', [0, -2.5, 0]],
      [new THREE.SphereGeometry(1, 14, 5, 0, TAU, 0, Math.PI / 2).scale(W * 0.98, 3.4, D * 0.94), '#eef3ff', [0, -2.5, 0]], // навятият сняг около нея
      [box(W, H - 1, D), c1, [0, 1 + (H - 1) / 2, 0]],
      [gab, c2],
      ...[0, 1, 2, 3, 4, 5].map(i => [box(W + 0.12, 0.05, D + 0.12), '#3a2415', [0, 1.1 + (i * (H - 1.1)) / 5.4, 0]]),
      ...roofs(W, D, H, k),
      [box(0.9, 2.6, 0.9), '#77706c', [W * 0.24, top - 0.4, -D * 0.2]],
      [box(1.15, 0.34, 1.15), '#f4f7ff', [W * 0.24, top + 1.0, -D * 0.2]],
      // балкон и врата
      [box(W * 0.94, 0.14, 1.3), '#5b3a24', [0, H * 0.56, D / 2 + 0.6]],
      [box(W * 0.94, 0.09, 0.09), '#5b3a24', [0, H * 0.56 + 0.95, D / 2 + 1.2]],
      ...[-3, -2, -1, 0, 1, 2, 3].map(i => [box(0.09, 0.95, 0.07), '#5b3a24', [(i / 3) * W * 0.46, H * 0.56 + 0.5, D / 2 + 1.2]]),
      [box(1.25, 2.2, 0.14), '#7a2418', [-W * 0.27, 1.1, D / 2 + 0.04]],
    ]);
    // прозорците са отделна мрежа: светят сами
    const p = [],
      uv = [],
      ix = [],
      win = (x, y, w, hh, z, e) => {
        const o = p.length / 3;
        p.push(x - (e * w) / 2, y - hh / 2, z, x + (e * w) / 2, y - hh / 2, z, x + (e * w) / 2, y + hh / 2, z, x - (e * w) / 2, y + hh / 2, z);
        uv.push(0, 0, w / 2.6, 0, w / 2.6, 1, 0, 1);
        ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      },
      side = (z, y, w, hh, x, e) => {
        const o = p.length / 3;
        p.push(x, y - hh / 2, z + (e * w) / 2, x, y - hh / 2, z - (e * w) / 2, x, y + hh / 2, z - (e * w) / 2, x, y + hh / 2, z + (e * w) / 2);
        uv.push(0, 0, w / 2.6, 0, w / 2.6, 1, 0, 1);
        ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      };
    for (const e of [1, -1]) {
      win(W * 0.18, 1.75, 2.6, 1.3, e * (D / 2 + 0.07), e);
      win(-W * 0.24, H * 0.56 + 1.25, 1.9, 1.25, e * (D / 2 + 0.07), e);
      win(W * 0.24, H * 0.56 + 1.25, 1.9, 1.25, e * (D / 2 + 0.07), e);
      win(0, H + (top - H) * 0.36, 1.5, 1.1, e * (D / 2 + 0.07), e);
      for (const z of [-D * 0.25, D * 0.25]) side(z, 1.9, 1.9, 1.3, e * (W / 2 + 0.07), e);
    }
    const w = new THREE.BufferGeometry();
    w.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    w.setIndex(ix);
    return { body, w, W, D, top, H, chim: [W * 0.24, top + 1.3, -D * 0.2] };
  };
  const kinds = [chalet(8.4, 9.4, 5, '#8a5228', '#a2683a'), chalet(10.5, 8.6, 5.6, '#6f3f20', '#8f5a30'), chalet(7.2, 7.6, 4.6, '#9a3b28', '#b45a40')],
    smoke = [],
    free = apart(),
    house = (x, y, z, a, k, s = 1) => {
      const K = kinds[k % 3],
        o = put(K.body, solid, x, y - 0.25, z, a),
        g = new THREE.Mesh(K.w, lit);
      o.scale.setScalar(s);
      o.add(g);
      const c = V(...K.chim).multiplyScalar(s).applyAxisAngle(V(0, 1, 0), a);
      smoke.push(V(x + c.x, y - 0.25 + c.y, z + c.z));
    };
  let made = 0;
  // селото край финала, няколко хижи край старта и самотни къщи по склона
  const near = (n, i0, i1, a, b, r) => {
    for (let t = 0, k = 0; t < n * 14 && k < n; t++) {
      const i = Math.floor(i0 + R() * (i1 - i0)),
        sd = R() < 0.5 ? 1 : -1,
        d = a + R() * (b - a),
        x = P.x[P.at(i)] + Math.cos(P.h[P.at(i)]) * d * sd,
        z = P.z[P.at(i)] - Math.sin(P.h[P.at(i)]) * d * sd,
        H = S.heightAt(x, z);
      if (!H.n || H.n.d < a - 2 || !free(x, z, r)) continue;
      const lo = Math.min(...[[5, 5], [-5, 5], [5, -5], [-5, -5]].map(([u, w]) => S.heightAt(x + u, z + w).y));
      if (H.y - lo > 4.2) continue;
      house(x, lo + 0.6, z, face(H.n.i, x, z) + (R() - 0.5) * 0.5, made++, 1 + R() * 0.25);
      k++;
    }
  };
  near(Math.round(20 * Math.max(0.6, q)), P.end - 62, Math.min(N - 4, P.end + 40), wl + 13, 74, 17);
  near(6, 2, P.line + 26, wl + 14, 48, 18);
  near(Math.round(9 * Math.max(0.6, q)), P.line + 50, P.end - 90, wl + 15, 52, 60);

  // пушек от комините: бавни бели кълба
  {
    const K = 5,
      m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#c9c3da', transparent: true, opacity: 0.3, depthWrite: false }), smoke.length * K),
      M = new THREE.Matrix4();
    m.frustumCulled = false;
    scene.add(m);
    S.tick.push(t => {
      smoke.forEach((c, j) => {
        for (let k = 0; k < K; k++) {
          const u = (t * 0.11 + k / K + j * 0.37) % 1,
            s = 0.25 + u * 1.5;
          M.makeScale(s, s, s).setPosition(c.x + u * u * 4 + Math.sin(u * 5 + j) * 0.3, c.y + u * 6.5, c.z + u * 1.6);
          m.setMatrixAt(j * K + k, M);
        }
      });
      m.instanceMatrix.needsUpdate = true;
    });
  }

  // --- гирлянди с цветни крушки над селото и над старта
  const HUE = ['#ff2a1c', '#ffae12', '#1fc044', '#1e8dff', '#ff3fb4'],
    post = [],
    bulb = [];
  for (const [a, b] of [
    [P.line - 8, P.line + 16],
    [P.end - 58, Math.min(N - 8, P.end + 20)],
  ])
    for (let i = a; i < b; i += 6)
      for (const sd of [-1, 1]) {
        const at = j => S.at(P.at(j), sd * (wl + 1.0), 5.4);
        post.push({ p: S.at(i, sd * (wl + 1.0), 2.3), q: yaw(P.h[i]) });
        const A = at(i),
          B = at(i + 6),
          across = i % 12 === (a % 12 + 12) % 12 && sd > 0,
          D = S.at(i, -wl - 1.0, 5.4);
        for (let k = 0; k < 11; k++) {
          const f = (k + 0.5) / 11,
            p = A.clone().lerp(B, f);
          p.y -= 1.3 * 4 * f * (1 - f) * 0.9;
          if (i + 6 < b) bulb.push({ i, p, q: yaw(0), c: C(HUE[(k + i) % 5]).multiplyScalar(1.25) });
          if (across) {
            const w = A.clone().lerp(D, f);
            w.y += 1.6 - 1.1 * 4 * f * (1 - f);
            bulb.push({ i, p: w, q: yaw(0), c: C(HUE[(k + 2) % 5]).multiplyScalar(1.25) });
          }
        }
      }
  inst(cyl(0.07, 0.1, 6.4, 6), new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.9 }), post, 60);
  inst(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bulb, 260);

  // --- голямото коледно дърво в селото
  {
    const i = P.end + 12,
      sd = 1,
      p = S.at(P.at(i), sd * (wl + 15), 0),
      y = S.heightAt(p.x, p.z).y,
      t = new THREE.Mesh(spruce, bark),
      B = [];
    t.position.set(p.x, y - 0.4, p.z);
    t.scale.set(4.4, 4.2, 4.4);
    scene.add(t);
    for (let k = 0; k < 90; k++) {
      const u = k / 90,
        w = 1 - u,
        a = u * TAU * 7;
      B.push({ p: V(p.x + Math.cos(a) * (0.35 + 4.5 * w), y + 3.0 + u * 17.4, p.z + Math.sin(a) * (0.35 + 4.5 * w)), q: yaw(0), s: V(1.5, 1.5, 1.5), c: C(HUE[k % 5]).multiplyScalar(1.3) });
    }
    inst(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), B, 90);
    const star = [];
    for (let k = 0; k < 5; k++) star.push([new THREE.ConeGeometry(0.42, 1.5, 4), '#ffffff', [Math.sin((k * TAU) / 5) * 0.75, Math.cos((k * TAU) / 5) * 0.75, 0], [0, 0, -(k * TAU) / 5]]);
    const s = new THREE.Mesh(merge(star), new THREE.MeshBasicMaterial({ color: C('#ffc52e').multiplyScalar(1.5) }));
    s.position.set(p.x, y + 21.6, p.z);
    s.rotation.y = P.h[P.at(i)];
    scene.add(s);
  }

  // --- снежни човеци с моркови и шапки
  const man = merge([
    [new THREE.SphereGeometry(0.62, 9, 6), '#f7f9ff', [0, 0.5, 0]],
    [new THREE.SphereGeometry(0.45, 9, 6), '#f7f9ff', [0, 1.32, 0]],
    [new THREE.SphereGeometry(0.32, 9, 6), '#f7f9ff', [0, 1.95, 0]],
    [new THREE.ConeGeometry(0.06, 0.5, 7), '#ff7a1c', [0, 1.95, 0.5], [Math.PI / 2, 0, 0]],
    [new THREE.SphereGeometry(0.045, 4, 3), '#14161c', [0.12, 2.06, 0.28]],
    [new THREE.SphereGeometry(0.045, 4, 3), '#14161c', [-0.12, 2.06, 0.28]],
    ...[1.12, 1.32, 1.5].map(y => [new THREE.SphereGeometry(0.045, 4, 3), '#14161c', [0, y, 0.43 - Math.abs(y - 1.32) * 0.18]]),
    [new THREE.TorusGeometry(0.31, 0.085, 4, 9).rotateX(Math.PI / 2), '#d3261c', [0, 1.68, 0]],
    [box(0.13, 0.5, 0.06), '#d3261c', [0.2, 1.45, 0.36], [0.2, 0, 0.1]],
    [cyl(0.44, 0.44, 0.05, 9), '#1b1d24', [0, 2.2, 0]],
    [cyl(0.27, 0.29, 0.42, 9), '#1b1d24', [0, 2.42, 0]],
    [cyl(0.295, 0.3, 0.09, 9), '#d3261c', [0, 2.27, 0]],
    [cyl(0.03, 0.035, 0.95, 5), '#5b3a24', [0.72, 1.5, 0], [0, 0, -1.0]],
    [cyl(0.03, 0.035, 0.95, 5), '#5b3a24', [-0.72, 1.5, 0], [0, 0, 1.0]],
  ]);
  const manAt = apart();
  inst(
    man,
    solid,
    spot(30, wl + 3.6, wl + 9, (x, y, z, n, i) => (manAt(x, z, 26) ? { i, p: V(x, y - 0.05, z), q: yaw(face(n.i, x, z) + (R() - 0.5) * 0.7), s: V(1, 1, 1).multiplyScalar(0.85 + R() * 0.4) } : null)),
    40,
  );

  // --- лифтът: стълбове нагоре по склона, въже и цветни кабинки, които се движат
  {
    const a = P.line + 14,
      b = Math.min(P.end - 60, P.line + 330),
      A = S.at(a, -(wl + 34), 0),
      B = S.at(b, wl + 40, 0),
      n = 9,
      pyl = [],
      pt = [];
    for (let k = 0; k <= n; k++) {
      const p = A.clone().lerp(B, k / n),
        g = S.heightAt(p.x, p.z);
      pt.push(V(p.x, g.y + 15, p.z));
    }
    for (let it = 0; it < 6; it++) for (let k = 1; k < n; k++) pt[k].y = Math.max(pt[k].y, (pt[k - 1].y + pt[k + 1].y) / 2 - 1.5);
    const dir = Math.atan2(B.x - A.x, B.z - A.z),
      sx = Math.cos(dir),
      sz = -Math.sin(dir);
    pt.forEach(p => {
      const g = S.heightAt(p.x, p.z),
        H = p.y - g.y + 1;
      if (g.n && g.n.d < wl + 4) return; // стълб не стои на пътя
      pyl.push({ p: V(p.x, g.y - 1 + H / 2, p.z), q: yaw(dir), s: V(1, H, 1), y: p.y });
    });
    const steel = new THREE.MeshStandardMaterial({ color: '#8d96a6', roughness: 0.5, metalness: 0.4 });
    inst(cyl(0.28, 0.42, 1, 10), steel, pyl, 20);
    inst(box(5.4, 0.3, 0.5), steel, pyl.map(o => ({ p: V(o.p.x, o.y, o.p.z), q: o.q })), 20);
    // въжето провисва между стълбовете
    const rope = s => {
        const L2 = [];
        for (let k = 0; k < n; k++)
          for (let j = 0; j < 8; j++) {
            const f = j / 8,
              p = pt[k].clone().lerp(pt[k + 1], f);
            p.y -= 2.2 * 4 * f * (1 - f) * 0.6;
            L2.push(p.add(V(sx * s, 0.2, sz * s)));
          }
        L2.push(pt[n].clone().add(V(sx * s, 0.2, sz * s)));
        return L2;
      },
      lines = [rope(2.4), rope(-2.4)];
    for (const l of lines) scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 90, 0.045, 4), new THREE.MeshStandardMaterial({ color: '#2b2f38', roughness: 0.7 })));
    const K = 11,
      cab = new THREE.InstancedMesh(
        merge([
          [box(1.9, 1.75, 1.5), '#ffffff', [0, -3.1, 0]],
          [box(1.95, 0.75, 1.55), '#2c3a4d', [0, -2.85, 0]],
          [box(2.0, 0.16, 1.6), '#f4f7ff', [0, -2.15, 0]],
          [cyl(0.05, 0.05, 2.1, 5), '#3a3f4a', [0, -1.1, 0]],
        ]),
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }),
        K * 2,
      ),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      E = new THREE.Euler(),
      one = V(1, 1, 1);
    for (let k = 0; k < K * 2; k++) cab.setColorAt(k, C(['#d3261c', '#2467d6', '#e0a92e', '#2f9c62'][k % 4]));
    cab.frustumCulled = false;
    scene.add(cab);
    S.tick.push(t => {
      for (let k = 0; k < K * 2; k++) {
        const l = lines[k % 2],
          u = ((k >> 1) / K + t * 0.006 * (k % 2 ? 1 : -1) + 9) % 1,
          f = u * (l.length - 1),
          i = Math.min(l.length - 2, Math.floor(f)),
          p = l[i].clone().lerp(l[i + 1], f - i);
        cab.setMatrixAt(k, M.compose(p, Q.setFromEuler(E.set(0, dir, 0.05 * Math.sin(t * 1.3 + k))), one));
      }
      cab.instanceMatrix.needsUpdate = true;
    });
  }

  // --- снегорин край пътя
  const plow = merge([
    [box(2.4, 1.3, 5.4), '#f08a1c', [0, 1.45, -0.6]],
    [box(2.3, 1.5, 1.7), '#f08a1c', [0, 2.7, 1.3]],
    [box(2.34, 0.75, 1.3), '#22303f', [0, 2.95, 1.55]],
    [box(2.4, 0.18, 1.9), '#f4f7ff', [0, 3.55, 1.3]],
    [box(2.1, 0.9, 3.2), '#8a8f99', [0, 2.4, -1.6]],
    [box(1.9, 0.4, 3.0), '#f4f7ff', [0, 2.95, -1.6]],
    [cyl(0.95, 0.95, 3.7, 14, true).rotateZ(Math.PI / 2), '#f2c230', [0, 0.95, 3.1]],
    [cyl(0.16, 0.2, 0.24, 10), '#ffb21e', [0, 3.78, 1.3]],
    ...[1.6, -0.9, -2.2].flatMap(z => [1, -1].map(s => [cyl(0.55, 0.55, 0.42, 14).rotateZ(Math.PI / 2), '#17181c', [s * 1.12, 0.55, z]])),
  ]);
  const dbl = solid.clone();
  dbl.side = THREE.DoubleSide;
  for (const f of [0.31, 0.68]) {
    let i = Math.floor(P.line + (P.end - P.line) * f);
    while (Math.abs(P.k[i]) > 0.003 && i < P.end - 60) i++;
    const sd = f < 0.5 ? 1 : -1,
      p = S.at(i, sd * (wl + 3.4), -0.75);
    put(plow, dbl, p.x, p.y, p.z, P.h[i] + (sd > 0 ? 0.12 : Math.PI + 0.12));
  }

  // --- падащ сняг: пухчета около камерата, а при бързо каране се разтягат
  const n = Math.round(1500 * Math.max(0.5, Math.min(1, q))),
    p = new Float32Array(n * 6),
    e = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = [R(), R(), R()];
    p.set([...a, ...a], i * 6);
    e[i * 2 + 1] = 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const u = { tm: { value: 0 }, vl: { value: V(0, 0, 0) } },
    m = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: u,
        vertexShader:
          'attribute float e; uniform float tm; uniform vec3 vl; varying float a; void main(){ vec3 b=vec3(34.0,18.0,34.0); vec3 sw=vec3(sin(tm*.9+position.y*40.0),0.0,cos(tm*.7+position.x*40.0))*.5; vec3 w=position*b+vec3(1.6,-2.3,.9)*tm+sw; vec3 c=cameraPosition; w=c+mod(w-c,b)-b*.5; vec3 d=vec3(1.6,-2.3,.9)-vl; float l=length(d); w-=d/l*e*(.045+l*.0085); a=(.8-.25*min(1.0,l/60.0))*(1.0-e*.55)*smoothstep(1.2,3.5,distance(w,c)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}',
        fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(vec3(.94,.95,1.0),a); }',
      }),
    );
  m.frustumCulled = false;
  scene.add(m);
  S.tick.push(t => {
    u.tm.value = t;
  });
  S.rain = u; // play.js подава скоростта на камерата, както при дъжда
}
