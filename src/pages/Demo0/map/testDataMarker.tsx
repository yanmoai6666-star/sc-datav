import { useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stats } from "@react-three/drei";
import { geoMercator } from "d3-geo";
import { Leva } from "leva";
import type { CityDataPoint, DataMarkerHandle } from "./dataMarker";
import { DataMarker } from "./dataMarker";
import { useMarkerAnimationControls, useMarkerInteraction } from "./markerAnimation";

const testCityData: CityDataPoint[] = [
  { name: "测试城市A", coordinates: [104.06, 30.67], value: 100 },
  { name: "测试城市B", coordinates: [106.08, 30.79], value: 75 },
  { name: "测试城市C", coordinates: [103.76, 29.59], value: 50 },
  { name: "测试城市D", coordinates: [105.39, 28.91], value: 25 },
];

function TestDataMarkerScene() {
  const dataMarkerRef = useRef<DataMarkerHandle>(null);

  const projection = geoMercator().center([104.5, 30.0]).translate([0, 0]);

  const config = useMarkerAnimationControls();

  useMarkerInteraction({
    onMarkerHover: (index) => {
      if (dataMarkerRef.current) {
        dataMarkerRef.current.highlightMarker(index);
      }
    },
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[0, 20, 20]} intensity={1} />

      <DataMarker
        ref={dataMarkerRef}
        projection={projection}
        data={testCityData}
        config={{
          baseHeight: config.baseHeight,
          heightScale: config.heightScale,
          metalness: config.metalness,
          roughness: config.roughness,
          glowIntensity: config.glowIntensity,
        }}
      />

      <OrbitControls enableDamping dampingFactor={0.05} />
      <Stats />
    </>
  );
}

export default function TestDataMarker() {
  return (
    <div style={{ width: "100vw", height: "100vh", background: "#000" }}>
      <Leva />
      <Canvas
        camera={{
          position: [0, 80, 100],
          fov: 45,
        }}
      >
        <TestDataMarkerScene />
      </Canvas>
    </div>
  );
}
