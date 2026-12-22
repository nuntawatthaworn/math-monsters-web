import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import loader from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasm from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import fallbackLoader from '@mediapipe/tasks-vision/vision_wasm_nosimd_internal.js?url';
import fallbackWasm from '@mediapipe/tasks-vision/vision_wasm_nosimd_internal.wasm?url';

export async function createHandDetector() {
  const simd = await FilesetResolver.isSimdSupported();
  const detector = await HandLandmarker.createFromOptions({
    wasmLoaderPath: simd ? loader : fallbackLoader,
    wasmBinaryPath: simd ? wasm : fallbackWasm,
  }, {
    baseOptions: { modelAssetPath: '/hand_landmarker.task' },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.65,
  });
  let lastFrame = -1;
  return {
    detect(video: HTMLVideoElement) {
      // A stalled camera must not confirm an answer from a frozen frame.
      if (video.currentTime === lastFrame) return null;
      lastFrame = video.currentTime;
      return detector.detectForVideo(video, performance.now()).landmarks;
    },
    close: () => detector.close(),
  };
}
