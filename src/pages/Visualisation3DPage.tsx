import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildSceneData, qualityColor } from "../features/visualisation/buildSceneData";
import { runPrediction } from "../features/prediction/prediction";
import { useAppStore } from "../store/useAppStore";

export function Visualisation3DPage() {
  const { piles, records, selectedPileId, settings } = useAppStore();
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  const mountRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [visible, setVisible] = useState({ surveyed: true, relative: true, estimated: true, labels: true, toes: true });
  const [cameraCommand, setCameraCommand] = useState<"top" | "iso" | "section" | "reset" | "fit" | "focus" | undefined>();
  const [verticalExaggeration, setVerticalExaggeration] = useState(1);
  const sceneData = useMemo(() => (pile ? buildSceneData(pile, records, settings) : undefined), [pile, records, settings]);
  const result = useMemo(() => (pile ? runPrediction(pile, records, settings) : undefined), [pile, records, settings]);

  useEffect(() => {
    if (!mountRef.current || !pile || !sceneData) return;
    const mount = mountRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f5f7fa");
    const camera = new THREE.PerspectiveCamera(55, mount.clientWidth / mount.clientHeight, 0.1, 2000);
    camera.position.set(34, -54, 42);
    cameraRef.current = camera;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;
    scene.add(new THREE.AmbientLight("#ffffff", 0.75));
    const light = new THREE.DirectionalLight("#ffffff", 1.3);
    light.position.set(20, -30, 50);
    scene.add(light);
    const grid = new THREE.GridHelper(80, 16, "#8793a2", "#d1d7df");
    scene.add(grid);

    const pileMarker = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 8, 24), new THREE.MeshStandardMaterial({ color: "#111827" }));
    pileMarker.scale.y = verticalExaggeration;
    pileMarker.position.set(pile.x ?? 0, 4 * verticalExaggeration, -(pile.y ?? 0));
    scene.add(pileMarker);

    sceneData.anchors.forEach(({ record, line }) => {
      if (!line || !visible[record.dataQuality]) return;
      const material = new THREE.LineBasicMaterial({ color: qualityColor[record.dataQuality], linewidth: 2 });
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(line.collar.x, line.collar.z * verticalExaggeration, -line.collar.y),
        new THREE.Vector3(line.toe.x, line.toe.z * verticalExaggeration, -line.toe.y)
      ]);
      scene.add(new THREE.Line(geometry, material));
      if (visible.toes) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), new THREE.MeshStandardMaterial({ color: "#6b7280" }));
        toe.position.set(line.toe.x, line.toe.z * verticalExaggeration, -line.toe.y);
        scene.add(toe);
      }
    });

    sceneData.controlPoints.forEach((point) => {
      if (!visible[point.dataQuality]) return;
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 20), new THREE.MeshStandardMaterial({ color: qualityColor[point.dataQuality] }));
      mesh.position.set(point.x, point.z * verticalExaggeration, -point.y);
      scene.add(mesh);
    });

    if (result?.predictedRockHeadRL !== undefined) {
      const material = new THREE.MeshStandardMaterial({ color: "#8b5cf6", opacity: 0.28, transparent: true, side: THREE.DoubleSide });
      const geometry = new THREE.PlaneGeometry(40, 40, 8, 8);
      const surface = new THREE.Mesh(geometry, material);
      surface.rotation.x = -Math.PI / 2;
      surface.position.set(pile.x ?? 0, result.predictedRockHeadRL * verticalExaggeration, -(pile.y ?? 0));
      scene.add(surface);
    }

    const handleResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", handleResize);
    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      cameraRef.current = null;
      controlsRef.current = null;
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [pile, sceneData, visible, result, verticalExaggeration]);

  useEffect(() => {
    if (!cameraCommand || !cameraRef.current || !controlsRef.current || !pile) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const target = new THREE.Vector3(pile.x ?? 0, (result?.predictedRockHeadRL ?? pile.collarRL ?? 0) * verticalExaggeration, -(pile.y ?? 0));
    controls.target.copy(target);
    if (cameraCommand === "top") camera.position.set(target.x, target.y + 90, target.z + 0.1);
    if (cameraCommand === "iso" || cameraCommand === "reset") camera.position.set(target.x + 34, target.y + 42, target.z - 54);
    if (cameraCommand === "section") camera.position.set(target.x + 60, target.y + 18, target.z);
    if (cameraCommand === "fit") camera.position.set(target.x + 55, target.y + 65, target.z - 55);
    if (cameraCommand === "focus") camera.position.set(target.x + 18, target.y + 24, target.z - 18);
    camera.lookAt(target);
    controls.update();
    setCameraCommand(undefined);
  }, [cameraCommand, pile, result, verticalExaggeration]);

  return (
    <div className="visual-page">
      <div className="visual-toolbar">
        {(["surveyed", "relative", "estimated"] as const).map((quality) => (
          <label key={quality}><input type="checkbox" checked={visible[quality]} onChange={(event) => setVisible({ ...visible, [quality]: event.target.checked })} /> {quality}</label>
        ))}
        <label><input type="checkbox" checked={visible.toes} onChange={(event) => setVisible({ ...visible, toes: event.target.checked })} /> toe points</label>
        <button onClick={() => setCameraCommand("top")}>Top view</button>
        <button onClick={() => setCameraCommand("iso")}>Isometric</button>
        <button onClick={() => setCameraCommand("section")}>Section view</button>
        <button onClick={() => setCameraCommand("reset")}>Reset</button>
        <button onClick={() => setCameraCommand("fit")}>Fit all</button>
        <button onClick={() => setCameraCommand("focus")}>Focus pile</button>
        <label className="range-control">Vertical exaggeration <input type="range" min="1" max="5" step="0.5" value={verticalExaggeration} onChange={(event) => setVerticalExaggeration(Number(event.target.value))} /> {verticalExaggeration}x</label>
      </div>
      <div className="three-mount" ref={mountRef} />
    </div>
  );
}
