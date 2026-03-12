import { useRef, useCallback, useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { useControls } from "leva";
import { gsap } from "gsap";
import { Vector3 } from "three";

export interface AnimationConfig {
  duration: number;
  ease: string;
  focusDistance: number;
  focusHeight: number;
}

export function useMarkerAnimation() {
  const camera = useThree((state) => state.camera);
  const isAnimating = useRef(false);
  const originalPosition = useRef(new Vector3(0, 80, 100));

  const controls = useControls("CameraAnimation", {
    duration: { label: "动画时长", value: 1.5, min: 0.5, max: 5 },
    ease: { 
      label: "缓动函数", 
      value: "power2.inOut", 
      options: ["power2.inOut", "sine.inOut", "elastic.out", "back.out"] 
    },
    focusDistance: { label: "聚焦距离", value: 15, min: 5, max: 50 },
    focusHeight: { label: "聚焦高度", value: 20, min: 5, max: 50 },
    autoRotate: { label: "自动旋转", value: false },
    rotateSpeed: { label: "旋转速度", value: 0.5, min: 0.1, max: 2 },
  });

  useEffect(() => {
    originalPosition.current.copy(camera.position);
  }, [camera]);

  const focusOnMarker = useCallback(
    (targetPosition: Vector3) => {
      if (isAnimating.current) return;
      isAnimating.current = true;

      const targetCameraPos = new Vector3(
        targetPosition.x + controls.focusDistance * 0.5,
        targetPosition.y + controls.focusHeight,
        targetPosition.z + controls.focusDistance
      );

      const tween = gsap.to(camera.position, {
        x: targetCameraPos.x,
        y: targetCameraPos.y,
        z: targetCameraPos.z,
        duration: controls.duration,
        ease: controls.ease,
        onComplete: () => {
          isAnimating.current = false;
        },
      });

      return () => {
        tween.kill();
        isAnimating.current = false;
      };
    },
    [camera, controls]
  );

  const resetCamera = useCallback(() => {
    if (isAnimating.current) return;
    isAnimating.current = true;

    const tween = gsap.to(camera.position, {
      x: originalPosition.current.x,
      y: originalPosition.current.y,
      z: originalPosition.current.z,
      duration: controls.duration,
      ease: controls.ease,
      onComplete: () => {
        isAnimating.current = false;
      },
    });

    return () => {
      tween.kill();
      isAnimating.current = false;
    };
  }, [camera, controls]);

  return {
    focusOnMarker,
    resetCamera,
    isAnimating,
    controls,
  };
}

export function useAutoRotate(enabled: boolean, speed: number) {
  const camera = useThree((state) => state.camera);
  const angleRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    let animationId: number;
    const center = new Vector3(0, 0, 0);
    const radius = camera.position.distanceTo(center);

    const animate = () => {
      angleRef.current += speed * 0.01;
      camera.position.x = Math.sin(angleRef.current) * radius;
      camera.position.z = Math.cos(angleRef.current) * radius;
      camera.lookAt(center);
      animationId = requestAnimationFrame(animate);
    };

    animate();
    return () => cancelAnimationFrame(animationId);
  }, [camera, enabled, speed]);
}

export default function MarkerAnimationController({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
