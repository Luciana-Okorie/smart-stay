import { useEffect, useRef, useState } from "react";
import * as T from "three";
export default function Panorama({ url }: { url: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const el = host.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true });
    } catch {
      fail(true);
      return;
    }
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(70, 1, 0.1, 100),
      canvas = renderer.domElement;
    let active = true,
      yaw = 0,
      pitch = 0;
    const draw = () => {
      if (!active) return;
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      renderer.render(scene, camera);
    };
    const texture = new T.TextureLoader().load(
      url,
      draw,
      undefined,
      () => active && fail(true),
    );
    texture.colorSpace = T.SRGBColorSpace;
    const sphere = new T.Mesh(
      new T.SphereGeometry(20, 64, 48),
      new T.MeshBasicMaterial({ map: texture, side: T.BackSide }),
    );
    sphere.geometry.scale(-1, 1, 1);
    sphere.material.side = T.FrontSide;
    scene.add(sphere);
    el.append(canvas);
    canvas.style.touchAction = "none";
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Panorama. Use arrow keys or drag to rotate.",
    );
    const rotate = (x: number, y: number) => {
      yaw += x;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + y));
      draw();
    };
    canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId))
        rotate(e.movementX * 0.004, e.movementY * 0.004);
    };
    canvas.onkeydown = (e) => {
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        rotate(
          e.key === "ArrowRight" ? -0.1 : e.key === "ArrowLeft" ? 0.1 : 0,
          e.key === "ArrowUp" ? 0.1 : e.key === "ArrowDown" ? -0.1 : 0,
        );
      }
    };
    const observer = new ResizeObserver(() => {
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      draw();
    });
    observer.observe(el);
    return () => {
      active = false;
      observer.disconnect();
      canvas.remove();
      texture.dispose();
      sphere.material.dispose();
      sphere.geometry.dispose();
      renderer.dispose();
    };
  }, [url]);
  return failed ? (
    <p>Panorama unavailable. Choose a photo or 3D tour.</p>
  ) : (
    <div className="stage" ref={host} />
  );
}
