function drawPass(sourceImg, canvas, ctx, step, cutoff) {
  const visibleHeight = Math.floor(cutoff * canvas.height);

  for (let y = 0; y < visibleHeight; y += step) {
    const repeatHeight = Math.min(step, visibleHeight - y);
    ctx.drawImage(
      sourceImg,
      0, y, sourceImg.naturalWidth, 1,
      0, y, sourceImg.naturalWidth, repeatHeight
    );
  }
}

function createImageController(originalImg, sourceImg) {
  const canvas = document.createElement("canvas");
  canvas.width = sourceImg.naturalWidth;
  canvas.height = sourceImg.naturalHeight;

  const ctx = canvas.getContext("2d", { willReadFrequently: false });
  ctx.imageSmoothingEnabled = false;

  let activeUrl = null;
  let destroyed = false;

  function setImgSrc(nextUrl) {
    return new Promise((resolve) => {
      if (destroyed) return resolve(false);

      const onLoad = () => {
        cleanup();
        resolve(true);
      };
      const onError = () => {
        cleanup();
        resolve(false);
      };
      const cleanup = () => {
        originalImg.removeEventListener("load", onLoad);
        originalImg.removeEventListener("error", onError);
      };

      originalImg.addEventListener("load", onLoad, { once: true });
      originalImg.addEventListener("error", onError, { once: true });
      originalImg.src = nextUrl;
    });
  }

  async function renderFrame(step, cutoff) {
    if (destroyed) return;

    drawPass(sourceImg, canvas, ctx, step, cutoff);

    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, "image/png");
    });

    if (!blob || destroyed) return;

    const nextUrl = URL.createObjectURL(blob);
    const loaded = await setImgSrc(nextUrl);

    // Revoke the previous URL only after the new frame has loaded,
    // or revoke nextUrl immediately if loading failed.
    if (loaded) {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      activeUrl = nextUrl;
    } else {
      URL.revokeObjectURL(nextUrl);
    }
  }

  async function finish() {
    if (destroyed) return;
    destroyed = true;

    await setImgSrc(sourceImg.src);

    if (activeUrl) {
      URL.revokeObjectURL(activeUrl);
      activeUrl = null;
    }

    // Release canvas backing store memory
    canvas.width = 0;
    canvas.height = 0;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;

    if (activeUrl) {
      URL.revokeObjectURL(activeUrl);
      activeUrl = null;
    }

    canvas.width = 0;
    canvas.height = 0;
  }

  return { renderFrame, finish, destroy };
}

function runAnimation(controller, step, cutoff) {
  controller.renderFrame(step, cutoff).then(() => {
    if (cutoff >= 1) {
      if (step / 2 < 1) {
        setTimeout(() => {
          controller.finish();
        }, 50);
      } else {
        setTimeout(() => {
          runAnimation(controller, step / 2, 0);
        }, 50);
      }
    } else {
      const nextCutoff = Math.min(1, +(cutoff + 0.01 * Math.max(step, 2)).toFixed(2));
      setTimeout(() => {
        runAnimation(controller, step, nextCutoff);
      }, 50);
    }
  });
}

document.querySelectorAll("img[slow]").forEach((img) => {
  const src = img.getAttribute("src");
  if (!src) return;

  const sourceImg = new Image();
  sourceImg.crossOrigin = "Anonymous";

  sourceImg.onload = () => {
    const controller = createImageController(img, sourceImg);
    window.addEventListener("pagehide", controller.destroy, { once: true });
    runAnimation(controller, 8, 0);
  };

  sourceImg.src = src;
});
