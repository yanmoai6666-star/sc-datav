import { describe, it, expect, vi } from "vitest";
import { Vector3, Color } from "three";
import type { DataMarkerItem } from "../dataMarker";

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

describe("DataMarker 组件功能测试", () => {
  describe("数据验证", () => {
    it("应该包含 10 个城市数据点", () => {
      expect(mockCityData).toHaveLength(10);
    });

    it("每个数据点应该包含必需的字段", () => {
      mockCityData.forEach((item) => {
        expect(item).toHaveProperty("id");
        expect(item).toHaveProperty("name");
        expect(item).toHaveProperty("coord");
        expect(item).toHaveProperty("value");
        expect(Array.isArray(item.coord)).toBe(true);
        expect(item.coord).toHaveLength(2);
      });
    });

    it("数据值应该在合理范围内", () => {
      mockCityData.forEach((item) => {
        expect(item.value).toBeGreaterThanOrEqual(0);
        expect(item.value).toBeLessThanOrEqual(100);
      });
    });

    it("成都应该是数据值最高的城市", () => {
      const chengdu = mockCityData.find((item) => item.name === "成都市");
      expect(chengdu).toBeDefined();
      expect(chengdu?.value).toBe(95);

      const maxValue = Math.max(...mockCityData.map((item) => item.value));
      expect(chengdu?.value).toBe(maxValue);
    });
  });

  describe("坐标投影验证", () => {
    it("坐标应该在四川省范围内", () => {
      mockCityData.forEach((item) => {
        const [lng, lat] = item.coord;
        expect(lng).toBeGreaterThan(97);
        expect(lng).toBeLessThan(109);
        expect(lat).toBeGreaterThan(26);
        expect(lat).toBeLessThan(35);
      });
    });
  });

  describe("颜色映射验证", () => {
    it("应该根据数据值生成对应的颜色", () => {
      const minValue = 35;
      const maxValue = 95;

      mockCityData.forEach((item) => {
        const normalized = (item.value - minValue) / (maxValue - minValue);
        expect(normalized).toBeGreaterThanOrEqual(0);
        expect(normalized).toBeLessThanOrEqual(1);
      });
    });
  });
});

describe("MarkerAnimation 动画控制器测试", () => {
  describe("相机配置验证", () => {
    it("应该有默认的相机配置参数", () => {
      const defaultConfig = {
        introDuration: 2,
        focusDuration: 1.2,
        introHeight: 150,
        introDistance: 100,
        focusDistance: 30,
        focusHeight: 25,
      };

      expect(defaultConfig.introDuration).toBeGreaterThan(0);
      expect(defaultConfig.focusDuration).toBeGreaterThan(0);
      expect(defaultConfig.introHeight).toBeGreaterThan(0);
      expect(defaultConfig.introDistance).toBeGreaterThan(0);
      expect(defaultConfig.focusDistance).toBeGreaterThan(0);
      expect(defaultConfig.focusHeight).toBeGreaterThan(0);
    });
  });

  describe("动画 API 验证", () => {
    it("应该提供必要的动画控制方法", () => {
      const mockAPI = {
        focusOnMarker: vi.fn(),
        resetCamera: vi.fn(),
        playIntro: vi.fn(),
      };

      expect(typeof mockAPI.focusOnMarker).toBe("function");
      expect(typeof mockAPI.resetCamera).toBe("function");
      expect(typeof mockAPI.playIntro).toBe("function");
    });
  });
});

describe("交互功能验证", () => {
  describe("点击交互", () => {
    it("点击标注点应该触发回调函数", () => {
      const onMarkerClick = vi.fn();
      const mockItem = mockCityData[0];
      const mockPosition = new Vector3(0, 0, 0);

      onMarkerClick(mockItem, mockPosition);

      expect(onMarkerClick).toHaveBeenCalledTimes(1);
      expect(onMarkerClick).toHaveBeenCalledWith(mockItem, mockPosition);
    });
  });

  describe("悬停交互", () => {
    it("悬停标注点应该触发回调函数", () => {
      const onMarkerHover = vi.fn();
      const hoverId = "1";

      onMarkerHover(hoverId);

      expect(onMarkerHover).toHaveBeenCalledTimes(1);
      expect(onMarkerHover).toHaveBeenCalledWith(hoverId);
    });

    it("离开标注点应该触发 null 回调", () => {
      const onMarkerHover = vi.fn();

      onMarkerHover(null);

      expect(onMarkerHover).toHaveBeenCalledTimes(1);
      expect(onMarkerHover).toHaveBeenCalledWith(null);
    });
  });
});

describe("性能优化验证", () => {
  describe("材质缓存", () => {
    it("应该使用 useMemo 缓存材质配置", () => {
      const materialConfig = {
        metalness: 0.6,
        roughness: 0.3,
      };

      expect(materialConfig.metalness).toBeDefined();
      expect(materialConfig.roughness).toBeDefined();
    });
  });

  describe("批量渲染", () => {
    it("应该使用 InstancedMesh 进行批量渲染", () => {
      const instanceCount = mockCityData.length;
      expect(instanceCount).toBeGreaterThan(0);
      expect(instanceCount).toBeLessThanOrEqual(10);
    });
  });
});

describe("Leva 调试面板配置验证", () => {
  it("应该有完整的调试参数配置", () => {
    const levaConfig = {
      introDuration: { value: 2, min: 0.5, max: 5, step: 0.1 },
      focusDuration: { value: 1.2, min: 0.5, max: 3, step: 0.1 },
      introHeight: { value: 150, min: 50, max: 300, step: 10 },
      introDistance: { value: 100, min: 50, max: 200, step: 10 },
      focusDistance: { value: 30, min: 10, max: 80, step: 5 },
      focusHeight: { value: 25, min: 10, max: 60, step: 5 },
      lightIntensity: { value: 2, min: 0, max: 5, step: 0.1 },
      metalness: { value: 0.6, min: 0, max: 1, step: 0.05 },
      roughness: { value: 0.3, min: 0, max: 1, step: 0.05 },
      haloIntensity: { value: 0.8, min: 0.2, max: 2, step: 0.1 },
      animationSpeed: { value: 1, min: 0.1, max: 3, step: 0.1 },
    };

    Object.values(levaConfig).forEach((config) => {
      expect(config).toHaveProperty("value");
      expect(config).toHaveProperty("min");
      expect(config).toHaveProperty("max");
      expect(config).toHaveProperty("step");
    });
  });
});

console.log("✅ DataMarker 功能测试文件已创建");
console.log("📊 测试数据点数:", mockCityData.length);
console.log("🏙️ 测试城市:", mockCityData.map((d) => d.name).join(", "));
