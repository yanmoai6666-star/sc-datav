import { useMemo, useState, useCallback } from "react";
import { Center } from "@react-three/drei";
import { geoMercator } from "d3-geo";
import { Vector3 } from "three";
import type { CityGeoJSON } from "@/types/map";
import BaseMap from "./baseMap";
import OutLine from "./outline";
import FlyLine from "./flyLine";
import DataMarker, { type DataMarkerItem } from "./dataMarker";
import MarkerAnimationController, {
  useMarkerAnimationContext,
} from "./markerAnimation";

import scMapData from "@/assets/sc.json";

const data = scMapData as CityGeoJSON;

const mockCityData: DataMarkerItem[] = [
  { id: "1", name: "成都市", coord: [104.0668, 30.5728], value: 95 },
  { id: "2", name: "绵阳市", coord: [104.6791, 31.4675], value: 72 },
  { id: "3", name: "德阳市", coord: [104.3976, 31.1269], value: 58 },
  { id: "4", name: "南充市", coord: [106.1107, 30.8378], value: 65 },
  { id: "5", name: "宜宾市", coord: [104.6419, 28.7513], value: 48 },
  { id: "6", name: "泸州市", coord: [105.4423, 28.8718], value: 52 },
  { id: "7", name: "乐山市", coord: [103.7613, 29.582], value: 45 },
  { id: "8", name: "自贡市", coord: [104.7734, 29.352], value: 42 },
  { id: "9", name: "内江市", coord: [105.0661, 29.5871], value: 38 },
  { id: "10", name: "遂宁市", coord: [105.5927, 30.5329], value: 35 },
];

function MapContent() {
  const { focusOnMarker } = useMarkerAnimationContext();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const projection = useMemo(() => {
    return geoMercator()
      .center(data.features[0].properties.centroid)
      .translate([0, 0]);
  }, []);

  const handleMarkerClick = useCallback(
    (item: DataMarkerItem, position: Vector3) => {
      setSelectedId(item.id);
      focusOnMarker(item, position);
    },
    [focusOnMarker]
  );

  const handleMarkerHover = useCallback((id: string | null) => {
    setHoveredId(id);
  }, []);

  return (
    <Center top>
      <group rotation={[-Math.PI / 2, 0, 0]} scale={0.8}>
        <BaseMap projection={projection} />
        <OutLine projection={projection} />
        <FlyLine projection={projection} />
        <DataMarker
          projection={projection}
          data={mockCityData}
          hoveredId={hoveredId}
          selectedId={selectedId}
          onMarkerClick={handleMarkerClick}
          onMarkerHover={handleMarkerHover}
          maxHeight={15}
          baseRadius={0.5}
        />
      </group>
    </Center>
  );
}

export default function Index() {
  return (
    <MarkerAnimationController>
      <MapContent />
    </MarkerAnimationController>
  );
}
