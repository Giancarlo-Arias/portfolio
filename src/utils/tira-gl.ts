/** Prepara el lienzo decorativo; el DOM permanece visible hasta completar la carga. */
export function initTiraGL(root: HTMLElement): (() => void) | null {
  const movimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = root.querySelector<HTMLCanvasElement>("canvas.gl");
  const losetas = Array.from(root.querySelectorAll<HTMLElement>(".loseta"));
  if (movimiento.matches || !canvas || !losetas.length || losetas.length % 2 !== 0) return null;
  const imagenes: HTMLImageElement[] = [];
  const pantallas: (HTMLImageElement | null)[] = [];
  for (const loseta of losetas.slice(0, losetas.length / 2)) {
    const imagen = loseta.querySelector<HTMLImageElement>("img");
    if (!imagen) return null;
    imagenes.push(imagen);
    pantallas.push(loseta.querySelector<HTMLImageElement>(".pantalla img"));
  }
  let contexto: WebGLRenderingContext | null;
  try {
    contexto = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  } catch {
    return null;
  }
  if (!contexto) return null;
  const gl = contexto;

  let programa: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  const texturas: WebGLTexture[] = [];
  let redimension: ResizeObserver | null = null;
  let interseccion: IntersectionObserver | null = null;
  let cuadro = 0;
  let anterior: number | null = null;
  let desplazamiento = 0;
  let visible = false;
  let destruido = false;
  let ancho = 0;
  let alto = 0;
  let anchoLoseta = 0;
  let altoLoseta = 0;
  let paso = 0;
  let centroY = 0;
  let listo = false;

  const detener = () => {
    if (cuadro) cancelAnimationFrame(cuadro);
    cuadro = 0;
    anterior = null;
  };
  const limpiar = () => {
    if (destruido) return;
    destruido = true;
    detener();
    redimension?.disconnect();
    interseccion?.disconnect();
    movimiento.removeEventListener("change", alCambiarMovimiento);
    canvas.removeEventListener("webglcontextlost", alPerderContexto);
    texturas.forEach((textura) => gl.deleteTexture(textura));
    if (buffer) gl.deleteBuffer(buffer);
    if (programa) gl.deleteProgram(programa);
  };
  const fallar = () => {
    if (destruido) return;
    limpiar();
    root.dispatchEvent(new Event("tira-gl-error"));
  };
  const alPerderContexto = (evento: Event) => {
    evento.preventDefault();
    fallar();
  };
  const alCambiarMovimiento = () => {
    if (movimiento.matches) fallar();
  };
  const compilar = (tipo: number, fuente: string): WebGLShader => {
    const shader = gl.createShader(tipo);
    if (!shader) throw new Error("No se pudo crear el shader");
    gl.shaderSource(shader, fuente);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      throw new Error("No se pudo compilar el shader");
    }
    return shader;
  };

  try {
    const vertex = compilar(gl.VERTEX_SHADER, `
      attribute vec2 aPos;
      uniform vec2 uCanvas;
      uniform vec2 uTile;
      uniform float uStart;
      uniform float uOffset;
      uniform float uCenterY;
      varying vec2 vUv;
      varying float vCurva;
      void main() {
        float x = uStart + aPos.x * uTile.x - uOffset;
        float u = clamp((x - uCanvas.x * 0.5) / (uCanvas.x * 0.5), -1.0, 1.0);
        float curva = pow(abs(u), 3.0);
        float y = uCenterY + (aPos.y - 0.5) * uTile.y * (1.0 + 0.9 * curva) + 0.025 * uTile.y * u * u;
        gl_Position = vec4(x / uCanvas.x * 2.0 - 1.0, 1.0 - y / uCanvas.y * 2.0, 0.0, 1.0);
        vUv = aPos;
        vCurva = curva;
      }
    `);
    let fragment: WebGLShader;
    try {
      fragment = compilar(gl.FRAGMENT_SHADER, `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        uniform sampler2D uTexture;
        uniform vec2 uTile;
        varying vec2 vUv;
        varying float vCurva;
        void main() {
          vec2 uv = vUv;
          vec2 radio = 5.0 * vCurva / uTile;
          vec4 color = texture2D(uTexture, uv) * 0.2;
          color += texture2D(uTexture, uv + vec2(radio.x, 0.0)) * 0.2;
          color += texture2D(uTexture, uv - vec2(radio.x, 0.0)) * 0.2;
          color += texture2D(uTexture, uv + vec2(0.0, radio.y)) * 0.2;
          color += texture2D(uTexture, uv - vec2(0.0, radio.y)) * 0.2;
          gl_FragColor = color * (1.0 - 0.85 * vCurva);
        }
      `);
    } catch (error) {
      gl.deleteShader(vertex);
      throw error;
    }
    programa = gl.createProgram();
    if (!programa) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      throw new Error("No se pudo crear el programa");
    }
    gl.attachShader(programa, vertex);
    gl.attachShader(programa, fragment);
    gl.linkProgram(programa);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error("No se pudo enlazar el programa");
    gl.useProgram(programa);

    const vertices: number[] = [];
    const columnas = 48;
    const filas = 8;
    for (let y = 0; y < filas; y++) {
      for (let x = 0; x < columnas; x++) {
        const x0 = x / columnas, x1 = (x + 1) / columnas;
        const y0 = y / filas, y1 = (y + 1) / filas;
        vertices.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
      }
    }
    buffer = gl.createBuffer();
    if (!buffer) throw new Error("No se pudo crear la geometría");
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    const posicion = gl.getAttribLocation(programa, "aPos");
    gl.enableVertexAttribArray(posicion);
    gl.vertexAttribPointer(posicion, 2, gl.FLOAT, false, 0, 0);
    const uniformes = {
      canvas: gl.getUniformLocation(programa, "uCanvas"),
      tile: gl.getUniformLocation(programa, "uTile"),
      start: gl.getUniformLocation(programa, "uStart"),
      offset: gl.getUniformLocation(programa, "uOffset"),
      centerY: gl.getUniformLocation(programa, "uCenterY"),
      texture: gl.getUniformLocation(programa, "uTexture"),
    };
    gl.uniform1i(uniformes.texture, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);

    const medir = () => {
      const primera = losetas[0];
      ancho = root.clientWidth;
      anchoLoseta = primera.offsetWidth;
      altoLoseta = primera.offsetHeight;
      paso = losetas[1].offsetLeft - primera.offsetLeft;
      alto = altoLoseta * 2.2;
      centroY = primera.offsetTop + altoLoseta * 1.1;
      if (ancho <= 0 || alto <= 0 || paso <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(ancho * dpr);
      canvas.height = Math.round(alto * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      desplazamiento %= paso * imagenes.length;
    };
    const dibujar = () => {
      if (!listo || ancho <= 0 || alto <= 0 || paso <= 0) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniformes.canvas, ancho, alto);
      gl.uniform2f(uniformes.tile, anchoLoseta, altoLoseta);
      gl.uniform1f(uniformes.centerY, centroY);
      gl.uniform1f(uniformes.offset, desplazamiento);
      const primerIndice = Math.floor(desplazamiento / paso);
      const ultimoIndice = Math.ceil((desplazamiento + ancho) / paso);
      for (let indice = primerIndice; indice <= ultimoIndice; indice++) {
        const i = indice % imagenes.length;
        gl.uniform1f(uniformes.start, indice * paso);
        gl.bindTexture(gl.TEXTURE_2D, texturas[i]);
        gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 2);
      }
    };
    const animar = (instante: number) => {
      cuadro = 0;
      if (destruido || !visible) return;
      try {
        if (anterior !== null && paso > 0) desplazamiento = (desplazamiento + (instante - anterior) * 45 / 1000) % (paso * imagenes.length);
        anterior = instante;
        dibujar();
        cuadro = requestAnimationFrame(animar);
      } catch {
        fallar();
      }
    };
    const iniciar = () => {
      if (!destruido && listo && visible && !cuadro) cuadro = requestAnimationFrame(animar);
    };
    redimension = new ResizeObserver(medir);
    redimension.observe(root);
    redimension.observe(losetas[0]);
    interseccion = new IntersectionObserver((entradas) => {
      visible = entradas.some((entrada) => entrada.isIntersecting);
      if (visible) iniciar();
      else detener();
    });
    interseccion.observe(root);
    movimiento.addEventListener("change", alCambiarMovimiento);
    canvas.addEventListener("webglcontextlost", alPerderContexto);
    medir();

    void Promise.all([...imagenes, ...pantallas.filter((imagen): imagen is HTMLImageElement => imagen !== null)].map((imagen) => { imagen.loading = "eager"; return imagen.decode(); })).then(() => {
      if (destruido) return;
      imagenes.forEach((imagen, indice) => {
        const textura = gl.createTexture();
        if (!textura) throw new Error("No se pudo crear la textura");
        texturas.push(textura);
        gl.bindTexture(gl.TEXTURE_2D, textura);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        const pantalla = pantallas[indice];
        if (pantalla) {
          const lienzo = document.createElement("canvas");
          lienzo.width = imagen.naturalWidth;
          lienzo.height = imagen.naturalHeight;
          const ctx = lienzo.getContext("2d");
          if (!ctx) throw new Error("No se pudo preparar la captura");
          ctx.drawImage(imagen, 0, 0);
          const esJimny = indice === 1;
          const x = lienzo.width * (esJimny ? .212 : .193);
          const y = lienzo.height * (esJimny ? .193 : .181);
          const w = lienzo.width * (esJimny ? .575 : .613);
          const h = lienzo.height * (esJimny ? .657 : .502);
          ctx.drawImage(pantalla, 0, 0, pantalla.naturalWidth, Math.min(pantalla.naturalHeight, pantalla.naturalWidth * h / w), x, y, w, h);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lienzo);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
        }
        if (gl.getError() !== gl.NO_ERROR) throw new Error("No se pudo subir la textura");
      });
      listo = true;
      medir();
      if (ancho <= 0 || alto <= 0 || paso <= 0) throw new Error("La cinta no tiene dimensiones");
      dibujar();
      root.dispatchEvent(new Event("tira-gl-lista"));
      iniciar();
    }).catch(fallar);
    return limpiar;
  } catch {
    limpiar();
    return null;
  }
}
