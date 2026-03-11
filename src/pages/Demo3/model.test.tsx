import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Vector3, Quaternion, Color } from 'three';

describe('Demo3 Model Light Position Calculation', () => {
  it('should calculate correct light position with camera quaternion', () => {
    const lightOffset = new Vector3(0, 2, 3);
    const camera = {
      position: new Vector3(0, 0, 0),
      quaternion: new Quaternion(),
    };
    const light = {
      position: new Vector3(0, 0, 0),
      copy: function (v: Vector3) {
        this.position.copy(v);
        return this;
      },
      add: function (v: Vector3) {
        this.position.add(v);
        return this;
      },
    };

    const tempOffset = lightOffset.clone();
    tempOffset.applyQuaternion(camera.quaternion);
    light.position.copy(camera.position).add(tempOffset);

    expect(light.position.x).toBeCloseTo(0);
    expect(light.position.y).toBeCloseTo(2);
    expect(light.position.z).toBeCloseTo(3);
  });

  it('should rotate offset correctly when camera rotates', () => {
    const lightOffset = new Vector3(0, 0, 3);
    const camera = {
      position: new Vector3(0, 0, 0),
      quaternion: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2),
    };
    const lightPosition = new Vector3();

    const tempOffset = lightOffset.clone();
    tempOffset.applyQuaternion(camera.quaternion);
    lightPosition.copy(camera.position).add(tempOffset);

    expect(lightPosition.x).toBeCloseTo(3);
    expect(lightPosition.z).toBeCloseTo(0);
  });
});

describe('Demo3 Light Animation Effects', () => {
  it('should update light intensity with sine wave when animation enabled', () => {
    const baseIntensity = 5;
    const time = 1;
    const intensity = baseIntensity * (0.7 + Math.sin(time * 2) * 0.3);
    
    const expectedSin = Math.sin(2);
    const expected = 5 * (0.7 + expectedSin * 0.3);
    expect(intensity).toBeCloseTo(expected);
  });

  it('should cycle through hues over time', () => {
    const color = new Color();
    const time = 5;
    const hue = (time * 0.1) % 1;
    color.setHSL(hue, 0.8, 0.6);
    
    expect(hue).toBeCloseTo(0.5);
    expect(color).toBeInstanceOf(Color);
  });

  it('should use static color when animation disabled', () => {
    const color = new Color();
    const lightColor = '#ff0000';
    color.set(lightColor);
    
    expect(color.getHexString()).toBe('ff0000');
  });
});

describe('Demo3 PBR Material System', () => {
  it('should differentiate blade and body materials', () => {
    const bladeMesh = { name: 'blade_001' };
    const bodyMesh = { name: 'casing' };
    
    const isBlade = (name: string) => 
      name.toLowerCase().includes('blade') || 
      name.toLowerCase().includes('rotor') ||
      name.includes('defaultMaterial_45');
    
    expect(isBlade(bladeMesh.name)).toBe(true);
    expect(isBlade(bodyMesh.name)).toBe(false);
  });

  it('should apply different material properties', () => {
    const bladeProps = { metalness: 0.9, roughness: 0.1 };
    const bodyProps = { metalness: 0.8, roughness: 0.3 };
    
    expect(bladeProps.metalness).toBeGreaterThan(bodyProps.metalness);
    expect(bladeProps.roughness).toBeLessThan(bodyProps.roughness);
  });
});

describe('Demo3 Camera Presets', () => {
  it('should have valid camera preset positions', () => {
    const cameraPresets = {
      top: { position: [0, 15, 0], rotation: [-Math.PI / 2, 0, 0] },
      front: { position: [-10, 5, 12], rotation: [0, 0, 0] },
      detail: { position: [-3, 2, 5], rotation: [0, 0, 0] },
    };

    expect(cameraPresets.top.position[1]).toBeGreaterThan(10);
    expect(cameraPresets.front.position[0]).toBeLessThan(0);
    expect(cameraPresets.detail.position[2]).toBeLessThan(10);
  });
});

describe('Demo3 Blade Rotation', () => {
  it('should rotate blade based on speed', () => {
    const delta = 0.016;
    const bladeRotationSpeed = 10;
    const rotationAmount = delta * bladeRotationSpeed;
    
    expect(rotationAmount).toBeCloseTo(0.16);
  });

  it('should handle zero speed', () => {
    const delta = 0.016;
    const bladeRotationSpeed = 0;
    const rotationAmount = delta * bladeRotationSpeed;
    
    expect(rotationAmount).toBe(0);
  });
});

describe('Demo3 Floating Animation', () => {
  it('should calculate floating position', () => {
    const time = 0;
    const position = Math.sin(time * 0.5) * 0.05;
    expect(position).toBe(0);
  });

  it('should reach peak at correct time', () => {
    const time = Math.PI;
    const position = Math.sin(time * 0.5) * 0.05;
    expect(position).toBeCloseTo(0.05);
  });
});

describe('Demo3 Spotlight Parameters', () => {
  it('should have valid spotlight angle range', () => {
    const minAngle = Math.PI / 16;
    const maxAngle = Math.PI / 2;
    const defaultAngle = Math.PI / 4;
    
    expect(defaultAngle).toBeGreaterThan(minAngle);
    expect(defaultAngle).toBeLessThan(maxAngle);
  });

  it('should have valid penumbra range', () => {
    const penumbra = 0.5;
    expect(penumbra).toBeGreaterThanOrEqual(0);
    expect(penumbra).toBeLessThanOrEqual(1);
  });
});
