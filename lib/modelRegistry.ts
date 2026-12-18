import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface ModelManifestEntry {
  id: string;
  name: string;
  format: string;
  file: string;
  dimensions?: {
    widthCm: number;
    heightCm: number;
    depthCm: number;
    scale: string;
  };
  pins?: Array<{
    id: string;
    name: string;
    type: string;
    voltage?: string;
    relPos: [number, number, number];
  }>;
}

export interface CachedModel {
  template: THREE.Group;
  pinAnchors: Map<string, [number, number, number]>;
}

// Registry map of supported realistic 3D model paths
const MODEL_MANIFEST: Record<string, string> = {
  arduino: '/assets/models/arduino_uno_r3.glb'
};

// In-memory cache for loaded model templates
const modelCache = new Map<string, CachedModel>();
const pendingLoads = new Map<string, Promise<CachedModel | null>>();

// Shared GLTFLoader instance (created lazily in browser context)
let sharedLoader: GLTFLoader | null = null;

function getLoader(): GLTFLoader {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
  }
  return sharedLoader;
}

/**
 * Preloads and caches a 3D model template.
 * Resolves to the cached template, or null if loading fails.
 */
export async function loadModelTemplate(type: string): Promise<CachedModel | null> {
  if (modelCache.has(type)) {
    return modelCache.get(type)!;
  }

  if (pendingLoads.has(type)) {
    return pendingLoads.get(type)!;
  }

  const modelUrl = MODEL_MANIFEST[type];
  if (!modelUrl) {
    return null;
  }

  const loadPromise = new Promise<CachedModel | null>((resolve) => {
    // Only attempt loading in browser environment
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }

    try {
      const loader = getLoader();
      loader.load(
        modelUrl,
        (gltf) => {
          const template = gltf.scene;
          const pinAnchors = new Map<string, [number, number, number]>();

          // Discover named pin anchors and configure shadows
          template.traverse((child) => {
            if (child.name && child.name.startsWith('pin_')) {
              const pinId = child.name.substring(4);
              pinAnchors.set(pinId, [child.position.x, child.position.y, child.position.z]);
            }
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });

          const cached: CachedModel = {
            template,
            pinAnchors
          };

          modelCache.set(type, cached);
          pendingLoads.delete(type);
          resolve(cached);
        },
        undefined,
        (error) => {
          console.warn(`[ModelRegistry] Failed to load 3D model for "${type}":`, error);
          pendingLoads.delete(type);
          resolve(null);
        }
      );
    } catch (err) {
      console.warn(`[ModelRegistry] Exception initiating load for "${type}":`, err);
      pendingLoads.delete(type);
      resolve(null);
    }
  });

  pendingLoads.set(type, loadPromise);
  return loadPromise;
}

/**
 * Returns a cloned instance of the cached realistic 3D model.
 * If the model has not loaded yet, returns null (allowing procedural fallback).
 */
export function instantiateModel(type: string): THREE.Group | null {
  const cached = modelCache.get(type);
  if (!cached) {
    return null;
  }

  // Clone object hierarchy while reusing existing geometry & materials
  const clone = cached.template.clone(true) as THREE.Group;
  clone.name = `${type}_instance`;

  // Ensure shadows are preserved on cloned meshes
  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return clone;
}

/**
 * Checks whether a realistic model template is already loaded and ready in cache.
 */
export function isModelLoaded(type: string): boolean {
  return modelCache.has(type);
}

/**
 * Checks whether a realistic model is registered for the given component type.
 */
export function hasModelAsset(type: string): boolean {
  return type in MODEL_MANIFEST;
}

/**
 * Retrieves physical pin anchor coordinates from the model if available.
 */
export function getModelPinAnchor(type: string, pinId: string): [number, number, number] | null {
  const cached = modelCache.get(type);
  if (!cached) return null;
  return cached.pinAnchors.get(pinId) || null;
}

/**
 * Safely disposes of instance-specific resources when removing an object.
 */
export function disposeModelInstance(instance: THREE.Object3D): void {
  // We do not dispose shared geometries or materials from cached templates,
  // only instance-specific links and bindings.
  instance.clear();
}
