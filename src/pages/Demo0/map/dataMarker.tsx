import { useMemo, useRef, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { useControls } from "leva";
import {
  Color,
  ShaderMaterial,
  Vector3,
  DoubleSide,
  AdditiveBlending,
  type IUniform,
  type GeoProjection,
} from "three";

export interface CityData {
  name: string;
  centroid: [number, number];
  value: number;
}

interface DataMarkerProps {
  projection: GeoProjection;
  cities: CityData[];
  onMarkerClick?: (city: CityData, position: Vector3) => void;
  onMarkerHover?: (city: CityData | null, index: number) => void;
  highlightedIndex?: number;
}

const colorStops = [
  { pos: 0, color: new Color("#0066ff") },
  { pos: 0.33, color: new Color("#00ff66") },
  { pos: 0.66, color: new Color("#ffff00") },
  { pos: 1, color: new Color("#ff3300") },
];

export function getColorByValue(value: number, min: number, max: number): Color {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  
  for (let i = 0; i < colorStops.length - 1; i++) {
    if (t >= colorStops[i].pos && t <= colorStops[i + 1].pos) {
      const localT = (t - colorStops[i].pos) / (colorStops[i + 1].pos - colorStops[i].pos);
      return new Color().lerpColors(colorStops[i].color, colorStops[i + 1].color, localT);
    }
  }
  return colorStops[colorStops.length - 1].color.clone();
}

function createGlowShaderMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new Color("#00ffff") },
      uIntensity: { value: 1.5 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPosition;
      void main() {
        vUv = uv;
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vPosition;
      
      void main() {
        float dist = length(vUv - vec2(0.5));
        float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
        float pulse = 0.5 + 0.5 * sin(uTime * 2.0);
        alpha *= (0.6 + 0.4 * pulse);
        vec3 finalColor = uColor * uIntensity;
        gl_FragColor = vec4(finalColor, alpha * 0.8);
      }
    `,
    transparent: true,
    side: DoubleSide,
    blending: AdditiveBlending,
    depthWrite: false,
  });
}

function GlowRing({
  position,
  color,
  size = 1,
  time,
}: {
  position: [number, number, number];
  color: Color;
  size?: number;
  time: number;
}) {
  const materialRef = useRef<ShaderMaterial>(null);
  const material = useMemo(() => createGlowShaderMaterial(), []);

  useFrame(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = time;
      materialRef.current.uniforms.uColor.value = color;
    }
  });

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[size * 0.3, size * 0.8, 32]} />
      <primitive object={material} ref={materialRef} attach="material" />
    </mesh>
  );
}

function DataCylinder({
  position,
  height,
  color,
  isHighlighted,
  metalness,
  roughness,
  emissiveIntensity,
}: {
  position: [number, number, number];
  height: number;
  color: Color;
  isHighlighted: boolean;
  metalness: number;
  roughness: number;
  emissiveIntensity: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetScale = useRef(1);
  const currentScale = useRef(1);

  useFrame((_, delta) => {
    targetScale.current = isHighlighted ? 1.15 : 1;
    currentScale.current += (targetScale.current - currentScale.current) * delta * 5;
    
    if (meshRef.current) {
      meshRef.current.scale.set(currentScale.current, 1, currentScale.current);
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <cylinderGeometry args={[0.4, 0.5, height, 16]} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
        emissive={color}
        emissiveIntensity={isHighlighted ? emissiveIntensity * 2 : emissiveIntensity}
      />
    </mesh>
  );
}

function DataLabel({
  position,
  text,
  value,
}: {
  position: [number, number, number];
  text: string;
  value: number;
}) {
  return (
    <Billboard position={position} follow={true}>
      <group>
        <Text
          color="#ffffff"
          fontSize={0.35}
          fontWeight={600}
          outlineWidth={0.02}
          outlineColor="#000000"
        >
          {text}
        </Text>
        <Text
          position={[0, -0.5, 0]}
          color="#00ffff"
          fontSize={0.28}
          fontWeight={500}
          outlineWidth={0.02}
          outlineColor="#000000"
        >
          {value.toLocaleString()}
        </Text>
      </group>
    </Billboard>
  );
}

export default function DataMarker({
  projection,
  cities,
  onMarkerClick,
  onMarkerHover,
  highlightedIndex = -1,
}: DataMarkerProps) {
  const controls = useControls("DataMarker", {
    metalness: { label: "金属度", value: 0.6, min: 0, max: 1 },
    roughness: { label: "粗糙度", value: 0.3, min: 0, max: 1 },
    emissiveIntensity: { label: "自发光强度", value: 0.5, min: 0, max: 2 },
    baseHeight: { label: "基础高度", value: 1, min: 0.5, max: 5 },
    heightScale: { label: "高度缩放", value: 3, min: 1, max: 10 },
    glowSize: { label: "光晕大小", value: 1.2, min: 0.5, max: 3 },
  });

  const timeRef = useRef(0);

  useFrame((_, delta) => {
    timeRef.current += delta;
  });

  const { markers, minValue, maxValue, highestValueIndex } = useMemo(() => {
    const values = cities.map((c) => c.value);
    const min = Math.min(...values);
    const max = Math.max(...values);

    let maxIdx = 0;
    let maxVal = cities[0]?.value ?? 0;
    cities.forEach((city, i) => {
      if (city.value > maxVal) {
        maxVal = city.value;
        maxIdx = i;
      }
    });

    const markers = cities.map((city) => {
      const [x, y] = projection(city.centroid)!;
      const normalizedValue = (city.value - min) / (max - min || 1);
      const height = controls.baseHeight + normalizedValue * controls.heightScale;
      const color = getColorByValue(city.value, min, max);

      return {
        city,
        position: [x, -y, height / 2] as [number, number, number],
        basePosition: [x, -y, 0] as [number, number, number],
        height,
        color,
        labelPosition: [x, -y, height + 1] as [number, number, number],
      };
    });

    return { markers, minValue: min, maxValue: max, highestValueIndex: maxIdx };
  }, [cities, projection, controls.baseHeight, controls.heightScale]);

  const handlePointerEnter = useCallback((city: CityData, index: number) => {
    onMarkerHover?.(city, index);
  }, [onMarkerHover]);

  const handlePointerLeave = useCallback(() => {
    onMarkerHover?.(null, -1);
  }, [onMarkerHover]);

  const handleClick = useCallback((city: CityData, position: [number, number, number]) => {
    onMarkerClick?.(city, new Vector3(...position));
  }, [onMarkerClick]);

  return (
    <group>
      {markers.map((marker, index) => {
        const isHighlighted = highlightedIndex === index;

        return (
          <group key={marker.city.name}>
            <DataCylinder
              position={marker.position}
              height={marker.height}
              color={marker.color}
              isHighlighted={isHighlighted}
              metalness={controls.metalness}
              roughness={controls.roughness}
              emissiveIntensity={controls.emissiveIntensity}
            />
            <GlowRing
              position={[marker.basePosition[0], marker.basePosition[1], 0.1]}
              color={marker.color}
              size={controls.glowSize}
              time={timeRef.current}
            />
            <DataLabel
              position={marker.labelPosition}
              text={marker.city.name}
              value={marker.city.value}
            />
            <mesh
              position={marker.basePosition}
              onClick={() => handleClick(marker.city, marker.position)}
              onPointerEnter={() => handlePointerEnter(marker.city, index)}
              onPointerLeave={handlePointerLeave}
            >
              <sphereGeometry args={[0.8, 16, 16]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>
          </group>
        );
      })}
      
      {markers[highestValueIndex] && (
        <pointLight
          position={[
            markers[highestValueIndex].position[0],
            markers[highestValueIndex].position[1],
            markers[highestValueIndex].position[2] + 2,
          ]}
          intensity={50}
          distance={20}
          color={markers[highestValueIndex].color}
        />
      )}
    </group>
  );
}
