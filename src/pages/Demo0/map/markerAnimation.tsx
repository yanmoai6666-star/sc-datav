import { useState, useEffect } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { useControls, button } from "leva";
import { gsap } from "gsap";

export interface MarkerAnimationConfig {
  metalness: number;
  roughness: number;
  glowIntensity: number;
  baseHeight: number;
  heightScale: number;
  lightIntensity: number;
  animationSpeed: number;
}

export function useMarkerAnimationControls(): MarkerAnimationConfig {
  const { camera } = useThree();

  const controls = useControls({
    lightIntensity: {
      label: "光照强度",
      value: 1,
      min: 0,
      max: 3,
      step: 0.1,
    },
    metalness: {
      label: "金属度",
      value: 0.3,
      min: 0,
      max: 1,
      step: 0.1,
    },
    roughness: {
      label: "粗糙度",
      value: 0.4,
      min: 0,
      max: 1,
      step: 0.1,
    },
    glowIntensity: {
      label: "光晕强度",
      value: 1.2,
      min: 0,
      max: 3,
      step: 0.1,
    },
    animationSpeed: {
      label: "动画速度",
      value: 1,
      min: 0.1,
      max: 3,
      step: 0.1,
    },
    baseHeight: {
      label: "基础高度",
      value: 2,
      min: 0.1,
      max: 5,
      step: 0.1,
    },
    heightScale: {
      label: "高度缩放",
      value: 0.15,
      min: 0.01,
      max: 0.5,
      step: 0.01,
    },
    resetCamera: button(() => {
      gsap.to(camera.position, {
        x: 0,
        y: 80,
        z: 100,
        duration: 1.5,
        ease: "sine.inOut",
      });
    }),
  }, { collapsed: true });

  return {
    metalness: controls.metalness,
    roughness: controls.roughness,
    glowIntensity: controls.glowIntensity,
    baseHeight: controls.baseHeight,
    heightScale: controls.heightScale,
    lightIntensity: controls.lightIntensity,
    animationSpeed: controls.animationSpeed,
  };
}

interface UseMarkerInteractionOptions {
  onMarkerHover?: (index: number | null) => void;
  onMarkerClick?: (index: number) => void;
}

export function useMarkerInteraction(options: UseMarkerInteractionOptions = {}) {
  const { camera, raycaster, mouse, scene } = useThree();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const { onMarkerHover, onMarkerClick } = options;

  useFrame(() => {
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);

    let foundIndex: number | null = null;
    for (const intersect of intersects) {
      if (
        (intersect.object as any).isInstancedMesh &&
        typeof intersect.instanceId === "number"
      ) {
        foundIndex = intersect.instanceId;
        break;
      }
    }

    if (foundIndex !== hoveredIndex) {
      setHoveredIndex(foundIndex);
      if (onMarkerHover) {
        onMarkerHover(foundIndex);
      }
    }
  });

  useEffect(() => {
    const handleClick = () => {
      if (hoveredIndex !== null && onMarkerClick) {
        onMarkerClick(hoveredIndex);
      }
    };

    const canvas = (scene as any).renderer?.domElement;
    if (canvas) {
      canvas.addEventListener("click", handleClick);
      return () => canvas.removeEventListener("click", handleClick);
    }
  }, [hoveredIndex, onMarkerClick, scene]);

  return {
    hoveredIndex,
  };
}
