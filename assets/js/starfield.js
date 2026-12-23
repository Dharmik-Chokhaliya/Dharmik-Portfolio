/* ============================================================
   Reactive starfield
   Slow ambient drift, short warp streaks on scroll.
   API: Starfield.create(canvas, { reducedMotion }) -> { setVelocity, destroy }
   ============================================================ */
(() => {
  "use strict";

  const TAU = Math.PI * 2;

  function create(canvas, options = {}) {
    const noop = { setVelocity() {}, destroy() {} };
    if (!canvas) return noop;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return noop;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const prefersStatic = Boolean(options.reducedMotion);
    let reduced = prefersStatic || motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let perspective = 600;
    let stars = [];
    let speed = 0;
    let targetSpeed = 0;
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let rafId = 0;
    let running = false;
    let lastTime = 0;
    let resizeTimer = 0;

    const palette = [
      { r: 242, g: 239, b: 230, weight: 0.78 },
      { r: 216, g: 255, b: 62, weight: 0.14 },
      { r: 132, g: 174, b: 255, weight: 0.08 }
    ];

    function random(min, max) {
      return min + Math.random() * (max - min);
    }

    function pickColour() {
      const roll = Math.random();
      let total = 0;
      for (let i = 0; i < palette.length; i += 1) {
        total += palette[i].weight;
        if (roll <= total) return palette[i];
      }
      return palette[0];
    }

    function makeStar(initial) {
      return {
        x: random(-1, 1),
        y: random(-1, 1),
        z: initial ? random(0.32, 1.38) : random(1.22, 1.42),
        size: random(0.7, 1.5),
        colour: pickColour()
      };
    }

    function makeStars(count) {
      const list = [];
      for (let i = 0; i < count; i += 1) list.push(makeStar(true));
      return list;
    }

    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      perspective = Math.min(width, height) * 0.9;
      const count = Math.min(
        520,
        Math.max(180, Math.round((width * height) / 3400))
      );
      stars = makeStars(count);
      speed = 0;
      targetSpeed = 0;

      if (reduced) drawStatic();
    }

    function drawStar(star, cx, cy, alphaScale) {
      const paint = star.colour;
      const depth = Math.max(0, Math.min(1, (1.42 - star.z) / 1.16));
      const alpha = Math.min(0.95, 0.16 + depth * 0.78) * alphaScale;
      const size = Math.max(0.45, 0.5 + depth * 2.15 * star.size);

      const scale = perspective / star.z;
      const x = cx + star.x * scale;
      const y = cy + star.y * scale;

      if (speed > 0.1 && !reduced) {
        const previousZ = Math.min(1.45, star.z + 0.02 + speed * 0.22);
        const previousScale = perspective / previousZ;
        const previousX = cx + star.x * previousScale;
        const previousY = cy + star.y * previousScale;

        ctx.strokeStyle =
          "rgba(" + paint.r + "," + paint.g + "," + paint.b + "," + alpha * 0.55 + ")";
        ctx.lineWidth = Math.max(0.55, size * 0.7);
        ctx.beginPath();
        ctx.moveTo(previousX, previousY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle =
          "rgba(" + paint.r + "," + paint.g + "," + paint.b + "," + alpha + ")";
        ctx.beginPath();
        ctx.arc(x, y, size, 0, TAU);
        ctx.fill();
      }

      return { x, y };
    }

    function drawStatic() {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2 + pointerX;
      const cy = height / 2 + pointerY;
      for (let i = 0; i < stars.length; i += 1) {
        drawStar(stars[i], cx, cy, 0.85);
      }
    }

    function frame(now) {
      if (!running) return;

      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      speed += (targetSpeed - speed) * 0.07;
      pointerX += (targetPointerX - pointerX) * 0.05;
      pointerY += (targetPointerY - pointerY) * 0.05;

      const cx = width / 2 + pointerX;
      const cy = height / 2 + pointerY;
      const margin = 90;
      const travel = delta * (0.012 + speed * 0.92);

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i += 1) {
        const star = stars[i];
        star.z -= travel;

        const scale = perspective / star.z;
        const x = cx + star.x * scale;
        const y = cy + star.y * scale;

        if (
          star.z <= 0.12 ||
          x < -margin ||
          x > width + margin ||
          y < -margin ||
          y > height + margin
        ) {
          stars[i] = makeStar(false);
          continue;
        }

        drawStar(star, cx, cy, 1);
      }

      rafId = requestAnimationFrame(frame);
    }

    function start() {
      if (running || reduced) return;
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function setVelocity(value) {
      if (reduced) return;
      const numeric = Number(value) || 0;
      targetSpeed = Math.min(1, Math.abs(numeric) / 42);
    }

    function onPointerMove(event) {
      if (event.pointerType === "touch" || reduced) return;
      targetPointerX = (event.clientX / width - 0.5) * 26;
      targetPointerY = (event.clientY / height - 0.5) * 18;
      if (!running && !reduced) start();
    }

    function onVisibilityChange() {
      if (document.hidden) {
        stop();
      } else if (reduced) {
        drawStatic();
      } else {
        start();
      }
    }

    function onResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        if (!reduced) {
          stop();
          start();
        }
      }, 120);
    }

    function onMotionChange() {
      reduced = prefersStatic || motionQuery.matches;
      if (reduced) {
        stop();
        speed = 0;
        targetSpeed = 0;
        drawStatic();
      } else {
        start();
      }
    }

    resize();
    if (reduced) {
      drawStatic();
    } else {
      start();
    }

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (motionQuery.addEventListener) {
      motionQuery.addEventListener("change", onMotionChange);
    } else if (motionQuery.addListener) {
      motionQuery.addListener(onMotionChange);
    }

    return {
      setVelocity,
      destroy() {
        stop();
        window.clearTimeout(resizeTimer);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        if (motionQuery.removeEventListener) {
          motionQuery.removeEventListener("change", onMotionChange);
        } else if (motionQuery.removeListener) {
          motionQuery.removeListener(onMotionChange);
        }
        ctx.clearRect(0, 0, width, height);
      }
    };
  }

  window.Starfield = { create };
})();
