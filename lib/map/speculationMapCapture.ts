type MapCapture = {
  getCanvas: () => HTMLCanvasElement | null;
};

let capture: MapCapture | null = null;

export function registerSpeculationMapCapture(next: MapCapture | null): void {
  capture = next;
}

export function captureSpeculationMapPng(): string | null {
  const canvas = capture?.getCanvas();
  if (!canvas) return null;
  try {
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}