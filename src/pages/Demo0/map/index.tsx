import { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { Center } from "@react-three/drei";
import { geoMercator } from "d3-geo";
import { gsap } from "gsap";
import type { CityGeoJSON } from "@/types/map";
import BaseMap from "./baseMap";
import OutLine from "./outline";
import FlyLine from "./flyLine";
import { DataMarker, type CityDataPoint, type DataMarkerHandle } from "./dataMarker";
import { useMarkerAnimationControls, useMarkerInteraction } from "./markerAnimation";

import scMapData from "@/assets/sc.json";

const data = scMapData as CityGeoJSON;

const cityData: CityDataPoint[] = [
  { name: "成都", coordinates: [104.06, 30.67], value: 85 },
  { name: "绵阳", coordinates: [104.73, 31.47], value: 62 },
  { name: "宜宾", coordinates: [104.56, 28.77], value: 78 },
  { name: "南充", coordinates: [106.08, 30.79], value: 54 },
  { name: "泸州", coordinates: [105.39, 28.91], value: 67 },
  { name: "德阳", coordinates: [104.37, 31.13], value: 49 },
  { name: "乐山", coordinates: [103.76, 29.59], value: 73 },
  { name: "凉山", coordinates: [102.26, 27.89], value: 45 },
];

function DataMarkersWrapper({ projection }: { projection: any }) {
  const camera = useThree((state) => state.camera);
  const dataMarkerRef = useRef<DataMarkerHandle>(null);
  const config = useMarkerAnimationControls();

  const maxValue = Math.max(...cityData.map((d) => d.value));
  const maxIndex = cityData.findIndex((d) => d.value === maxValue);
  const maxPos = projection(cityData[maxIndex].coordinates);

  useMarkerInteraction({
    onMarkerHover: (index) => {
      if (dataMarkerRef.current) {
        dataMarkerRef.current.highlightMarker(index);
      }
    },
    onMarkerClick: (index) => {
      if (dataMarkerRef.current) {
        dataMarkerRef.current.focusOnMarker(index, camera);
      }
    },
  });

  return (
    <>
      <pointLight
        position={[maxPos ? maxPos[0] : 0, 20, maxPos ? -maxPos[1] : 0]}
        intensity={500 * config.lightIntensity}
        distance={50}
        color="#ffffff"
      />

      <DataMarker
        ref={dataMarkerRef}
        projection={projection}
        data={cityData}
        config={{
          baseHeight: config.baseHeight,
          heightScale: config.heightScale,
          metalness: config.metalness,
          roughness: config.roughness,
          glowIntensity: config.glowIntensity,
        }}
      />
    </>
  );
}

export default function Index() {
  const camera = useThree((state) => state.camera);

  const projection = useMemo(() => {
    return geoMercator()
      .center(data.features[0].properties.centroid)
      .translate([0, 0]);
  }, []);

  useLayoutEffect(() => {
    const tween = gsap.fromTo(
      camera.position,
      { x: -50, y: 50, z: 150 },
      { x: 0, y: 80, z: 100, duration: 1.5, ease: "sine.inOut" }
    );

    return () => {
      tween.kill();
    };
  }, [camera]);

  return (
    <Center top>
      <group rotation={[-Math.PI / 2, 0, 0]} scale={0.8}>
        <BaseMap projection={projection} />

        <OutLine projection={projection} />
        <FlyLine projection={projection} />

        <DataMarkersWrapper projection={projection} />
      </group>
    </Center>
  );
}
