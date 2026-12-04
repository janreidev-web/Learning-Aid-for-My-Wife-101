"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { VOLCANO_SITES, type VolcanoSite } from "@/content/geography-data";
import {
  buildEarthLayerCanvas,
  lookupLocationAtLatLon,
  type GeoLookupHit,
  type GlobeLayer,
} from "@/engines/rendering/GlobeRenderer";

export function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = ((lon + 180) / 360) * Math.PI * 2;
  const theta = ((90 - lat) / 180) * Math.PI;
  return new THREE.Vector3(
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

export function vec3ToLatLon(localPt: THREE.Vector3): { lat: number; lon: number } {
  const n = localPt.clone().normalize();
  const lat = 90 - (Math.acos(Math.max(-1, Math.min(1, n.y))) * 180) / Math.PI;
  let phi = Math.atan2(n.z, -n.x);
  if (phi < 0) phi += Math.PI * 2;
  const lon = (phi / (Math.PI * 2)) * 360 - 180;
  return { lat, lon };
}

function GlobeScene({
  layer,
  highlightedCountryId,
  rotationYRef,
  rotationXRef,
  scaleRef,
  spinVelocityRef,
  summoned,
  pointerNorm,
  onSelectLocation,
  onSelectVolcano,
}: {
  layer: GlobeLayer;
  highlightedCountryId: string | null;
  rotationYRef: React.MutableRefObject<number>;
  rotationXRef: React.MutableRefObject<number>;
  scaleRef: React.MutableRefObject<number>;
  spinVelocityRef: React.MutableRefObject<number>;
  summoned: boolean;
  pointerNorm: { x: number; y: number } | null;
  onSelectLocation: (hit: GeoLookupHit) => void;
  onSelectVolcano: (v: VolcanoSite) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);

  const texture = useMemo(() => {
    const canvas = buildEarthLayerCanvas(layer, highlightedCountryId);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [layer, highlightedCountryId]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame(({ camera }, delta) => {
    if (!groupRef.current) return;

    // Gentle auto rotation + gesture swipe velocity decay
    rotationYRef.current += (0.08 + spinVelocityRef.current) * delta;
    spinVelocityRef.current *= 0.94;

    groupRef.current.rotation.y = rotationYRef.current;
    groupRef.current.rotation.x = THREE.MathUtils.clamp(rotationXRef.current, -0.9, 0.9);

    const targetScale = summoned ? scaleRef.current : scaleRef.current * 0.88;
    groupRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      0.16
    );

    // Optional live webcam index-finger hover raycast onto globe
    if (pointerNorm && meshRef.current) {
      const ndc = new THREE.Vector2(pointerNorm.x * 2 - 1, -(pointerNorm.y * 2 - 1));
      raycaster.setFromCamera(ndc, camera);
    }
  });

  const handleGlobeClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!groupRef.current) return;
    const localPoint = groupRef.current.worldToLocal(e.point.clone());
    const { lat, lon } = vec3ToLatLon(localPoint);
    const hit = lookupLocationAtLatLon(lat, lon);
    onSelectLocation(hit);
  };

  const radius = 1.65;

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 3, 5]} intensity={1.35} />
      <pointLight position={[-4, -3, 3]} intensity={0.4} color="#38bdf8" />
      <Stars radius={45} depth={20} count={900} factor={2.5} fade speed={0.5} />

      <group ref={groupRef}>
        <mesh ref={meshRef} onClick={handleGlobeClick}>
          <sphereGeometry args={[radius, 64, 48]} />
          <meshStandardMaterial map={texture} roughness={0.68} metalness={0.05} />
        </mesh>

        {/* Subtle Atmospheric Rim */}
        <mesh scale={1.03}>
          <sphereGeometry args={[radius, 48, 32]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.12}
            side={THREE.BackSide}
          />
        </mesh>

        {/* Glowing Volcano Markers */}
        {VOLCANO_SITES.map((v) => {
          const pos = latLonToVec3(v.lat, v.lon, radius + 0.03);
          return (
            <mesh
              key={v.id}
              position={pos}
              onClick={(e) => {
                e.stopPropagation();
                onSelectVolcano(v);
              }}
            >
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshStandardMaterial
                color="#f97316"
                emissive="#ef4444"
                emissiveIntensity={1.6}
              />
            </mesh>
          );
        })}
      </group>
    </>
  );
}

export function EarthCanvas({
  layer,
  highlightedCountryId,
  rotationYRef,
  rotationXRef,
  scaleRef,
  spinVelocityRef,
  summoned,
  pointerNorm,
  onSelectLocation,
  onSelectVolcano,
}: {
  layer: GlobeLayer;
  highlightedCountryId: string | null;
  rotationYRef: React.MutableRefObject<number>;
  rotationXRef: React.MutableRefObject<number>;
  scaleRef: React.MutableRefObject<number>;
  spinVelocityRef: React.MutableRefObject<number>;
  summoned: boolean;
  pointerNorm: { x: number; y: number } | null;
  onSelectLocation: (hit: GeoLookupHit) => void;
  onSelectVolcano: (v: VolcanoSite) => void;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.6], fov: 42 }}
      gl={{ alpha: true, antialias: true }}
      className="h-full w-full"
    >
      <GlobeScene
        layer={layer}
        highlightedCountryId={highlightedCountryId}
        rotationYRef={rotationYRef}
        rotationXRef={rotationXRef}
        scaleRef={scaleRef}
        spinVelocityRef={spinVelocityRef}
        summoned={summoned}
        pointerNorm={pointerNorm}
        onSelectLocation={onSelectLocation}
        onSelectVolcano={onSelectVolcano}
      />
    </Canvas>
  );
}
