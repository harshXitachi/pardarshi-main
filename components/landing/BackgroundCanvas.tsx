"use client";

import { Canvas, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

function Particles() {
    const count = 1500;
    const mesh = useRef<THREE.InstancedMesh>(null);
    const dummy = new THREE.Object3D();

    const particles = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        particles[i * 3] = (Math.random() - 0.5) * 50;
        particles[i * 3 + 1] = (Math.random() - 0.5) * 50;
        particles[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }

    useFrame((state, delta) => {
        if (!mesh.current) return;

        // Rotate the entire particle system slowly
        mesh.current.rotation.y += delta * 0.05;
        mesh.current.rotation.x += delta * 0.02;

        for (let i = 0; i < count; i++) {
            dummy.position.set(
                particles[i * 3],
                particles[i * 3 + 1],
                particles[i * 3 + 2]
            );
            dummy.updateMatrix();
            mesh.current.setMatrixAt(i, dummy.matrix);
        }
        mesh.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.6} fog={true} />
        </instancedMesh>
    );
}

export default function BackgroundCanvas() {
    return (
        <div className="absolute inset-0 -z-10 pointer-events-none opacity-40">
            <Canvas
                camera={{ position: [0, 0, 15], fov: 45 }}
                gl={{ alpha: true, antialias: true }}
            >
                <fog attach="fog" args={['#0A0A0B', 5, 25]} />
                <Particles />
            </Canvas>
        </div>
    );
}
