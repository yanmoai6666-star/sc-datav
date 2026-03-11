import '@testing-library/jest-dom';
import { vi } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

Object.defineProperty(window, 'WebGLRenderingContext', {
  value: vi.fn(),
});

HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
  getExtension: vi.fn(),
  viewport: vi.fn(),
  clear: vi.fn(),
  enable: vi.fn(),
  disable: vi.fn(),
});

vi.mock('@react-three/fiber', async () => {
  const actual = await vi.importActual('@react-three/fiber');
  return {
    ...actual,
    useThree: vi.fn().mockReturnValue({
      camera: {
        position: { x: 0, y: 0, z: 0 },
        quaternion: {
          clone: vi.fn().mockReturnValue({ x: 0, y: 0, z: 0, w: 1 }),
        },
      },
      scene: {},
    }),
    useFrame: vi.fn(),
  };
});

vi.mock('leva', async () => {
  const actual = await vi.importActual('leva');
  return {
    ...actual,
    useControls: vi.fn().mockReturnValue({
      disassembly: false,
      enablePBR: true,
      metalness: 0.8,
      roughness: 0.3,
      bladeMetalness: 0.9,
      bladeRoughness: 0.1,
      lightType: 'point',
      enableLight: true,
      lightIntensity: 5,
      lightColor: '#ffffff',
      followCamera: true,
      spotAngle: Math.PI / 4,
      spotPenumbra: 0.5,
      enableLightAnimation: false,
      bladeSpeed: 10,
      enableFloat: true,
    }),
    button: vi.fn(),
    folder: vi.fn().mockImplementation((name, content) => content),
  };
});
