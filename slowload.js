function resolveCanvasDimensions(img, sourceImg) {
  const naturalWidth = sourceImg.naturalWidth;
  const naturalHeight = sourceImg.naturalHeight;
  const aspectRatio = naturalWidth / naturalHeight;

  const attrWidth = img.getAttribute("width");
  const attrHeight = img.getAttribute("height");

  const parsedWidth = attrWidth !== null && attrWidth.trim() !== "" ? Number(attrWidth) : NaN;
  const parsedHeight = attrHeight !== null && attrHeight.trim() !== "" ? Number(attrHeight) : NaN;

  const hasWidth = Number.isFinite(parsedWidth) && parsedWidth > 0;
  const hasHeight = Number.isFinite(parsedHeight) && parsedHeight > 0;

  if (hasWidth && hasHeight) {
    return {
      width: Math.round(parsedWidth),
      height: Math.round(parsedHeight),
    };
  }

  if (hasWidth) {
    const width = Math.round(parsedWidth);
    return {
      width,
      height: Math.round(width / aspectRatio),
    };
  }

  if (hasHeight) {
    const height = Math.round(parsedHeight);
    return {
      width: Math.round(height * aspectRatio),
      height,
    };
  }

  return {
    width: naturalWidth,
    height: naturalHeight,
  };
}

function drawPass(sourceImg, canvas, ctx, step, cutoff) {
  const visibleHeight = Math.floor(cutoff * canvas.height);
  const yScale = sourceImg.naturalHeight / canvas.height;

  for (let y = 0; y < visibleHeight; y += step) {
    const repeatHeight = Math.min(step, visibleHeight - y);
    const srcY = Math.min(sourceImg.naturalHeight - 1, Math.floor(y * yScale));
    const srcHeight = Math.max(
      1,
      Math.min(sourceImg.naturalHeight - srcY, Math.ceil(repeatHeight * yScale))
    );

    ctx.drawImage(
      sourceImg,
      0, srcY, sourceImg.naturalWidth, srcHeight,
      0, y, canvas.width, repeatHeight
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
    const nextCutoff = Math.min(1, +(cutoff + 0.01 * Math.max(step, 2)).toFixed(2));
    setTimeout(() => {
      animateCanvas(sourceImg, originalImg, canvas, ctx, step, nextCutoff);
    }, 50);
  }
}

document.querySelectorAll("img[slow]").forEach((img) => {
  const src = img.getAttribute("src");
  if (!src) return;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  img.style.display = "none";
  img.before(canvas);
  const sourceImg = new Image();
  sourceImg.crossOrigin = "Anonymous";
  sourceImg.onload = () => {
    const { width, height } = resolveCanvasDimensions(img, sourceImg);
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingEnabled = false;
    animateCanvas(sourceImg, img, canvas, ctx, 8, 0);
  };
  sourceImg.src = src;
});
