const palettes = {
  gym:      { horizon: 0xa7c4cd, sky: 0x3d6987, key: 0xffedcf, fill: 0xb8e4ff, ground: 0xa58269, exposure: 1.08 },
  arena:    { horizon: 0x1a3155, sky: 0x080e28, key: 0xc3ddff, fill: 0xad8fff, ground: 0x574d81, exposure: 1.15 },
  course:   { horizon: 0x829c91, sky: 0x385d6a, key: 0xffedcf, fill: 0xc3fff0, ground: 0x778076, exposure: 1.05 },
  range:    { horizon: 0xac719e, sky: 0x243169, key: 0xffd1b7, fill: 0xb1aeff, ground: 0x66517b, exposure: 1.08 },
  stairs:   { horizon: 0x4a698b, sky: 0x131e39, key: 0xceecff, fill: 0xffae8b, ground: 0x4c566e, exposure: 1.08 },
  foundry:  { horizon: 0x4a2849, sky: 0x140e23, key: 0xffdaba, fill: 0xbda0ff, ground: 0x6e3c3c, exposure: 1.12 },
  triangle: { horizon: 0x4e6982, sky: 0x1b2a49, key: 0xe5f2ff, fill: 0xaacaff, ground: 0x536477, exposure: 1.05 },
  square:   { horizon: 0x4e6982, sky: 0x1b2a49, key: 0xe5f2ff, fill: 0xaacaff, ground: 0x536477, exposure: 1.05 },
};

export function createCourtArt(THREE, renderer, scene, key, hemisphere) {
  const neutralFill = new THREE.Color(0xebf5ff);
  const rim = new THREE.DirectionalLight(0xb8e4ff, .65);
  rim.position.set(14, 10, -17);
  scene.add(rim);
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: {
      horizon: { value: new THREE.Color() },
      zenith: { value: new THREE.Color() },
    },
    vertexShader: `
      varying vec3 worldPosition;
      void main() {
        worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 worldPosition;
      uniform vec3 horizon;
      uniform vec3 zenith;
      void main() {
        vec3 ray = normalize(worldPosition - cameraPosition);
        vec3 sky = mix(horizon, zenith, smoothstep(-0.16, 0.8, ray.y));
        sky = mix(sky, zenith, smoothstep(0.02, 1.0, -ray.y) * 0.86);
        float dusk = pow(max(0.0, dot(ray, normalize(vec3(-0.65, 0.12, -0.74)))), 7.0);
        gl_FragColor = vec4(sky + dusk * horizon * 0.32, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(83, 24, 12), skyMaterial);
  sky.renderOrder = -100;
  scene.add(sky);

  function light(stage) {
    const palette = palettes[stage];
    skyMaterial.uniforms.horizon.value.set(palette.horizon);
    skyMaterial.uniforms.zenith.value.set(palette.sky);
    scene.fog.color.set(palette.horizon);
    renderer.setClearColor(palette.horizon);
    renderer.toneMappingExposure = palette.exposure;
    key.color.set(palette.key);
    rim.color.set(palette.fill);
    hemisphere.color.set(palette.fill).lerp(neutralFill, .38);
    hemisphere.intensity = stage === 'arena' || stage === 'range' ? 1.8 : 1.55;
    hemisphere.groundColor.set(palette.ground);
  }

  const texture = (width, height, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  };
  const repeat = (map, x, y) => {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(x, y);
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return map;
  };

  // Keep the same grain each time a court loads and avoid touching gameplay randomness.
  let seed = 7141;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const parquet = repeat(texture(512, 512, (ctx, width, height) => {
    for (let row = 0; row < 16; row++) {
      const y = row * 32, tone = 203 + Math.floor(random() * 45);
      ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
      ctx.fillRect(0, y, width, 32);
      ctx.fillStyle = '#17100a40';
      ctx.fillRect(0, y + 31, width, 1);
      for (let x = (row * 71) % 256; x < width; x += 256) ctx.fillRect(x, y, 2, 32);
    }
    for (let n = 0; n < 2200; n++) {
      ctx.fillStyle = n % 2 ? '#301e0f13' : '#fff2c319';
      ctx.fillRect(random() * width, random() * height, 4 + random() * 90, .8);
    }
  }), 3, 3);
  const rubber = repeat(texture(256, 256, (ctx, width, height) => {
    ctx.fillStyle = '#e7e7e7';
    ctx.fillRect(0, 0, width, height);
    for (let n = 0; n < 2800; n++) {
      ctx.fillStyle = n % 2 ? '#16232c35' : '#ffffff52';
      ctx.fillRect(random() * width, random() * height, 1.5, 1.5);
    }
  }), 5, 5);
  const panels = repeat(texture(256, 256, (ctx, width, height) => {
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#2e3d514f';
    ctx.strokeRect(1.5, 1.5, width - 3, height - 3);
    ctx.strokeStyle = '#fff5';
    ctx.strokeRect(4, 4, width - 8, height - 8);
    for (const x of [12, 244]) for (const y of [12, 244]) {
      ctx.fillStyle = '#46556b85';
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }), 8, 10);
  const ball = texture(512, 256, (ctx, width, height) => {
    ctx.fillStyle = '#ffd464';
    ctx.fillRect(0, 0, width, height);
    for (let n = 0; n < 2100; n++) {
      ctx.fillStyle = n % 2 ? '#68270f35' : '#ffffff55';
      ctx.fillRect(random() * width, random() * height, 2, 2);
    }
    ctx.strokeStyle = '#56241b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    for (let i = 0; i < 4; i++) {
      const x = i * width / 4;
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 27, 64, x - 27, 192, x, height);
    }
    ctx.stroke();
    ctx.fillStyle = '#fff2bb';
    ctx.fillRect(0, 138, width, 6);
  });
  const glow = texture(128, 128, (ctx, width, height) => {
    const radius = width / 2;
    const gradient = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(.22, '#fffd');
    gradient.addColorStop(.58, '#fff5');
    gradient.addColorStop(1, '#fff0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  });
  light('gym');
  return { light, parquet, rubber, panels, ball, glow };
}
