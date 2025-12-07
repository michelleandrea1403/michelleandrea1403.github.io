import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';

const RoomBuilder3D = () => {
  const [gameState, setGameState] = useState('start');
  const [selectedLayout, setSelectedLayout] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('essentials');
  const [placedFurniture, setPlacedFurniture] = useState([]);
  const [previewItem, setPreviewItem] = useState(null);
  
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());
  const previewMeshRef = useRef(null);
  const floorRef = useRef(null);
  const furnitureMeshesRef = useRef([]);

  const layouts = [
    { id: 'rect', name: 'Rectangle', width: 5, depth: 6 },
    { id: 'lshape', name: 'Super Challenging', width: 4, depth: 5 },
    { id: 'narrow', name: 'Narrow', width: 4, depth: 7 }
  ];

  const furnitureData = {
    essentials: [
      { id: 'bed', name: 'Bed', w: 1.5, d: 2.5, h: 0.5, color: 0x4a5a7a, limit: 1 },
      { id: 'desk', name: 'Table', w: 1.5, d: 0.8, h: 0.75, color: 0x6b7a5c, limit: 1 },
      { id: 'chair', name: 'Chair', w: 0.5, d: 0.5, h: 0.9, color: 0x7a6a5a, limit: 4 }
    ],
    storage: [
      { id: 'wardrobe', name: 'Wardrobe', w: 1.5, d: 0.6, h: 2, color: 0x6a7a5a, limit: 2 },
      { id: 'shelf', name: 'Bookshelf', w: 1.2, d: 0.4, h: 1.8, color: 0x8a7a5a, limit: 3 }
    ],
    living: [
      { id: 'sofa', name: 'Sofa', w: 2, d: 0.9, h: 0.8, color: 0x5a6a7a, limit: 1 },
      { id: 'table', name: 'Coffee Table', w: 1.2, d: 0.6, h: 0.4, color: 0x7a8a6a, limit: 2 },
      { id: 'tv', name: 'TV Stand', w: 1.5, d: 0.4, h: 0.6, color: 0x3a4a5a, limit: 1 }
    ],
    decor: [
      { id: 'plant', name: 'Plant', w: 0.3, d: 0.3, h: 0.6, color: 0x5a9a6a, limit: 99 },
      { id: 'lamp', name: 'Lamp', w: 0.3, d: 0.3, h: 1.2, color: 0xd4b537, limit: 99 },
      { id: 'rug', name: 'Rug', w: 2, d: 1.5, h: 0.05, color: 0x9a9a8a, limit: 99 }
    ],
    hobby: [
      { id: 'guitar', name: 'Guitar Stand', w: 0.4, d: 0.4, h: 1, color: 0x8a5a4a, limit: 2 },
      { id: 'mat', name: 'Yoga Mat', w: 0.6, d: 1.8, h: 0.02, color: 0x7a9a7a, limit: 2 },
      { id: 'pc', name: 'PC Setup', w: 1.2, d: 0.6, h: 0.7, color: 0x4a5a6a, limit: 1 }
    ]
  };

  useEffect(() => {
    if (gameState !== 'build' || !mountRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f5f0);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      60,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(8, 10, 8);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = {
      enabled: true,
      target: new THREE.Vector3(0, 0, 0),
      minDistance: 5,
      maxDistance: 25,
      minPolarAngle: 0.1,
      maxPolarAngle: Math.PI / 2.5,
      rotateSpeed: 0.5,
      isDragging: false,
      lastMouse: { x: 0, y: 0 },
      phi: Math.PI / 4,
      theta: Math.PI / 4,
      radius: 15
    };
    controlsRef.current = controls;

    const updateCamera = () => {
      const x = controls.radius * Math.sin(controls.phi) * Math.cos(controls.theta);
      const y = controls.radius * Math.cos(controls.phi);
      const z = controls.radius * Math.sin(controls.phi) * Math.sin(controls.theta);
      camera.position.set(x, y, z);
      camera.lookAt(controls.target);
    };

    const onMouseDown = (e) => {
      if (e.button === 2) {
        controls.isDragging = true;
        controls.lastMouse = { x: e.clientX, y: e.clientY };
      }
    };

    const onMouseMove = (e) => {
      if (controls.isDragging) {
        const deltaX = e.clientX - controls.lastMouse.x;
        const deltaY = e.clientY - controls.lastMouse.y;
        
        controls.theta -= deltaX * 0.01 * controls.rotateSpeed;
        controls.phi = Math.max(
          controls.minPolarAngle,
          Math.min(controls.maxPolarAngle, controls.phi + deltaY * 0.01 * controls.rotateSpeed)
        );
        
        controls.lastMouse = { x: e.clientX, y: e.clientY };
        updateCamera();
      }
    };

    const onMouseUp = () => {
      controls.isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      controls.radius = Math.max(
        controls.minDistance,
        Math.min(controls.maxDistance, controls.radius + e.deltaY * 0.01)
      );
      updateCamera();
    };

    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('wheel', onWheel);
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    updateCamera();

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    scene.add(dirLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x808080, 0.4);
    scene.add(hemiLight);

    createRoom(scene, selectedLayout);

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!mountRef.current) return;
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      if (mountRef.current && mountRef.current.contains(renderer.domElement)) {
        mountRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [gameState, selectedLayout]);

  const createRoom = (scene, layout) => {
    const { width, depth } = layout;

    const floorGeometry = new THREE.PlaneGeometry(width, depth);
    const floorMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xededed,
      roughness: 0.9,
      metalness: 0
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'floor';
    scene.add(floor);
    floorRef.current = floor;

    const wallHeight = 3;
    const wallThickness = 0.1;
    const wallMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xa9a9a9,
      roughness: 0.85,
      metalness: 0.05
    });

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(width, wallHeight, wallThickness),
      wallMaterial
    );
    backWall.position.set(0, wallHeight / 2, -depth / 2);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, wallHeight, depth),
      wallMaterial
    );
    leftWall.position.set(-width / 2, wallHeight / 2, 0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, wallHeight, depth),
      wallMaterial
    );
    rightWall.position.set(width / 2, wallHeight / 2, 0);
    scene.add(rightWall);

    // Wall borders (edges)
    const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x696969, linewidth: 2 });
    
    // Back wall edges
    const backEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(width, wallHeight, wallThickness));
    const backWallBorder = new THREE.LineSegments(backEdges, edgeMaterial);
    backWallBorder.position.set(0, wallHeight / 2, -depth / 2);
    scene.add(backWallBorder);

    // Left wall edges
    const leftEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(wallThickness, wallHeight, depth));
    const leftWallBorder = new THREE.LineSegments(leftEdges, edgeMaterial);
    leftWallBorder.position.set(-width / 2, wallHeight / 2, 0);
    scene.add(leftWallBorder);

    // Right wall edges
    const rightEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(wallThickness, wallHeight, depth));
    const rightWallBorder = new THREE.LineSegments(rightEdges, edgeMaterial);
    rightWallBorder.position.set(width / 2, wallHeight / 2, 0);
    scene.add(rightWallBorder);

    const doorWidth = 1;
    const doorHeight = 2.2;
    const doorThickness = 0.15;
    const doorMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x8b6f47,
      roughness: 0.6,
      metalness: 0.3
    });
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(doorThickness, doorHeight, doorWidth),
      doorMaterial
    );
    door.position.set(width / 2 + 0.05, doorHeight / 2, depth / 2 - doorWidth / 2);
    scene.add(door);

    const kitchen = new THREE.Mesh(
      new THREE.BoxGeometry(2, 1, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x4a4a4a })
    );
    kitchen.position.set(-width / 2 + 1, 0.5, -depth / 2 + 0.75);
    kitchen.castShadow = true;
    scene.add(kitchen);

    const bathroom = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.1, 2),
      new THREE.MeshStandardMaterial({ color: 0x9a9a9a })
    );
    bathroom.position.set(width / 2 - 1, 0.05, depth / 2 - 1);
    scene.add(bathroom);
  };

  const handleCanvasMouseMove = (e) => {
    if (!previewItem || !mountRef.current || !sceneRef.current || !cameraRef.current) return;
    if (controlsRef.current?.isDragging) return;

    const rect = mountRef.current.getBoundingClientRect();
    mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    
    if (floorRef.current) {
      const intersects = raycasterRef.current.intersectObject(floorRef.current);
      if (intersects.length > 0 && previewMeshRef.current) {
        const point = intersects[0].point;
        previewMeshRef.current.position.x = Math.round(point.x * 4) / 4;
        previewMeshRef.current.position.z = Math.round(point.z * 4) / 4;
      }
    }
  };

  const handleCanvasClick = (e) => {
    if (!previewItem || !previewMeshRef.current || e.button === 2) return;
    if (controlsRef.current?.isDragging) return;

    const furniture = Object.values(furnitureData)
      .flat()
      .find(f => f.id === previewItem);

    const newItem = {
      id: Date.now(),
      type: previewItem,
      position: { 
        x: previewMeshRef.current.position.x,
        y: previewMeshRef.current.position.y,
        z: previewMeshRef.current.position.z
      },
      rotation: previewMeshRef.current.rotation.y,
      data: furniture
    };

    setPlacedFurniture([...placedFurniture, newItem]);
    
    sceneRef.current.remove(previewMeshRef.current);
    previewMeshRef.current = null;
    setPreviewItem(null);
  };

  const selectFurniture = (furnitureId) => {
    if (previewMeshRef.current && sceneRef.current) {
      sceneRef.current.remove(previewMeshRef.current);
    }

    const furniture = Object.values(furnitureData)
      .flat()
      .find(f => f.id === furnitureId);

    const count = placedFurniture.filter(p => p.type === furnitureId).length;
    if (count >= furniture.limit) return;

    setPreviewItem(furnitureId);

    const geometry = new THREE.BoxGeometry(furniture.w, furniture.h, furniture.d);
    const material = new THREE.MeshStandardMaterial({ 
      color: furniture.color,
      transparent: true,
      opacity: 0.5,
      metalness: 0.2
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = furniture.h / 2;
    previewMeshRef.current = mesh;
    sceneRef.current.add(mesh);
  };

  const rotateFurniture = () => {
    if (previewMeshRef.current) {
      previewMeshRef.current.rotation.y += Math.PI / 2;
    }
  };

  useEffect(() => {
    if (gameState === 'build' && sceneRef.current) {
      furnitureMeshesRef.current.forEach(mesh => {
        sceneRef.current.remove(mesh);
      });
      furnitureMeshesRef.current = [];

      placedFurniture.forEach(item => {
        const geometry = new THREE.BoxGeometry(item.data.w, item.data.h, item.data.d);
        const material = new THREE.MeshStandardMaterial({ 
          color: item.data.color,
          metalness: 0.1,
          roughness: 0.7
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(item.position.x, item.position.y, item.position.z);
        mesh.rotation.y = item.rotation;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { furnitureId: item.id };
        sceneRef.current.add(mesh);
        furnitureMeshesRef.current.push(mesh);
      });
    }
  }, [placedFurniture, gameState]);

  useEffect(() => {
    if (gameState !== 'build') return;

    const handleKeyDown = (e) => {
      if (e.key === 'r' || e.key === 'R') {
        rotateFurniture();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (placedFurniture.length > 0) {
          setPlacedFurniture(placedFurniture.slice(0, -1));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, placedFurniture]);

  const analyzeRoom = () => {
    const tags = [];
    const counts = {};
    
    placedFurniture.forEach(item => {
      counts[item.type] = (counts[item.type] || 0) + 1;
    });

    if (counts['plant'] >= 3) tags.push('🌿 You like cozy natural spaces');
    if (counts['desk'] || counts['pc']) tags.push('💼 You value productivity');
    if (counts['sofa'] && counts['tv']) tags.push('🛋️ Relaxation-focused');
    if (counts['guitar'] || counts['mat']) tags.push('🎸 Hobby-oriented lifestyle');
    if (placedFurniture.length <= 5) tags.push('✨ Minimalist aesthetic');
    if (counts['shelf'] || counts['wardrobe']) tags.push('📦 Organized & practical');

    return tags.length > 0 ? tags : ['🏠 Balanced lifestyle'];
  };

  const finishRoom = () => {
    if (cameraRef.current && controlsRef.current) {
      controlsRef.current.phi = Math.PI / 3;
      controlsRef.current.theta = Math.PI / 4;
      controlsRef.current.radius = 12;
      
      const x = controlsRef.current.radius * Math.sin(controlsRef.current.phi) * Math.cos(controlsRef.current.theta);
      const y = controlsRef.current.radius * Math.cos(controlsRef.current.phi);
      const z = controlsRef.current.radius * Math.sin(controlsRef.current.phi) * Math.sin(controlsRef.current.theta);
      cameraRef.current.position.set(x, y, z);
      cameraRef.current.lookAt(controlsRef.current.target);
      
      controlsRef.current.enabled = false;
    }
    setGameState('finish');
  };

  const takeScreenshot = () => {
    if (rendererRef.current) {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
      const dataURL = rendererRef.current.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'my-room.png';
      link.href = dataURL;
      link.click();
    }
  };

  return (
    <div className="w-full h-screen" style={{ backgroundColor: '#f5f5f0' }}>
      {gameState === 'start' && (
        <div className="h-full flex items-center justify-center">
          <div className="text-center max-w-3xl px-8">
            <h1 className="text-8xl font-light mb-2 tracking-tight" style={{ color: '#1a1a1a' }}>CITY</h1>
            <h1 className="text-8xl font-light mb-8 tracking-tight" style={{ color: '#1a1a1a' }}>ARCADE</h1>
            <p className="text-xl mb-6 uppercase tracking-widest font-light" style={{ color: '#666' }}>Design Your Perfect Studio</p>
            <p className="text-sm mb-12 max-w-xl mx-auto leading-relaxed" style={{ color: '#888' }}>
              Arrange furniture in your compact city apartment. Test your spatial planning skills and discover your design style.
            </p>
            <button
              onClick={() => setGameState('layout')}
              className="px-12 py-3 text-lg border rounded-lg transition uppercase tracking-widest font-light hover:opacity-80"
              style={{ backgroundColor: '#1a1a1a', color: 'white', borderColor: '#1a1a1a' }}
            >
              Start Building
            </button>
          </div>
        </div>
      )}

      {gameState === 'layout' && (
        <div className="h-full flex flex-col items-center justify-center px-8">
          <h2 className="text-6xl font-light mb-16 tracking-tight uppercase" style={{ color: '#1a1a1a' }}>Choose Layout</h2>
          <div className="flex gap-12 flex-wrap justify-center max-w-5xl">
            {layouts.map(layout => (
              <div
                key={layout.id}
                onClick={() => {
                  setSelectedLayout(layout);
                  setGameState('build');
                }}
                className="cursor-pointer"
              >
                <div className="w-56 h-56 bg-gray-200 border-2 mb-4 flex items-center justify-center hover:bg-gray-300 transition rounded-lg" style={{ borderColor: '#1a1a1a' }}>
                  <span className="text-6xl">🏠</span>
                </div>
                <h3 className="text-lg font-light uppercase tracking-wide" style={{ color: '#1a1a1a' }}>{layout.name}</h3>
                <p className="text-sm uppercase tracking-widest" style={{ color: '#999' }}>{layout.width}m × {layout.depth}m</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {gameState === 'build' && (
        <div className="h-full flex">
          <div className="w-80 border-r-2 p-6 overflow-y-auto" style={{ backgroundColor: '#f5f5f0', borderColor: '#1a1a1a' }}>
            <h3 className="text-2xl font-light mb-6 uppercase tracking-wide" style={{ color: '#1a1a1a' }}>Furniture</h3>
            
            <div className="space-y-2 mb-6">
              {Object.keys(furnitureData).map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className="w-full p-3 text-left uppercase tracking-widest text-sm font-light transition rounded-lg"
                  style={{
                    backgroundColor: selectedCategory === cat ? '#1a1a1a' : 'white',
                    color: selectedCategory === cat ? 'white' : '#1a1a1a',
                    border: `1px solid #1a1a1a`
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2 mb-6">
              {furnitureData[selectedCategory].map(item => {
                const count = placedFurniture.filter(p => p.type === item.id).length;
                const disabled = count >= item.limit;
                
                return (
                  <button
                    key={item.id}
                    onClick={() => selectFurniture(item.id)}
                    disabled={disabled}
                    className="w-full p-3 text-left uppercase tracking-widest text-sm font-light transition rounded-lg"
                    style={{
                      backgroundColor: previewItem === item.id ? '#1a1a1a' : 'white',
                      color: previewItem === item.id ? 'white' : '#1a1a1a',
                      border: `1px solid ${disabled ? '#ccc' : '#1a1a1a'}`,
                      opacity: disabled ? 0.5 : 1,
                      cursor: disabled ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {item.name} {count > 0 && `(${count}/${item.limit})`}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <button
                onClick={rotateFurniture}
                disabled={!previewItem}
                className="w-full p-3 border rounded-lg transition uppercase tracking-widest font-light"
                style={{
                  backgroundColor: previewItem ? '#1a1a1a' : '#ccc',
                  color: 'white',
                  borderColor: '#1a1a1a',
                  opacity: previewItem ? 1 : 0.5,
                  cursor: previewItem ? 'pointer' : 'not-allowed'
                }}
              >
                Rotate (R)
              </button>
              <button
                onClick={finishRoom}
                className="w-full p-3 border-2 rounded-lg transition uppercase tracking-widest font-light hover:opacity-80"
                style={{
                  backgroundColor: 'white',
                  color: '#1a1a1a',
                  borderColor: '#1a1a1a'
                }}
              >
                Finish Room
              </button>
            </div>

            <div className="mt-6 p-4 border rounded-lg font-light text-sm" style={{ borderColor: '#1a1a1a', color: '#1a1a1a' }}>
              <p className="mb-2">Right-click + drag to orbit</p>
              <p className="mb-2">Scroll to zoom</p>
              <p className="mb-2">Press R to rotate</p>
              <p>Items: {placedFurniture.length}</p>
            </div>
          </div>

          <div
            ref={mountRef}
            className="flex-1"
            onMouseMove={handleCanvasMouseMove}
            onMouseDown={handleCanvasClick}
          />
        </div>
      )}

      {gameState === 'finish' && (
        <div className="h-full flex">
          <div
            ref={mountRef}
            className="flex-1"
          />
          <div className="w-96 border-l-2 p-8 overflow-y-auto" style={{ backgroundColor: '#f5f5f0', borderColor: '#1a1a1a' }}>
            <h2 className="text-4xl font-light mb-8 uppercase tracking-tight" style={{ color: '#1a1a1a' }}>Complete</h2>
            
            <div className="border-2 p-6 mb-6 rounded-lg" style={{ borderColor: '#1a1a1a' }}>
              <h3 className="text-lg font-light mb-4 uppercase tracking-wide" style={{ color: '#1a1a1a' }}>Your Profile</h3>
              <div className="space-y-3">
                {analyzeRoom().map((tag, i) => (
                  <div key={i} className="text-sm font-light border-b pb-2" style={{ color: '#1a1a1a', borderColor: '#1a1a1a' }}>
                    {tag}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={takeScreenshot}
                className="w-full p-4 border-2 rounded-lg transition uppercase tracking-widest font-light hover:opacity-80"
                style={{ backgroundColor: '#1a1a1a', color: 'white', borderColor: '#1a1a1a' }}
              >
                Take Screenshot
              </button>
              <button
                onClick={() => {
                  setGameState('layout');
                  setPlacedFurniture([]);
                  setSelectedLayout(null);
                }}
                className="w-full p-4 border-2 rounded-lg transition uppercase tracking-widest font-light hover:opacity-80"
                style={{ backgroundColor: 'white', color: '#1a1a1a', borderColor: '#1a1a1a' }}
              >
                Different Layout
              </button>
              <button
                onClick={() => {
                  setGameState('start');
                  setPlacedFurniture([]);
                  setSelectedLayout(null);
                }}
                className="w-full p-4 border rounded-lg transition uppercase tracking-widest font-light hover:opacity-80"
                style={{ backgroundColor: 'white', color: '#1a1a1a', borderColor: '#ccc' }}
              >
                Restart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomBuilder3D;