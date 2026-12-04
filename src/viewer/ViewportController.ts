import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { BoundingBox3D, IndexedMeshData } from '@/core/types';
import {
  computeCameraPresetPose,
  createThreeGeometryFromMeshData,
  type CameraPreset,
} from './meshAdapter';

export interface ViewportOptions {
  showEdges?: boolean;
  wireframe?: boolean;
  showGrid?: boolean;
  initialPreset?: CameraPreset;
}

/**
 * Manages the Three.js WebGL scene, engineering lighting, OrbitControls,
 * grid helper, and GPU resource lifecycle independently of React components.
 */
export class ViewportController {
  private readonly container: HTMLElement;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly resizeObserver: ResizeObserver;

  private readonly solidMaterial: THREE.MeshStandardMaterial;
  private readonly edgeMaterial: THREE.LineBasicMaterial;
  private readonly axesGroup: THREE.Group;
  private gridHelper: THREE.GridHelper | null = null;

  private solidMesh: THREE.Mesh | null = null;
  private edgeLines: THREE.LineSegments | null = null;
  private currentBoundingBox: BoundingBox3D = { width: 80, height: 50, depth: 40 };

  private showEdges: boolean;
  private showGrid: boolean;
  private animationFrameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, options: ViewportOptions = {}) {
    this.container = container;
    this.showEdges = options.showEdges ?? true;
    this.showGrid = options.showGrid ?? true;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 240);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b1120');

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 10000);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.controls.screenSpacePanning = true;

    this.solidMaterial = new THREE.MeshStandardMaterial({
      color: '#93c5fd',
      roughness: 0.42,
      metalness: 0.08,
      wireframe: options.wireframe ?? false,
      polygonOffset: true,
      polygonOffsetFactor: 3,
      polygonOffsetUnits: 8,
    });

    this.edgeMaterial = new THREE.LineBasicMaterial({
      color: '#020617',
    });

    this.axesGroup = new THREE.Group();
    this.scene.add(this.axesGroup);

    this.setupLighting();
    this.rebuildHelpers(this.currentBoundingBox);
    this.setCameraPreset(options.initialPreset ?? 'iso');

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.startLoop();
  }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight('#e2e8f0', 0.85);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.55);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.15);
    keyLight.position.set(160, 220, 180);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#cbd5e1', 0.55);
    fillLight.position.set(-180, 90, -140);
    this.scene.add(fillLight);
  }

  private rebuildHelpers(box: BoundingBox3D): void {
    if (this.gridHelper) {
      this.scene.remove(this.gridHelper);
      this.gridHelper.dispose();
      this.gridHelper = null;
    }

    const maxSpan = Math.max(box.width, box.depth, 40);
    const gridSize = Math.ceil((maxSpan * 2.4) / 20) * 20;
    const divisions = Math.max(8, Math.min(24, Math.round(gridSize / 10)));

    const grid = new THREE.GridHelper(gridSize, divisions, '#334155', '#1e293b');
    grid.position.y = -box.height * 0.5 - 0.1;
    grid.visible = this.showGrid;
    this.scene.add(grid);
    this.gridHelper = grid;

    // Rebuild concise RGB axis triad at bottom-left corner of the grid
    while (this.axesGroup.children.length > 0) {
      const child = this.axesGroup.children[0];
      this.axesGroup.remove(child);
      if (child instanceof THREE.AxesHelper) {
        child.dispose();
      }
    }
    const axisLength = Math.max(12, Math.min(28, maxSpan * 0.28));
    const axes = new THREE.AxesHelper(axisLength);
    axes.position.set(-box.width * 0.65 - 6, -box.height * 0.5, box.depth * 0.65 + 6);
    axes.visible = this.showGrid;
    this.axesGroup.add(axes);
  }

  private disposeCurrentModel(): void {
    if (this.solidMesh) {
      this.scene.remove(this.solidMesh);
      this.solidMesh.geometry.dispose();
      this.solidMesh = null;
    }
    if (this.edgeLines) {
      this.scene.remove(this.edgeLines);
      this.edgeLines.geometry.dispose();
      this.edgeLines = null;
    }
  }

  setMesh(meshData: IndexedMeshData, resetCamera = false): void {
    if (this.disposed) return;

    this.disposeCurrentModel();
    this.currentBoundingBox = meshData.boundingBox;

    const { surfaceGeometry, edgesGeometry } = createThreeGeometryFromMeshData(meshData);
    this.solidMesh = new THREE.Mesh(surfaceGeometry, this.solidMaterial);
    this.scene.add(this.solidMesh);

    this.edgeLines = new THREE.LineSegments(edgesGeometry, this.edgeMaterial);
    this.edgeLines.visible = this.showEdges && !this.solidMaterial.wireframe;
    this.edgeLines.renderOrder = 1;
    this.scene.add(this.edgeLines);

    this.rebuildHelpers(meshData.boundingBox);

    const diag = Math.max(
      10,
      Math.hypot(
        meshData.boundingBox.width,
        meshData.boundingBox.height,
        meshData.boundingBox.depth,
      ),
    );
    this.controls.minDistance = diag * 0.35;
    this.controls.maxDistance = diag * 8;
    this.camera.near = Math.max(0.2, diag * 0.01);
    this.camera.far = Math.max(2000, diag * 25);
    this.camera.updateProjectionMatrix();

    if (resetCamera) {
      this.setCameraPreset('iso');
    }

    this.renderFrame();
  }

  setCameraPreset(preset: CameraPreset): void {
    if (this.disposed) return;
    const pose = computeCameraPresetPose(preset, this.currentBoundingBox);
    this.camera.up.set(pose.up[0], pose.up[1], pose.up[2]);
    this.camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    this.controls.target.set(pose.target[0], pose.target[1], pose.target[2]);
    this.controls.update();
    this.renderFrame();
  }

  setShowEdges(show: boolean): void {
    this.showEdges = show;
    if (this.edgeLines) {
      this.edgeLines.visible = show && !this.solidMaterial.wireframe;
    }
    this.renderFrame();
  }

  setWireframe(wireframe: boolean): void {
    this.solidMaterial.wireframe = wireframe;
    if (this.edgeLines) {
      this.edgeLines.visible = this.showEdges && !wireframe;
    }
    this.renderFrame();
  }

  setShowGrid(show: boolean): void {
    this.showGrid = show;
    if (this.gridHelper) {
      this.gridHelper.visible = show;
    }
    this.axesGroup.visible = show;
    this.renderFrame();
  }

  capturePngDataUrl(): string {
    this.renderFrame();
    return this.renderer.domElement.toDataURL('image/png');
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderFrame();
  }

  private renderFrame(): void {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  private startLoop(): void {
    const animate = () => {
      if (this.disposed) return;
      this.animationFrameId = window.requestAnimationFrame(animate);
      this.controls.update();
      this.renderFrame();
    };
    this.animationFrameId = window.requestAnimationFrame(animate);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.cancelAnimationFrame(this.animationFrameId);
    this.resizeObserver.disconnect();
    this.disposeCurrentModel();

    if (this.gridHelper) {
      this.scene.remove(this.gridHelper);
      this.gridHelper.dispose();
    }
    while (this.axesGroup.children.length > 0) {
      const child = this.axesGroup.children[0];
      this.axesGroup.remove(child);
      if (child instanceof THREE.AxesHelper) {
        child.dispose();
      }
    }

    this.solidMaterial.dispose();
    this.edgeMaterial.dispose();
    this.controls.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
