// Live ASCII Paper banner (from github.com/cYoren/asciipaper-engine).
// Runs the same GLSL and fluid wake as tools/wall.html in the profile repo,
// embedded in the "Também construo" section. Falls back to the recorded still
// when motion is reduced or WebGL is missing.
(() => {
  const frame = document.getElementById("ascii-frame");
  const canvas = document.getElementById("ascii-canvas");
  if (!frame || !canvas) return;

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !window.asciipaper || !window.FluidField || !window.texture) {
    frame.classList.add("is-static");
    return;
  }

  const CHARS = " .:+-=xICA$FY#@";
  const glsl = `
uniform sampler2D flow;
uniform float moving;
vec4 cell(vec2 uv){
  vec3 f=moving>0.5?(texture2D(flow,uv).rgb-vec3(0.5,0.5,0.0))*vec3(0.36,0.36,0.8):vec3(0.0);
  float time=u_time;
  float px=(uv.x-0.5-f.x)*u_aspect, py=uv.y-0.5-f.y;
  float qx=px+0.22*sin(py*5.2+time*0.17)+0.15*sin(px*2.4-py*3.1-time*0.1);
  float qy=py+0.19*sin(px*3.5+time*0.13);
  float radius=length(vec2(qx*0.8+0.18,qy*1.1));
  float folds=0.5+0.5*sin(radius*14.0-qx*2.8+sin(qy*5.0)*1.4-time*0.24);
  float cloud=0.5+0.5*sin(qx*3.6-qy*2.9+time*0.09);
  float light=clamp(folds*folds*(0.48+cloud*0.32)-0.075+f.z*0.75,0.0,1.0);
  float value=floor(light*255.0+0.5);
  float r=value<10.0?0.0:min(255.0,value*1.45), g=r*185.0/232.0;
  return vec4(r/255.0,g/255.0,0.0,floor(0.299*r+0.587*g)/255.0);
}`;

  let flow, flowBytes, elapsed = 0;
  let inView = true;
  let running = false;

  const upload = (scene) => scene.texture("flow", flow.columns, flow.rows, window.texture(flow, flowBytes));

  function start() {
    if (running) return;
    running = true;
    try {
      window.asciipaper.ascii({
        canvas,
        charset: CHARS,
        glsl,
        cell: window.innerWidth < 560 ? 6 : 8,
        aspect: 0.6,
        maxCells: 26000,
        background: "#060707",
        font: '"JetBrains Mono", ui-monospace, monospace',
        time: 4,
        period: 200 * Math.PI,
        resize(scene) {
          flow = new window.FluidField(Math.max(1, scene.width / Math.max(1, scene.height)), 2.2, true);
          flowBytes = new Uint8Array(flow.columns * flow.rows * 4);
          upload(scene);
        },
        update(scene, dt) {
          if (!inView || document.hidden) return;
          elapsed += dt;
          // Stir along a slow path so it drifts with nobody at the pointer.
          flow.move(0.5 + 0.33 * Math.sin(elapsed * 0.62), 0.5 + 0.27 * Math.sin(elapsed * 0.44 + 1.1), 1);
          flow.step(Math.min(0.05, dt));
          const moving = flow.active;
          if (moving) upload(scene);
          scene.uniforms.moving = moving ? 1 : 0;
        },
      });
      frame.classList.add("is-live");
    } catch (error) {
      running = false;
      frame.classList.remove("is-live");
      frame.classList.add("is-static");
    }
  }

  // Pointer and touch stir the field directly.
  const stir = (event) => {
    if (!flow) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    flow.move(x, y, 1.4);
  };
  canvas.addEventListener("pointermove", stir, { passive: true });
  canvas.addEventListener("pointerdown", stir, { passive: true });
  canvas.addEventListener("pointerleave", () => flow && flow.leave(), { passive: true });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        if (inView && flow) flow.leave();
      },
      { rootMargin: "80px 0px" }
    ).observe(frame);
  }

  // Wait briefly for the glyph font, then start when the frame approaches the viewport.
  const ready = document.fonts && document.fonts.load
    ? Promise.race([
        document.fonts.load('700 12px "JetBrains Mono"').catch(() => null),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ])
    : Promise.resolve();

  let launched = false;
  const launch = () => {
    if (launched) return;
    launched = true;
    ready.then(start);
  };

  if ("IntersectionObserver" in window) {
    const launcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          launcher.disconnect();
          launch();
        }
      },
      { rootMargin: "260px 0px" }
    );
    launcher.observe(frame);
  } else {
    launch();
  }
})();
