import React, { useRef, useCallback, useState, useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { gsap } from "gsap";
import { Vector3, type PerspectiveCamera } from "three";
import { useControls } from "leva";
import type { DataMarkerItem } from "./dataMarker";

interface MarkerAnimationControllerProps {
  children: React.ReactNode;
  onAnimationComplete?: () => void;
}

export interface MarkerAnimationAPI {
  focusOnMarker: (item: DataMarkerItem, position: Vector3) => void;
  resetCamera: () => void;
  playIntro: () => void;
}

const defaultConfig = {
  introDuration: 2.5,
  focusDuration: 1.5,
  introHeight: 120,
  introDistance: 80,
  focusDistance: 25,
  focusHeight: 20,
};

const MarkerAnimationContext =
  React.createContext<MarkerAnimationAPI | null>(null);

export function useMarkerAnimationContext() {
  const context = React.useContext(MarkerAnimationContext);
  if (!context) {
    throw new Error(
      "useMarkerAnimationContext must be used within MarkerAnimationController"
    );
  }
  return context;
}

export default function MarkerAnimationController({
  children,
  onAnimationComplete,
}: MarkerAnimationControllerProps) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const controls = useThree((state) => state.controls);
  const [hasPlayedIntro, setHasPlayedIntro] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationRef = useRef<gsap.core.Tween | null>(null);
  const initialPositionRef = useRef<Vector3 | null>(null);

  const {
    introDuration,
    focusDuration,
    introHeight,
    introDistance,
    focusDistance,
    focusHeight,
    lightIntensity,
    metalness,
    roughness,
    haloIntensity,
    animationSpeed,
  } = useControls(
    "数据标注点配置",
    {
      introDuration: {
        value: defaultConfig.introDuration,
        min: 0.5,
        max: 5,
        step: 0.1,
        label: "入场动画时长",
      },
      focusDuration: {
        value: defaultConfig.focusDuration,
        min: 0.5,
        max: 3,
        step: 0.1,
        label: "聚焦动画时长",
      },
      introHeight: {
        value: defaultConfig.introHeight,
        min: 50,
        max: 300,
        step: 10,
        label: "入场高度",
      },
      introDistance: {
        value: defaultConfig.introDistance,
        min: 50,
        max: 200,
        step: 10,
        label: "入场距离",
      },
      focusDistance: {
        value: defaultConfig.focusDistance,
        min: 10,
        max: 80,
        step: 5,
        label: "聚焦距离",
      },
      focusHeight: {
        value: defaultConfig.focusHeight,
        min: 10,
        max: 60,
        step: 5,
        label: "聚焦高度",
      },
      lightIntensity: {
        value: 2,
        min: 0,
        max: 5,
        step: 0.1,
        label: "光照强度",
      },
      metalness: {
        value: 0.8,
        min: 0,
        max: 1,
        step: 0.05,
        label: "金属度",
      },
      roughness: {
        value: 0.2,
        min: 0,
        max: 1,
        step: 0.05,
        label: "粗糙度",
      },
      haloIntensity: {
        value: 1.2,
        min: 0.2,
        max: 2,
        step: 0.1,
        label: "光晕强度",
      },
      animationSpeed: {
        value: 1,
        min: 0.1,
        max: 3,
        step: 0.1,
        label: "动画速度",
      },
    },
    { collapsed: true }
  );

  const playIntro = useCallback(() => {
    if (hasPlayedIntro || isAnimating) return;

    setIsAnimating(true);

    const targetPos = new Vector3(0, 0, 0);
    const startPos = new Vector3(0, introHeight, introDistance);
    const endPos = new Vector3(0, 60, 80);

    if (!initialPositionRef.current) {
      initialPositionRef.current = endPos.clone();
    }

    camera.position.copy(startPos);
    camera.lookAt(targetPos);

    if (controls) {
      (controls as any).target?.copy(targetPos);
    }

    animationRef.current = gsap.to(camera.position, {
      x: endPos.x,
      y: endPos.y,
      z: endPos.z,
      duration: introDuration / animationSpeed,
      ease: "power2.inOut",
      onUpdate: () => {
        camera.lookAt(targetPos);
        if (controls) {
          (controls as any).target?.copy(targetPos);
          (controls as any).update?.();
        }
      },
      onComplete: () => {
        setIsAnimating(false);
        setHasPlayedIntro(true);
        onAnimationComplete?.();
      },
    });
  }, [
    camera,
    controls,
    hasPlayedIntro,
    isAnimating,
    introDuration,
    introHeight,
    introDistance,
    animationSpeed,
    onAnimationComplete,
  ]);

  const focusOnMarker = useCallback(
    (item: DataMarkerItem, position: Vector3) => {
      if (isAnimating) {
        animationRef.current?.kill();
      }

      setIsAnimating(true);

      const targetPosition = position.clone();
      const offset = new Vector3(
        focusDistance * 0.6,
        -focusDistance * 0.4,
        focusHeight
      );
      const endPosition = targetPosition.clone().add(offset);

      animationRef.current = gsap.to(camera.position, {
        x: endPosition.x,
        y: endPosition.y,
        z: endPosition.z,
        duration: focusDuration / animationSpeed,
        ease: "power2.out",
        onUpdate: () => {
          camera.lookAt(targetPosition);
          if (controls) {
            (controls as any).target?.copy(targetPosition);
            (controls as any).update?.();
          }
        },
        onComplete: () => {
          setIsAnimating(false);
        },
      });
    },
    [
      camera,
      controls,
      isAnimating,
      focusDuration,
      focusDistance,
      focusHeight,
      animationSpeed,
    ]
  );

  const resetCamera = useCallback(() => {
    if (isAnimating) {
      animationRef.current?.kill();
    }

    setIsAnimating(true);

    const targetPos = new Vector3(0, 0, 0);
    const endPos = initialPositionRef.current || new Vector3(0, 60, 80);

    animationRef.current = gsap.to(camera.position, {
      x: endPos.x,
      y: endPos.y,
      z: endPos.z,
      duration: focusDuration / animationSpeed,
      ease: "power2.inOut",
      onUpdate: () => {
        camera.lookAt(targetPos);
        if (controls) {
          (controls as any).target?.copy(targetPos);
          (controls as any).update?.();
        }
      },
      onComplete: () => {
        setIsAnimating(false);
      },
    });
  }, [camera, controls, isAnimating, focusDuration, animationSpeed]);

  useEffect(() => {
    const timer = setTimeout(() => {
      playIntro();
    }, 800);

    return () => {
      clearTimeout(timer);
      animationRef.current?.kill();
    };
  }, [playIntro]);

  const api: MarkerAnimationAPI = {
    focusOnMarker,
    resetCamera,
    playIntro,
  };

  return (
    <MarkerAnimationContext.Provider value={api}>
      <group>{children}</group>
    </MarkerAnimationContext.Provider>
  );
}
