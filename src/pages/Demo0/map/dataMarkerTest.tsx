import { useMemo, useState, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Center } from "@react-three/drei";
import { geoMercator } from "d3-geo";
import { Vector3 } from "three";
import DataMarker, { type CityData } from "./dataMarker";
import { useMarkerAnimation } from "./markerAnimation";

import scMapData from "@/assets/sc.json";
import type { CityGeoJSON } from "@/types/map";

const data = scMapData as CityGeoJSON;

const testCityData: CityData[] = [
  { name: "成都市", centroid: [104.065735, 30.659462], value: 18500 },
  { name: "绵阳市", centroid: [104.741722, 31.464028], value: 12800 },
  { name: "德阳市", centroid: [104.397891, 31.126858], value: 9500 },
  { name: "宜宾市", centroid: [104.630825, 28.760189], value: 8200 },
  { name: "南充市", centroid: [106.110528, 30.837193], value: 7800 },
  { name: "泸州市", centroid: [105.443912, 28.895928], value: 6500 },
  { name: "达州市", centroid: [107.502262, 31.209484], value: 5900 },
  { name: "乐山市", centroid: [103.765568, 29.552106], value: 5200 },
];

function TestScene() {
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [selectedCity, setSelectedCity] = useState<CityData | null>(null);
  const [testLog, setTestLog] = useState<string[]>([]);

  const { focusOnMarker, resetCamera } = useMarkerAnimation();

  const projection = useMemo(() => {
    return geoMercator()
      .center(data.features[0].properties.centroid)
      .translate([0, 0]);
  }, []);

  const addLog = useCallback((message: string) => {
    setTestLog((prev) => [...prev.slice(-4), `[${new Date().toLocaleTimeString()}] ${message}`]);
  }, []);

  const handleMarkerClick = useCallback(
    (city: CityData, position: Vector3) => {
      addLog(`点击: ${city.name}, 数值: ${city.value}`);
      setSelectedCity(city);
      focusOnMarker(position);
    },
    [focusOnMarker, addLog]
  );

  const handleMarkerHover = useCallback(
    (city: CityData | null, index: number) => {
      if (city) {
        addLog(`悬停: ${city.name}`);
      }
      setHighlightedIndex(index);
      document.body.style.cursor = city ? "pointer" : "default";
    },
    [addLog]
  );

  const handleReset = useCallback(() => {
    addLog("重置相机位置");
    setSelectedCity(null);
    resetCamera();
  }, [resetCamera, addLog]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={100} />

      <Center top>
        <group rotation={[-Math.PI / 2, 0, 0]} scale={0.8}>
          <mesh rotation={[0, 0, 0]} position={[0, 0, -0.1]}>
            <planeGeometry args={[50, 50]} />
            <meshStandardMaterial color="#1a1a2e" />
          </mesh>

          <DataMarker
            projection={projection}
            cities={testCityData}
            onMarkerClick={handleMarkerClick}
            onMarkerHover={handleMarkerHover}
            highlightedIndex={highlightedIndex}
          />
        </group>
      </Center>

      <OrbitControls enableDamping dampingFactor={0.05} />
    </>
  );
}

export default function DataMarkerTest() {
  return (
    <div style={{ width: "100vw", height: "100vh", background: "#0a0a1a" }}>
      <Canvas
        camera={{ position: [0, 80, 100], fov: 50 }}
        style={{ background: "linear-gradient(to bottom, #0a0a1a, #1a1a3a)" }}
      >
        <TestScene />
      </Canvas>

      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          background: "rgba(0,0,0,0.8)",
          padding: 20,
          borderRadius: 10,
          color: "#fff",
          fontFamily: "monospace",
          fontSize: 12,
          maxWidth: 300,
        }}
      >
        <h3 style={{ margin: "0 0 10px 0", color: "#00ffff" }}>DataMarker 测试面板</h3>
        <div style={{ marginBottom: 10 }}>
          <strong>测试项目:</strong>
          <ul style={{ margin: "5px 0", paddingLeft: 20 }}>
            <li>✅ 3D圆柱体渲染</li>
            <li>✅ 光晕呼吸动画</li>
            <li>✅ 数据标签显示</li>
            <li>✅ 颜色渐变映射</li>
            <li>✅ 鼠标悬停高亮</li>
            <li>✅ 点击聚焦动画</li>
            <li>✅ Leva参数调试</li>
          </ul>
        </div>
        <div style={{ fontSize: 10, color: "#888" }}>
          使用 Leva 面板调整参数
        </div>
      </div>
    </div>
  );
}
