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

async function finishSwap(originalImg, sourceImg, canvas) {
  originalImg.src = sourceImg.src;

  if (typeof originalImg.decode === "function") {
    try {
      await originalImg.decode();
    } catch (_) {
    }
  }

  requestAnimationFrame(() => {
    originalImg.style.display = "";
    canvas.remove();
  });
}

function animateCanvas(sourceImg, originalImg, canvas, ctx, step, cutoff) {
  drawPass(sourceImg, canvas, ctx, step, cutoff);

  if (cutoff >= 1) {
    if (step / 2 < 1) {
      setTimeout(() => {
        finishSwap(originalImg, sourceImg, canvas);
      }, 50);
    } else {
      setTimeout(() => {
        animateCanvas(sourceImg, originalImg, canvas, ctx, step / 2, 0);
      }, 50);
    }
  } else {
    const nextCutoff = Math.min(1, +(cutoff + 0.01*Math.max(step,2)).toFixed(2));
    setTimeout(() => {
      animateCanvas(sourceImg, originalImg, canvas, ctx, step, nextCutoff);
    }, 50);
  }
}

document.querySelectorAll("img[slow]").forEach((img) => {
  const src = img.getAttribute("loadsrc");
  if (!src) return;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  img.style.display = "none";
  img.before(canvas);
  const sourceImg = new Image();
  sourceImg.crossOrigin = "Anonymous";
  sourceImg.onload = () => {
    canvas.width = sourceImg.naturalWidth;
    canvas.height = sourceImg.naturalHeight;
    ctx.imageSmoothingEnabled = false;
    animateCanvas(sourceImg, img, canvas, ctx, 8, 0);
  };
  sourceImg.src = src;
});
