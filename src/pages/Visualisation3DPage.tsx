import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildSceneData, qualityColor } from "../features/visualisation/buildSceneData";
import { runPrediction } from "../features/prediction/prediction";
import { useAppStore } from "../store/useAppStore";
import { weightedPlaneFit } from "../lib/interpolation/planeFit";
import type { DerivedControlPoint } from "../types/domain";

function createTextSprite(text: string, background = "#111827", color = "#ffffff") {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    const fallback = new THREE.Sprite(new THREE.SpriteMaterial({ color: "#ffffff" }));
    fallback.scale.set(4, 1.2, 1);
    return fallback;
  }
  context.font = "bold 24px sans-serif";
  const metrics = context.measureText(text);
  canvas.width = Math.ceil(metrics.width + 28);
  canvas.height = 44;
  const resized = canvas.getContext("2d");
  if (!resized) {
    const fallback = new THREE.Sprite(new THREE.SpriteMaterial({ color: "#ffffff" }));
    fallback.scale.set(4, 1.2, 1);
    return fallback;
  }
  resized.fillStyle = background;
  resized.fillRect(0, 0, canvas.width, canvas.height);
  resized.fillStyle = color;
  resized.font = "bold 24px sans-serif";
  resized.textBaseline = "middle";
  resized.fillText(text, 14, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sprite.scale.set(canvas.width / 20, canvas.height / 20, 1);
  return sprite;
}

