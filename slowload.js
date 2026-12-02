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

function setImgFromCanvasBlob(img, canvas, previousBlobUrl) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        if (previousBlobUrl) URL.revokeObjectURL(previousBlobUrl);
        resolve(null);
        return;
      }

      const nextBlobUrl = URL.createObjectURL(blob);
      img.onload = () => {
        if (previousBlobUrl) URL.revokeObjectURL(previousBlobUrl);
        resolve(nextBlobUrl);
      };
      img.onerror = () => {
        if (previousBlobUrl) URL.revokeObjectURL(previousBlobUrl);
        resolve(null);
      };
      img.src = nextBlobUrl;
    });
  });
}

async function finishSwap(originalImg, sourceImg, previousBlobUrl) {
  originalImg.src = sourceImg.src;

  if (typeof originalImg.decode === "function") {
    try {
      await originalImg.decode();
    } catch (_) {
    }
  }

  if (previousBlobUrl) {
    URL.revokeObjectURL(previousBlobUrl);
  }
}

async function animateCanvas(sourceImg, originalImg, canvas, ctx, step, cutoff, activeBlobUrl = null) {
  drawPass(sourceImg, canvas, ctx, step, cutoff);
  const nextBlobUrl = await setImgFromCanvasBlob(originalImg, canvas, activeBlobUrl);

  if (cutoff >= 1) {
    if (step / 2 < 1) {
      setTimeout(() => {
        finishSwap(originalImg, sourceImg, nextBlobUrl);
      }, 50);
    } else {
      setTimeout(() => {
        animateCanvas(sourceImg, originalImg, canvas, ctx, step / 2, 0, nextBlobUrl);
      }, 50);
    }
  } else {
    const nextCutoff = Math.min(1, +(cutoff + 0.01 * Math.max(step, 2)).toFixed(2));
    setTimeout(() => {
      animateCanvas(sourceImg, originalImg, canvas, ctx, step, nextCutoff, nextBlobUrl);
    }, 50);
  }
}

document.querySelectorAll("img[slow]").forEach((img) => {
  const src = img.getAttribute("src");
  if (!src) return;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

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
