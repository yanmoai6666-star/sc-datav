import { useLayoutEffect, useMemo, useState, useCallback } from "react";
import { useThree } from "@react-three/fiber";
import { Center } from "@react-three/drei";
import { geoMercator } from "d3-geo";
import { gsap } from "gsap";
import { Vector3 } from "three";
import type { CityGeoJSON } from "@/types/map";
import BaseMap from "./baseMap";
import OutLine from "./outline";
import FlyLine from "./flyLine";
import DataMarker, { type CityData } from "./dataMarker";
import { useMarkerAnimation } from "./markerAnimation";

import scMapData from "@/assets/sc.json";

const data = scMapData as CityGeoJSON;

const cityData: CityData[] = [
  { name: "成都市", centroid: [104.065735, 30.659462], value: 18500 },
  { name: "绵阳市", centroid: [104.741722, 31.464028], value: 12800 },
  { name: "德阳市", centroid: [104.397891, 31.126858], value: 9500 },
  { name: "宜宾市", centroid: [104.630825, 28.760189], value: 8200 },
  { name: "南充市", centroid: [106.110528, 30.837193], value: 7800 },
  { name: "泸州市", centroid: [105.443912, 28.895928], value: 6500 },
  { name: "达州市", centroid: [107.502262, 31.209484], value: 5900 },
  { name: "乐山市", centroid: [103.765568, 29.552106], value: 5200 },
];

export default function Index() {
  const camera = useThree((state) => state.camera);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const { focusOnMarker } = useMarkerAnimation();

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

  const handleMarkerClick = useCallback(
    (city: CityData, position: Vector3) => {
      focusOnMarker(position);
    },
    [focusOnMarker]
  );

  const handleMarkerHover = useCallback((city: CityData | null, index: number) => {
    setHighlightedIndex(index);
    document.body.style.cursor = city ? "pointer" : "default";
  }, []);

  return (
    <Center top>
      <group rotation={[-Math.PI / 2, 0, 0]} scale={0.8}>
        <BaseMap projection={projection} />
        <OutLine projection={projection} />
        <FlyLine projection={projection} />
        <DataMarker
          projection={projection}
          cities={cityData}
          onMarkerClick={handleMarkerClick}
          onMarkerHover={handleMarkerHover}
          highlightedIndex={highlightedIndex}
        />
      </group>
    </Center>
  );
}
