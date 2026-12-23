import { useState, useRef, useEffect } from "react";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export default function Tour({
  room,
  photo,
  tone,
}: {
  room: string;
  photo: string;
  tone: string;
}) {
  const host = useRef<HTMLDivElement>(null),
    control = useRef((x: string) => {}),
    [night, N] = useState(false),
    [area, A] = useState("Bedroom"),
    [fallback, F] = useState(false),
    [big, Z] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true });
    } catch {
      F(true);
      return;
    }
    const s = new T.Scene(),
      c = new T.PerspectiveCamera(72, 1, 0.05, 60),
      canvas = renderer.domElement;
    el.appendChild(canvas);
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
    let active = true,
      yaw = 0,
      pitch = -0.12;
    function draw() {
      if (!active) return;
      c.rotation.set(pitch, yaw, 0, "YXZ");
      renderer.render(s, c);
    }
    const observer = new ResizeObserver(() => {
      c.aspect = el.clientWidth / el.clientHeight;
      c.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      draw();
    });
    observer.observe(el);
    const classic = room === "Classic",
      sky = room === "Sky",
      bath = area === "Bath",
      accent = sky ? 0x975839 : classic ? 0x44594b : 0x23575c,
      wood = /^#[a-f0-9]{6}$/i.test(tone)
        ? Number.parseInt(tone.slice(1), 16)
        : 0x875435,
      cream = 0xf6ead9;
    const add = (obj: T.Object3D, x: number, y: number, z: number) => {
      obj.position.set(x, y, z);
      s.add(obj);
    };
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
      r = 0,
    ) {
      const obj = new T.Mesh(
        r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
        new T.MeshStandardMaterial({ color }),
      );
      add(obj, x, y, z);
      return obj;
    }
    function orb(
      x: number,
      y: number,
      z: number,
      a: number,
      b: number,
      d: number,
      color: number,
    ) {
      let o = new T.Mesh(
        new T.SphereGeometry(1, 24, 14),
        new T.MeshStandardMaterial({ color }),
      );
      o.scale.set(a, b, d);
      add(o, x, y, z);
      return o;
    }
    const texture = new T.TextureLoader().load("/" + photo + ".jpg", draw);
    texture.colorSpace = T.SRGBColorSpace;
    const view = new T.Mesh(
      new T.PlaneGeometry(20, 11),
      new T.MeshBasicMaterial({
        map: texture,
        color: night ? 0x53689a : 0xffffff,
      }),
    );
    view.rotation.y = -Math.PI / 2;
    add(view, 6, 2, 0);
    add(
      new T.HemisphereLight(
        night ? 0x96a0ca : 0xfff7ea,
        0xe6cdb8,
        night ? 0.6 : 1.8,
      ),
      0,
      3,
      0,
    );
    add(new T.DirectionalLight(0xffeed3, night ? 0.1 : 1.65), 5, 5, 1);
    box(0, 3.45, 0, 8, 0.1, 8, cream);
    box(0, 1.7, 4, 8, 3.5, 0.1, cream);
    box(-4, 1.7, 0, 0.1, 3.5, 8, cream);
    box(0, 1.7, -4, 8, 3.5, 0.1, bath ? 0x77908c : accent);
    for (let i = 0; i < 32; i++)
      box(
        0,
        0,
        -3.88 + i * 0.25,
        11,
        0.1,
        0.249,
        bath ? 0xe6dfce : 0xb58559 + (i % 4) * 0x040404,
      );
    for (let i = -4; i <= 4; i += 2)
      box(3.85, 1.7, i, 0.08, 3.4, 0.07, 0x282825);
    for (let i = 0; i < 16; i++)
      box(
        3.68 - (i % 2) * 0.055,
        1.72,
        (i < 8 ? -3.95 : 2.9) + (i % 8) * 0.14,
        0.12,
        3.35,
        0.15,
        cream,
        0.04,
      );
    box(5.3, 1, 0, 0.08, 0.07, 8, wood);
    for (let i = -4; i <= 4; i += 0.4) box(5.3, 0.5, i, 0.04, 1, 0.04, wood);
    if (bath) {
      for (let j = 0; j < 18; j++)
        box(j * 0.45 - 3.9, 1.7, -3.9, 0.43, 3.4, 0.04, 0x577670);
      orb(0.35, 0.48, -2.4, 1.65, 0.55, 0.86, 0xfffaf5);
      orb(0.35, 0.8, -2.4, 1.46, 0.3, 0.7, 0x94cccf);
      box(-3.35, 0.5, -0.5, 1.2, 1, 3, wood);
      box(-3.35, 1, -0.5, 1.3, 0.15, 3.2, cream);
      orb(-3.88, 2, -0.5, 0.08, 0.81, 0.81, 0xabc4ce);
      orb(-3.27, 1.14, -0.5, 0.47, 0.2, 0.6, 0xffffff);
    } else {
      const w = classic ? 1.85 : 2.55;
      for (let i = 0; i < 62; i++)
        box(-3.94 + i * 0.129, 1.68, -3.89, 0.088, 3.36, 0.09, wood);
      box(0, 0.07, -1, 4.9, 0.035, 4.6, 0xd7bfa1);
      for (let i = 0; i < 7; i++)
        box(0, 0.095, 0.65 + i * 0.09, 4.85, 0.01, 0.026, accent);
      box(0, 0.91, -3.63, w + 1, 1.75, 0.25, accent, 0.12);
      box(0, 0.32, -2.14, w + 0.16, 0.48, 2.85, wood, 0.08);
      box(0, 0.74, -2.13, w, 0.47, 2.84, cream, 0.17);
      box(0, 0.94, -1.71, w + 0.06, 0.23, 2.03, 0xfffcf0, 0.1);
      box(0, 1.06, -1.18, w + 0.08, 0.09, 0.7, accent, 0.04);
      for (const sign of [-1, 1]) {
        let x = sign * (w / 2 + 0.63);
        box(
          sign * w * 0.24,
          1.19,
          -3.06,
          w * 0.46,
          0.64,
          0.32,
          cream,
          0.15,
        ).rotation.x = -0.31;
        box(
          sign * 0.32,
          1.21,
          -2.76,
          0.56,
          0.54,
          0.26,
          sky ? 0xdfad6a : accent,
          0.1,
        ).rotation.z = 0.08 * sign;
        box(x, 0.42, -3.18, 0.78, 0.74, 0.72, wood, 0.035);
        box(x, 2.8, -3.15, 0.025, 1.3, 0.025, 0x352513);
        const lamp = orb(x, 2.03, -3.15, 0.23, 0.26, 0.23, 0xffda91);
        lamp.material.emissive.setHex(0xeaa046);
        add(new T.PointLight(0xffb653, night ? 8 : 3, 5), x, 1.89, -3);
      }
      box(-3.83, 1.62, 0, 0.15, 1.4, 2.25, 0x212827);
      box(-3.5, 0.41, 0, 1, 0.68, 3, wood);
      if (!classic) {
        box(0.5, 0.47, 3.14, 3, 0.72, 1.18, accent, 0.16);
        box(0.5, 1.03, 3.59, 3, 1, 0.32, accent, 0.14);
        box(0.5, 0.34, 1.97, 1.8, 0.12, 0.85, wood, 0.05);
        box(0.5, 0.18, 1.97, 1, 0.34, 0.5, 0x423325);
      }
      if (sky) box(-2.9, 1.7, 3.6, 1.3, 3.4, 0.7, wood);
    }
    orb(2.94, 0.42, -3, 0.42, 0.51, 0.42, 0xcc9567);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4;
      const leaf = orb(
        2.94 + 0.26 * Math.cos(a),
        1.25 + j * 0.058,
        -3 + 0.26 * Math.sin(a),
        0.14,
        0.8,
        0.085,
        0x386345,
      );
      leaf.rotation.z = 0.55 * Math.cos(a);
      leaf.rotation.x = 0.55 * Math.sin(a);
    }
    add(new T.PointLight(0xffdca2, night ? 6 : 2, 9), 0, 2.9, 1);
    function reset() {
      c.position.set(1.1, 1.52, 2.12);
      yaw = 0.24;
      pitch = -0.14;
      c.fov = 72;
      if (area === "Balcony") {
        c.position.set(3, 1.55, 0);
        yaw = -1.57;
      }
      if (area === "Lounge") {
        c.position.set(-1.7, 1.52, 0.25);
        yaw = -2.57;
        pitch = -0.24;
      }
      c.updateProjectionMatrix();
      draw();
    }
    reset();
    canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        yaw -= e.movementX * 0.006;
        pitch = T.MathUtils.clamp(pitch - e.movementY * 0.006, -1.3, 1.3);
        draw();
      }
    };
    control.current = (x) => {
      if (x === "Reset") reset();
      else if (x === "+" || x === "−") {
        c.fov = T.MathUtils.clamp(c.fov + (x === "+" ? -9 : 9), 32, 95);
        c.updateProjectionMatrix();
      } else {
        const step = x === "Forward" ? -0.36 : 0.36;
        c.translateZ(step);
        c.position.y = 1.52;
        c.position.x = T.MathUtils.clamp(c.position.x, -2.45, 3.35);
        c.position.z = T.MathUtils.clamp(
          c.position.z,
          Math.abs(c.position.x) < 2 ? -0.15 : -2,
          classic ? 3 : 1.55,
        );
      }
      draw();
    };
    return () => {
      active = false;
      observer.disconnect();
      s.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      texture.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [room, night, area, photo, tone]);
  return (
    <div className={big ? "cinema" : ""}>
      <div className="stage" ref={host}>
        {fallback && (
          <img alt="Room photo" src="/1578683010236-d716f9a3f461.jpg" />
        )}
      </div>
      {fallback ? (
        <p>3D unavailable on this device. Photo mode enabled.</p>
      ) : (
        <>
          <div className="tools">
            {[
              "Bedroom",
              "Bath",
              ...(room === "Classic" ? [] : ["Lounge"]),
              "Balcony",
            ].map((x) => (
              <button
                key={x}
                className={area === x ? "active" : ""}
                onClick={() => A(x)}
              >
                {x}
              </button>
            ))}
            <button onClick={() => N(!night)}>{night ? "Day" : "Night"}</button>
            <button onClick={() => Z(!big)}>{big ? "Exit" : "Expand"}</button>
          </div>
          <div className="tools">
            {["−", "+", "Forward", "Back", "Reset"].map((x) => (
              <button key={x} onClick={() => control.current(x)}>
                {x}
              </button>
            ))}
          </div>
          <p>Drag to look around · + / − to zoom · Illustrative 3D model</p>
        </>
      )}
    </div>
  );
}
