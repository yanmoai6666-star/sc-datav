import { useRef, useEffect, useMemo } from "react";
import { Clone, useGLTF } from "@react-three/drei";
import { Mesh, type Group, Color, MeshStandardMaterial, Vector3 } from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { gsap } from "gsap";
import { useControls, button, folder } from "leva";

export default function Model() {
  const { scene } = useGLTF("/sc-datav/model/glb/turbine.glb");
  const obj = useRef<Group>(null!);
  const pointLightRef = useRef<any>(null!);
  const spotLightRef = useRef<any>(null!);
  const spotLightTarget = useRef<any>(null!);
  const { camera, scene: mainScene } = useThree();
  const bladeRef = useRef<Mesh>(null!);
  const bladeRotationSpeed = useRef(10);
  const isFloating = useRef(true);
  const materialsApplied = useRef(false);
  const lightOffset = useMemo(() => new Vector3(0, 2, 3), []);

  const cameraPresets = {
    top: { position: [0, 15, 0], rotation: [-Math.PI / 2, 0, 0] },
    front: { position: [-10, 5, 12], rotation: [0, 0, 0] },
    detail: { position: [-3, 2, 5], rotation: [0, 0, 0] },
  };

  const controls = useControls({
    disassembly: {
      label: "拆解/还原",
      value: false,
      transient: false,
      onChange: (v, _, { initial }) => {
        if (initial) {
          return;
        }
        const children = obj.current.children;
        const length = children.length;
        const mid = (length - 1) / 2;
        let step = 0.1;

        obj.current.traverse((child) => {
          if (child instanceof Mesh) {
            if (v) {
              child.userData.originPosition = child.position.clone();
            }
            const index = children.indexOf(child);
            let distance = (index - mid) * step;
            gsap.to(child.position, {
              x: child.position?.x,
              y: child.position?.y,
              z: v ? distance : child.userData.originPosition?.z,
              duration: 1,
              ease: "power2.inOut",
            });
          }
        });
      },
    },
    材质系统: folder({
      enablePBR: {
        label: "启用PBR材质",
        value: true,
      },
      metalness: {
        label: "金属度",
        value: 0.8,
        min: 0,
        max: 1,
        step: 0.01,
      },
      roughness: {
        label: "粗糙度",
        value: 0.3,
        min: 0,
        max: 1,
        step: 0.01,
      },
      bladeMetalness: {
        label: "叶片金属度",
        value: 0.9,
        min: 0,
        max: 1,
        step: 0.01,
      },
      bladeRoughness: {
        label: "叶片粗糙度",
        value: 0.1,
        min: 0,
        max: 1,
        step: 0.01,
      },
    }),
    光照系统: folder({
      lightType: {
        label: "光源类型",
        options: { 点光源: "point", 聚光灯: "spot" },
        value: "point",
      },
      enableLight: {
        label: "启用光源",
        value: true,
      },
      lightIntensity: {
        label: "光照强度",
        value: 5,
        min: 0,
        max: 20,
        step: 0.5,
      },
      lightColor: {
        label: "光照颜色",
        value: "#ffffff",
      },
      followCamera: {
        label: "跟随相机",
        value: true,
      },
      spotAngle: {
        label: "聚光角度",
        value: Math.PI / 4,
        min: Math.PI / 16,
        max: Math.PI / 2,
        step: 0.01,
      },
      spotPenumbra: {
        label: "聚光半影",
        value: 0.5,
        min: 0,
        max: 1,
        step: 0.01,
      },
      enableLightAnimation: {
        label: "光照动态效果",
        value: false,
      },
    }),
    相机视角: folder({
      topView: button(() => {
        gsap.to(camera.position, {
          x: cameraPresets.top.position[0],
          y: cameraPresets.top.position[1],
          z: cameraPresets.top.position[2],
          duration: 1.5,
          ease: "power2.inOut",
        });
      }),
      frontView: button(() => {
        gsap.to(camera.position, {
          x: cameraPresets.front.position[0],
          y: cameraPresets.front.position[1],
          z: cameraPresets.front.position[2],
          duration: 1.5,
          ease: "power2.inOut",
        });
      }),
      detailView: button(() => {
        gsap.to(camera.position, {
          x: cameraPresets.detail.position[0],
          y: cameraPresets.detail.position[1],
          z: cameraPresets.detail.position[2],
          duration: 1.5,
          ease: "power2.inOut",
        });
      }),
    }),
    动画控制: folder({
      bladeSpeed: {
        label: "叶片转速",
        value: 10,
        min: 0,
        max: 50,
        step: 1,
        onChange: (v) => {
          bladeRotationSpeed.current = v;
        },
      },
      enableFloat: {
        label: "悬浮动画",
        value: true,
        onChange: (v) => {
          isFloating.current = v;
        },
      },
    }),
  });

  useEffect(() => {
    if (!obj.current) return;
    
    obj.current.traverse((child) => {
      if (child instanceof Mesh) {
        const isBlade = child.name.includes("defaultMaterial_45") || 
                        child.name.toLowerCase().includes("blade") ||
                        child.name.toLowerCase().includes("rotor");
        
        if (isBlade) {
          bladeRef.current = child;
        }
        
        if (!materialsApplied.current) {
          const originalMaterial = child.material as MeshStandardMaterial;
          const newMaterial = new MeshStandardMaterial({
            color: originalMaterial.color || new Color(0xcccccc),
            metalness: isBlade ? 0.9 : 0.8,
            roughness: isBlade ? 0.1 : 0.3,
            envMapIntensity: 1.5,
          });
          
          if (originalMaterial.map) newMaterial.map = originalMaterial.map;
          if (originalMaterial.normalMap) newMaterial.normalMap = originalMaterial.normalMap;
          if (originalMaterial.roughnessMap) newMaterial.roughnessMap = originalMaterial.roughnessMap;
          if (originalMaterial.metalnessMap) newMaterial.metalnessMap = originalMaterial.metalnessMap;
          
          child.material = newMaterial;
          child.userData.originalMaterial = originalMaterial;
          child.userData.isBlade = isBlade;
        }
        
        if (controls.enablePBR) {
          const mat = child.material as MeshStandardMaterial;
          mat.metalness = child.userData.isBlade ? controls.bladeMetalness : controls.metalness;
          mat.roughness = child.userData.isBlade ? controls.bladeRoughness : controls.roughness;
          mat.envMapIntensity = 1.5;
          mat.needsUpdate = true;
        }
      }
    });
    
    materialsApplied.current = true;
  }, [controls.enablePBR, controls.metalness, controls.roughness, controls.bladeMetalness, controls.bladeRoughness]);

  const updateLightPosition = (light: any) => {
    if (!light) return;
    if (controls.followCamera) {
      const tempOffset = lightOffset.clone();
      tempOffset.applyQuaternion(camera.quaternion);
      light.position.copy(camera.position).add(tempOffset);
    }
  };

  const updateLightAnimation = (light: any, time: number) => {
    if (!light) return;
    if (controls.enableLightAnimation) {
      light.intensity = controls.lightIntensity * (0.7 + Math.sin(time * 2) * 0.3);
      const hue = (time * 0.1) % 1;
      light.color.setHSL(hue, 0.8, 0.6);
    } else {
      light.intensity = controls.enableLight ? controls.lightIntensity : 0;
      light.color.set(controls.lightColor);
    }
  };

  useFrame((state, delta) => {
    if (!controls.disassembly && bladeRef.current) {
      bladeRef.current.rotateY(delta * bladeRotationSpeed.current);
    }

    const time = state.clock.getElapsedTime();
    const isSpot = controls.lightType === "spot";

    if (isSpot && spotLightRef.current) {
      updateLightPosition(spotLightRef.current);
      updateLightAnimation(spotLightRef.current, time);
      spotLightRef.current.angle = controls.spotAngle;
      spotLightRef.current.penumbra = controls.spotPenumbra;
      if (spotLightTarget.current) {
        spotLightRef.current.target = spotLightTarget.current;
      }
    } else if (!isSpot && pointLightRef.current) {
      updateLightPosition(pointLightRef.current);
      updateLightAnimation(pointLightRef.current, time);
    }

    if (isFloating.current && obj.current) {
      obj.current.position.y = Math.sin(time * 0.5) * 0.05;
    }
  });

  const isSpotLight = controls.lightType === "spot";

  return (
    <group scale={2} position-z={-1}>
      <mesh ref={spotLightTarget} position={[0, 0, 0]} visible={false} />
      <pointLight
        ref={pointLightRef}
        position={[0, 5, 5]}
        intensity={!isSpotLight && controls.enableLight ? controls.lightIntensity : 0}
        color={controls.lightColor}
        distance={30}
        decay={1}
        castShadow
      />
      <spotLight
        ref={spotLightRef}
        position={[0, 5, 5]}
        intensity={isSpotLight && controls.enableLight ? controls.lightIntensity : 0}
        color={controls.lightColor}
        distance={30}
        angle={controls.spotAngle}
        penumbra={controls.spotPenumbra}
        decay={1}
        castShadow
      />
      <Clone
        deep
        castShadow
        receiveShadow
        ref={obj}
        object={scene}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (e.object instanceof Mesh) {
            e.object.userData.originHex = e.object.material.emissive?.getHex() || 0x000000;
            e.object.material.emissive?.setHex(0xff0000);
          }
        }}
        onPointerOut={(e) => {
          if (e.object instanceof Mesh) {
            e.object.material.emissive?.setHex(e.object.userData.originHex || 0x000000);
          }
        }}
      />
    </group>
  );
}
