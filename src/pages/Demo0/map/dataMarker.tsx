import { useMemo, useRef, useCallback, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import {
  InstancedMesh,
  CylinderGeometry,
  MeshStandardMaterial,
  Color,
  Vector3,
  ShaderMaterial,
  CircleGeometry,
  Object3D,
  PointLight,
  AdditiveBlending,
} from "three";
import type { GeoProjection } from "d3-geo";

export interface DataMarkerItem {
  id: string;
  name: string;
  coord: [number, number];
  value: number;
}

interface DataMarkerProps {
  projection: GeoProjection;
  data: DataMarkerItem[];
  maxHeight?: number;
  baseRadius?: number;
  hoveredId?: string | null;
  selectedId?: string | null;
  onMarkerClick?: (item: DataMarkerItem, position: Vector3) => void;
  onMarkerHover?: (id: string | null) => void;
}

const haloVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  
  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const haloFragmentShader = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;
  
  void main() {
    vec2 center = vec2(0.5, 0.5);
    float dist = distance(vUv, center);
    
    float breathe = sin(uTime * 3.0) * 0.2 + 0.8;
    float pulse = sin(uTime * 1.5) * 0.1 + 0.9;
    
    float alpha = smoothstep(0.5, 0.0, dist) * uIntensity * breathe * pulse;
    
    vec3 glowColor = uColor * (1.5 + breathe * 0.5);
    
    gl_FragColor = vec4(glowColor, alpha);
  }
`;

function getColorByValue(value: number, min: number, max: number): Color {
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const color = new Color();

  if (normalized < 0.25) {
    color.setHSL(0.65, 0.9, 0.55);
  } else if (normalized < 0.5) {
    color.setHSL(0.45, 0.85, 0.5);
  } else if (normalized < 0.75) {
    color.setHSL(0.15, 0.9, 0.55);
  } else {
    color.setHSL(0.0, 0.95, 0.5);
  }

  return color;
}

export default function DataMarker({
  projection,
  data,
  maxHeight = 15,
  baseRadius = 0.5,
  hoveredId,
  selectedId,
  onMarkerClick,
  onMarkerHover,
}: DataMarkerProps) {
  const instancedMeshRef = useRef<InstancedMesh>(null);
  const haloMeshRef = useRef<InstancedMesh>(null);
  const lightRef = useRef<PointLight>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const values = useMemo(() => data.map((d) => d.value), [data]);
  const minValue = useMemo(() => Math.min(...values, 0), [values]);
  const maxValue = useMemo(() => Math.max(...values, 1), [values]);

  const projectedData = useMemo(() => {
    return data.map((item) => {
      const [x, y] = projection(item.coord)!;
      const normalizedValue = (item.value - minValue) / (maxValue - minValue);
      return {
        ...item,
        position: new Vector3(x, -y, 0),
        height: normalizedValue * maxHeight + 2,
        color: getColorByValue(item.value, minValue, maxValue),
        normalizedValue,
      };
    });
  }, [data, projection, minValue, maxValue, maxHeight]);

  const cylinderGeometry = useMemo(
    () => new CylinderGeometry(baseRadius * 0.7, baseRadius, 1, 32, 4, false),
    [baseRadius]
  );

  const cylinderMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        metalness: 0.8,
        roughness: 0.2,
        flatShading: false,
      }),
    []
  );

  const haloGeometry = useMemo(() => new CircleGeometry(1.5, 32), []);

  const haloMaterial = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: haloVertexShader,
        fragmentShader: haloFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new Color(0x00aaff) },
          uIntensity: { value: 1.2 },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: 2,
      }),
    []
  );

  useFrame((state) => {
    const time = state.clock.elapsedTime;

    if (haloMaterial.uniforms) {
      haloMaterial.uniforms.uTime.value = time;
    }

    if (instancedMeshRef.current) {
      projectedData.forEach((item, index) => {
        const isHovered = hoveredId === item.id;
        const isSelected = selectedId === item.id;
        const shouldHighlight = isHovered || isSelected;

        dummy.position.copy(item.position);
        dummy.position.z = item.height / 2;

        dummy.rotation.set(0, 0, 0);

        const scaleMultiplier = shouldHighlight ? 1.15 : 1;
        dummy.scale.set(scaleMultiplier, item.height, scaleMultiplier);
        dummy.updateMatrix();
        instancedMeshRef.current!.setMatrixAt(index, dummy.matrix);

        const baseColor = item.color.clone();
        if (shouldHighlight) {
          baseColor.offsetHSL(0, 0, 0.15);
        }

        const emissiveIntensity = 0.3 + item.normalizedValue * 0.4;
        if (shouldHighlight) {
          baseColor.multiplyScalar(1 + emissiveIntensity);
        }

        instancedMeshRef.current!.setColorAt(index, baseColor);
      });
      instancedMeshRef.current.instanceMatrix.needsUpdate = true;
      if (instancedMeshRef.current.instanceColor) {
        instancedMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (haloMeshRef.current) {
      projectedData.forEach((item, index) => {
        dummy.position.copy(item.position);
        dummy.position.z = 0.05;

        const breatheScale = 1 + Math.sin(time * 2 + index * 0.5) * 0.1;
        dummy.scale.set(breatheScale, breatheScale, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        haloMeshRef.current!.setMatrixAt(index, dummy.matrix);
      });
      haloMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lightRef.current && projectedData.length > 0) {
      const maxItem = projectedData.reduce((max, item) =>
        item.value > max.value ? item : max
      );
      lightRef.current.position.set(
        maxItem.position.x,
        maxItem.position.y,
        maxItem.height + 8
      );
      lightRef.current.intensity = 2 + Math.sin(time * 2) * 0.5;
    }
  });

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      if (event.instanceId !== undefined) {
        const item = projectedData[event.instanceId];
        if (item && onMarkerClick) {
          const position = item.position.clone();
          position.z = item.height;
          onMarkerClick(item, position);
        }
      }
    },
    [projectedData, onMarkerClick]
  );

  const handlePointerOver = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      if (event.instanceId !== undefined) {
        setHoveredIndex(event.instanceId);
        const item = projectedData[event.instanceId];
        if (item && onMarkerHover) {
          onMarkerHover(item.id);
        }
      }
    },
    [projectedData, onMarkerHover]
  );

  const handlePointerOut = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      setHoveredIndex(null);
      if (onMarkerHover) {
        onMarkerHover(null);
      }
    },
    [onMarkerHover]
  );

  return (
    <group>
      <instancedMesh
        ref={instancedMeshRef}
        args={[cylinderGeometry, cylinderMaterial, data.length]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        castShadow
        receiveShadow
      />

      <instancedMesh
        ref={haloMeshRef}
        args={[haloGeometry, haloMaterial, data.length]}
      />

      <pointLight
        ref={lightRef}
        color={0xffaa33}
        intensity={2}
        distance={40}
        decay={1.5}
      />

      {projectedData.map((item, index) => (
        <Billboard
          key={item.id}
          position={[
            item.position.x,
            item.position.y,
            item.height + 2,
          ]}
          visible={hoveredIndex === index || selectedId === item.id}
        >
          <Text
            color="#ffffff"
            fontSize={0.8}
            fontWeight={700}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.08}
            outlineColor="#000000"
          >
            {item.name}
          </Text>
          <Text
            position={[0, -0.9, 0]}
            color={item.color.getStyle()}
            fontSize={0.6}
            fontWeight={600}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.05}
            outlineColor="#000000"
          >
            {item.value}
          </Text>
        </Billboard>
      ))}
    </group>
  );
}
