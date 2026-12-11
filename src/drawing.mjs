const lastPoints = new WeakMap();

export function drawingCanvas(drawable = false) {
  return `<canvas class="drawing-board" width="640" height="400" data-drawing ${drawable ? 'data-drawable' : ''} role="img" aria-label="${drawable ? 'Parmağınla çizebileceğin alan' : 'Çizerin canlı çizimi'}"></canvas>`;
}

export function paintInk(canvas, ink) {
  if (!canvas) return;
  const context = canvas.getContext('2d');
  if (ink === null) {
    lastPoints.delete(canvas);
    context.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  context.lineWidth = 5;
  context.lineJoin = context.lineCap = 'round';
  context.strokeStyle = context.fillStyle = getComputedStyle(canvas).getPropertyValue('--drawing-ink').trim() || '#29533e';
  let previous = lastPoints.get(canvas);
  for (const [rawX, rawY, start] of ink) {
    const x = rawX * canvas.width / 1000;
    const y = rawY * canvas.height / 1000;
    context.beginPath();
    if (previous && !start) {
      context.moveTo(...previous);
      context.lineTo(x, y);
      context.stroke();
    } else {
      context.arc(x, y, context.lineWidth / 2, 0, 2 * Math.PI);
      context.fill();
    }
    previous = [x, y];
  }
  if (previous) lastPoints.set(canvas, previous);
}

export function bindDrawing(canvas, transmit) {
  if (!canvas?.hasAttribute('data-drawable')) return;
  let pointer = null;
  let queue = [];
  let timer;

  function mark(event, start) {
    const bounds = canvas.getBoundingClientRect();
    const map = (value, offset, length) => Math.round(1000 * Math.min(1, Math.max(0, (value - offset) / length)));
    const point = [map(event.clientX, bounds.left, bounds.width), map(event.clientY, bounds.top, bounds.height), Number(start)];
    if (queue.length < 40) queue.push(point);
    if (timer) return;
    timer = setTimeout(() => {
      timer = undefined;
      if (canvas.isConnected && queue.length) transmit(queue);
      queue = [];
    }, 35);
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    mark(event, true);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer === event.pointerId) mark(event, false);
  });
  canvas.addEventListener('pointerup', event => {
    if (pointer !== event.pointerId) return;
    mark(event, false);
    pointer = null;
  });
  const cancel = event => { if (pointer === event.pointerId) pointer = null; };
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('lostpointercapture', cancel);
  return () => {
    queue = [];
    clearTimeout(timer);
    timer = undefined;
    transmit(null);
  };
}
