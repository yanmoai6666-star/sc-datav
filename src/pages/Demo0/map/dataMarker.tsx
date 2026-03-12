import { useMemo, useRef, forwardRef, useImperativeHandle } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import type { Camera } from "three";
import {
  CylinderGeometry,
  MeshStandardMaterial,
  InstancedMesh,
  Matrix4,
  Color,
  Vector3,
  ShaderMaterial,
  DoubleSide,
  CircleGeometry,
  Mesh,
} from "three";
import type { GeoProjection } from "d3-geo";
import { gsap } from "gsap";

export interface CityDataPoint {
  name: string;
  coordinates: [number, number];
  value: number;
}

export interface DataMarkerHandle {
  focusOnMarker: (index: number, camera: Camera) => void;
  highlightMarker: (index: number | null) => void;
}

const glowVertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const glowFragmentShader = `
uniform float uTime;
uniform vec3 uColor;
uniform float uIntensity;
varying vec2 vUv;

void main() {
  float dist = length(vUv - vec2(0.5));
  float glow = exp(-dist * 6.0) * (0.8 + 0.2 * sin(uTime * 2.0));
  vec3 color = uColor * glow * uIntensity;
  float alpha = smoothstep(0.5, 0.0, dist) * (0.7 + 0.3 * sin(uTime * 1.5));
  gl_FragColor = vec4(color, alpha);
}
`;

export const DataMarker = forwardRef<
  DataMarkerHandle,
  {
    projection: GeoProjection;
    data: CityDataPoint[];
    config?: {
      baseHeight?: number;
      heightScale?: number;
      cylinderRadius?: number;
      glowRadius?: number;
      metalness?: number;
      roughness?: number;
      glowIntensity?: number;
    };
  }
>(({ projection, data, config = {} }, ref) => {
  const instancedMeshRef = useRef<InstancedMesh>(null);
  const glowMeshesRef = useRef<Mesh[]>([]);
  const timeRef = useRef(0);
  const highlightRef = useRef<number | null>(null);
  const scaleAnimRef = useRef<number[]>([]);

  const {
    baseHeight = 2,
    heightScale = 0.15,
    cylinderRadius = 0.3,
    glowRadius = 0.8,
    metalness = 0.3,
    roughness = 0.4,
    glowIntensity = 1.2,
  } = config;

  const maxValue = useMemo(() => {
    return Math.max(...data.map((d) => d.value), 1);
  }, [data]);

  const getColorFromValue = (value: number) => {
    const ratio = value / maxValue;
    if (ratio < 0.25) {
      return new Color(0, 0.5, 1);
    } else if (ratio < 0.5) {
      return new Color(0, 1, 0.5);
    } else if (ratio < 0.75) {
      return new Color(1, 1, 0);
    } else {
      return new Color(1, 0.2, 0);
    }
  };

  const cylinderGeometry = useMemo(
    () => new CylinderGeometry(cylinderRadius, cylinderRadius, 1, 16).rotateX(Math.PI / 2),
    [cylinderRadius]
  );

  const glowGeometry = useMemo(
    () => new CircleGeometry(glowRadius, 32),
    [glowRadius]
  );

  const glowMaterials = useMemo(() => {
    return data.map((d) => {
      const color = getColorFromValue(d.value);
      return new ShaderMaterial({
        vertexShader: glowVertexShader,
        fragmentShader: glowFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new Color(color) },
          uIntensity: { value: glowIntensity },
        },
        transparent: true,
        side: DoubleSide,
        depthWrite: false,
      });
    });
  }, [data, glowIntensity, maxValue]);

  const cylinderMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        metalness,
        roughness,
        emissiveIntensity: 0.5,
      }),
    [metalness, roughness]
  );

  const markerPositions = useMemo(() => {
    return data.map((d) => {
      const [x, y] = projection(d.coordinates)!;
      const height = baseHeight + d.value * heightScale;
      return {
        position: new Vector3(x, -y, height / 2 + 0.5),
        height,
        color: getColorFromValue(d.value),
        rawValue: d.value,
      };
    });
  }, [data, projection, baseHeight, heightScale, maxValue]);

  useImperativeHandle(ref, () => ({
    focusOnMarker: (index: number, camera: Camera) => {
      if (index < 0 || index >= markerPositions.length) return;
      const marker = markerPositions[index];
      const targetPos = new Vector3(
        marker.position.x - 15,
        marker.position.z + 10,
        -marker.position.y
      );
      gsap.to(camera.position, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration: 1.5,
        ease: "power2.inOut",
      });
    },
    highlightMarker: (index: number | null) => {
      highlightRef.current = index;
      if (instancedMeshRef.current) {
        markerPositions.forEach((_, i) => {
          const isHighlighted = i === index;
          const scale = isHighlighted ? 1.2 : 1.0;
          gsap.to(scaleAnimRef.current, {
            [i]: scale,
            duration: 0.3,
            ease: "back.out(1.7)",
          });
        });
      }
    },
  }));

  useFrame((_, delta) => {
    timeRef.current += delta;

    glowMaterials.forEach((mat) => {
      mat.uniforms.uTime.value = timeRef.current;
    });

    if (instancedMeshRef.current) {
      const matrix = new Matrix4();
      markerPositions.forEach((marker, i) => {
        const animScale = scaleAnimRef.current[i] || 1.0;
        matrix.makeScale(animScale, animScale, marker.height * animScale);
        matrix.setPosition(marker.position.x, marker.position.y, marker.position.z);
        instancedMeshRef.current!.setMatrixAt(i, matrix);

        const color = marker.color.clone();
        if (highlightRef.current === i) {
          color.multiplyScalar(1.5);
        }
        instancedMeshRef.current!.setColorAt(i, color);
      });
      instancedMeshRef.current.instanceMatrix.needsUpdate = true;
      if (instancedMeshRef.current.instanceColor) {
        instancedMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
  });

  return (
    <group renderOrder={10}>
      <instancedMesh
        ref={instancedMeshRef}
        args={[cylinderGeometry, cylinderMaterial, data.length]}
        position={[0, 0, 0]}
      >
        <meshStandardMaterial
          attach="material"
          metalness={metalness}
          roughness={roughness}
          emissiveIntensity={0.5}
        />
      </instancedMesh>

      {markerPositions.map((marker, i) => (
        <group key={`marker-group-${i}`}>
          <mesh
            ref={(el) => {
              if (el) glowMeshesRef.current[i] = el;
            }}
            geometry={glowGeometry}
            material={glowMaterials[i]}
            position={[marker.position.x, marker.position.y, 0.5]}
          />

          <Billboard
            position={[
              marker.position.x,
              marker.position.y,
              marker.height + 1.5,
            ]}
          >
            <Text
              color="#ffffff"
              fontSize={0.6}
              fontWeight={700}
              outlineWidth={0.05}
              outlineColor="#000000"
            >
              {data[i].name}: {data[i].value}
            </Text>
          </Billboard>
        </group>
      ))}
    </group>
  );
});

DataMarker.displayName = "DataMarker";