export function Visualisation3DPage() {
  const { piles, records, selectedPileId, settings } = useAppStore();
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  const mountRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [visible, setVisible] = useState({ surveyed: true, relative: true, estimated: true, labels: false, anchors: false, toes: false, excluded: false });
  const [cameraCommand, setCameraCommand] = useState<"top" | "iso" | "section" | "reset" | "fit" | "focus" | undefined>();
  const [verticalExaggeration, setVerticalExaggeration] = useState(1);
  const sceneData = useMemo(() => (pile ? buildSceneData(pile, records, settings) : undefined), [pile, records, settings]);
  const result = useMemo(() => (pile ? runPrediction(pile, records, settings) : undefined), [pile, records, settings]);
  const originX = pile?.x ?? 0;
  const originY = pile?.y ?? 0;
  const referenceRL = pile?.collarRL ?? pile?.workingPlatformRL ?? result?.predictedRockHeadRL ?? 0;

  const usedControlPoints = useMemo<DerivedControlPoint[]>(
    () =>
      (result?.auditRows ?? [])
        .filter((row) => row.status !== "excluded")
        .map((row) => ({
          id: row.controlPointId,
          sourceRecordId: row.recordId,
          x: row.x,
          y: row.y,
          z: row.z,
          pointType: row.pointType,
          dataQuality: row.dataQuality,
          baseWeight: row.baseWeight,
          distanceWeight: row.distanceWeight,
          domainWeight: row.domainWeight,
          outlierWeight: row.outlierWeight,
          finalWeight: row.finalWeight,
          distanceFromPile: row.distanceFromPile
        })),
    [result]
  );

  const fittedPlane = useMemo(
    () => (usedControlPoints.length >= settings.minimumPlaneFitPoints ? weightedPlaneFit(usedControlPoints) : undefined),
    [usedControlPoints, settings.minimumPlaneFitPoints]
  );
  const showPredictedSurface = Boolean(
    fittedPlane &&
      result?.methodUsed === "plane_fit" &&
      usedControlPoints.length >= settings.minimumPlaneFitPoints
  );

  const toScenePosition = (x: number, y: number, z: number) =>
    new THREE.Vector3(x - originX, (z - referenceRL) * verticalExaggeration, -(y - originY));

  useEffect(() => {
    if (!mountRef.current || !pile || !sceneData) return;
    const mount = mountRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f5f7fa");

    const camera = new THREE.PerspectiveCamera(55, mount.clientWidth / mount.clientHeight, 0.1, 2000);
    camera.position.set(34, 26, -32);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight("#ffffff", 0.75));
    const light = new THREE.DirectionalLight("#ffffff", 1.3);
    light.position.set(20, 30, 40);
    scene.add(light);

    const grid = new THREE.GridHelper(60, 12, "#8793a2", "#d1d7df");
    scene.add(grid);

    const pileMarker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 6, 24),
      new THREE.MeshStandardMaterial({ color: "#111827" })
    );
    pileMarker.position.set(0, 3, 0);
    scene.add(pileMarker);

    sceneData.anchors.forEach(({ record, line }) => {
      if (!line || !visible[record.dataQuality] || !visible.anchors) return;
      const material = new THREE.LineBasicMaterial({ color: qualityColor[record.dataQuality], linewidth: 2 });
      const geometry = new THREE.BufferGeometry().setFromPoints([
        toScenePosition(line.collar.x, line.collar.y, line.collar.z),
        toScenePosition(line.toe.x, line.toe.y, line.toe.z)
      ]);
      scene.add(new THREE.Line(geometry, material));

      if (visible.toes) {
        const toe = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 16, 16),
          new THREE.MeshStandardMaterial({ color: "#6b7280" })
        );
        toe.position.copy(toScenePosition(line.toe.x, line.toe.y, line.toe.z));
        scene.add(toe);
      }
    });

    result?.auditRows.forEach((row) => {
      const point = sceneData.controlPoints.find((item) => item.id === row.controlPointId);
      if (!point || !visible[point.dataQuality]) return;
      if (row.status === "excluded" && !visible.excluded) return;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 20, 20),
        new THREE.MeshStandardMaterial({
          color: row.status === "excluded" ? "#dc2626" : row.status === "downweighted" ? "#f59e0b" : qualityColor[point.dataQuality]
        })
      );
      mesh.position.copy(toScenePosition(point.x, point.y, point.z));
      scene.add(mesh);

    });

    if (showPredictedSurface && fittedPlane) {
      const bounds = usedControlPoints.reduce(
        (accumulator, point) => ({
          minX: Math.min(accumulator.minX, point.x),
          maxX: Math.max(accumulator.maxX, point.x),
          minY: Math.min(accumulator.minY, point.y),
          maxY: Math.max(accumulator.maxY, point.y)
        }),
        { minX: originX, maxX: originX, minY: originY, maxY: originY }
      );

      const padding = 8;
      const width = Math.max(12, bounds.maxX - bounds.minX + padding * 2);
      const height = Math.max(12, bounds.maxY - bounds.minY + padding * 2);
      const widthSegments = 12;
      const heightSegments = 12;
      const geometry = new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
      const position = geometry.attributes.position;

      for (let index = 0; index < position.count; index += 1) {
        const localX = position.getX(index);
        const localY = position.getY(index);
        const worldX = ((bounds.minX + bounds.maxX) / 2) + localX;
        const worldY = ((bounds.minY + bounds.maxY) / 2) - localY;
        const scenePoint = toScenePosition(worldX, worldY, fittedPlane.predict(worldX, worldY));
        position.setZ(index, scenePoint.y);
      }

      geometry.computeVertexNormals();
      const material = new THREE.MeshStandardMaterial({
        color: "#8b5cf6",
        opacity: 0.35,
        transparent: true,
        side: THREE.DoubleSide
      });
      const surface = new THREE.Mesh(geometry, material);
      surface.rotation.x = -Math.PI / 2;
      surface.position.set(((bounds.minX + bounds.maxX) / 2) - originX, 0, -(((bounds.minY + bounds.maxY) / 2) - originY));
      scene.add(surface);
    }

    if (result?.predictedRockHeadRL !== undefined) {
      const collarLineStart = toScenePosition(originX, originY, pile.collarRL ?? pile.workingPlatformRL ?? result.predictedRockHeadRL);
      const rockLineEnd = toScenePosition(originX, originY, result.predictedRockHeadRL);
      const bandHeight = Math.max(0.25, Math.abs(collarLineStart.y - rockLineEnd.y));
      const depthBand = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, bandHeight, 24),
        new THREE.MeshStandardMaterial({ color: "#fca5a5", transparent: true, opacity: 0.2 })
      );
      depthBand.position.set(0, (collarLineStart.y + rockLineEnd.y) / 2, 0);
      scene.add(depthBand);

      const depthLineGeometry = new THREE.BufferGeometry().setFromPoints([collarLineStart, rockLineEnd]);
      const depthLine = new THREE.Line(
        depthLineGeometry,
        new THREE.LineDashedMaterial({ color: "#dc2626", dashSize: 1.2, gapSize: 0.7, linewidth: 2 })
      );
      depthLine.computeLineDistances();
      scene.add(depthLine);

      const rockMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 18, 18),
        new THREE.MeshStandardMaterial({ color: "#dc2626" })
      );
      rockMarker.position.copy(rockLineEnd);
      scene.add(rockMarker);

      if (visible.labels) {
        const pileLabel = createTextSprite("Pile collar", "#334155");
        pileLabel.position.set(0, 7.2, 0);
        scene.add(pileLabel);

        const depthLabel = createTextSprite(`Depth ${result.predictedRockEntryDepth?.toFixed(2) ?? "n/a"} m`, "#b91c1c");
        depthLabel.position.set(4.2, (collarLineStart.y + rockLineEnd.y) / 2, 0);
        scene.add(depthLabel);
      }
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
  }, [
    pile,
    sceneData,
    visible,
    result,
    verticalExaggeration,
    fittedPlane,
    showPredictedSurface,
    usedControlPoints,
    settings.minimumPlaneFitPoints,
    originX,
    originY,
    referenceRL
  ]);

  useEffect(() => {
    if (!cameraCommand || !cameraRef.current || !controlsRef.current || !pile) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const targetY = ((result?.predictedRockHeadRL ?? pile.collarRL ?? referenceRL) - referenceRL) * verticalExaggeration;
    const target = new THREE.Vector3(0, targetY, 0);
    controls.target.copy(target);
    if (cameraCommand === "top") camera.position.set(0, targetY + 90, 0.1);
    if (cameraCommand === "iso" || cameraCommand === "reset") camera.position.set(34, targetY + 26, -32);
    if (cameraCommand === "section") camera.position.set(60, targetY + 8, 0);
    if (cameraCommand === "fit") camera.position.set(42, targetY + 34, -42);
    if (cameraCommand === "focus") camera.position.set(14, targetY + 10, -12);
    camera.lookAt(target);
    controls.update();
    setCameraCommand(undefined);
  }, [cameraCommand, pile, result, verticalExaggeration, referenceRL]);

  return (
    <div className="visual-page">
      <div className="visual-toolbar">
        {(["surveyed", "relative", "estimated"] as const).map((quality) => (
          <label key={quality}>
            <input type="checkbox" checked={visible[quality]} onChange={(event) => setVisible({ ...visible, [quality]: event.target.checked })} /> {quality}
          </label>
        ))}
        <label>
          <input type="checkbox" checked={visible.anchors} onChange={(event) => setVisible({ ...visible, anchors: event.target.checked })} /> anchor traces
        </label>
        <label>
          <input type="checkbox" checked={visible.toes} onChange={(event) => setVisible({ ...visible, toes: event.target.checked })} /> toe points
        </label>
        <label>
          <input type="checkbox" checked={visible.excluded} onChange={(event) => setVisible({ ...visible, excluded: event.target.checked })} /> excluded points
        </label>
        <label>
          <input type="checkbox" checked={visible.labels} onChange={(event) => setVisible({ ...visible, labels: event.target.checked })} /> simple labels
        </label>
        <button onClick={() => setCameraCommand("top")}>Top view</button>
        <button onClick={() => setCameraCommand("iso")}>Isometric</button>
        <button onClick={() => setCameraCommand("section")}>Section view</button>
        <button onClick={() => setCameraCommand("reset")}>Reset</button>
        <button onClick={() => setCameraCommand("fit")}>Fit all</button>
        <button onClick={() => setCameraCommand("focus")}>Focus pile</button>
        <label className="range-control">
          Vertical exaggeration
          <input type="range" min="1" max="5" step="0.5" value={verticalExaggeration} onChange={(event) => setVerticalExaggeration(Number(event.target.value))} />
          {verticalExaggeration}x
        </label>
      </div>
      <div className="three-frame">
        <div className="three-mount" ref={mountRef} />
        {result?.predictedRockEntryDepth !== undefined && (
          <div className="three-overlay-panel">
            <strong>Expected Rock Entry</strong>
            <span>{result.predictedRockEntryDepth.toFixed(2)} m</span>
            <small>Rock Head RL {result.predictedRockHeadRL?.toFixed(2) ?? "n/a"}</small>
            <small>Grid level = pile collar RL ({referenceRL.toFixed(2)})</small>
            <small>Used controls = {result.usedControlPointIds.length}</small>
            <small>{showPredictedSurface ? "Surface = local fitted rock-head plane" : "Surface hidden: fallback method or insufficient control points"}</small>
          </div>
        )}
        <div className="three-legend-panel">
          <strong>3D Legend</strong>
          <span><i className="legend-pile" /> current pile</span>
          <span><i className="legend-control legend-surface" /> predicted rock surface</span>
          <span><i className="legend-excluded legend-predicted" /> predicted rock point / depth</span>
          <span><i className="legend-record legend-surveyed" /> surveyed control</span>
          <span><i className="legend-record legend-relative" /> relative control</span>
          <span><i className="legend-record legend-estimated" /> estimated control</span>
        </div>
      </div>
    </div>
  );
}
