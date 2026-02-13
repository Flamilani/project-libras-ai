export class MediapipeService {
    constructor() {
        this.hands = null;
        this.camera = null;
    }

    iniciar(video, callback) {
        this.parar();

        // Expects MediaPipe Hands and Camera to be available globally via CDN in index.html
        if (typeof window.Hands === 'undefined') {
            console.error('MediaPipe Hands not loaded. Check index.html CDN scripts.');
            return;
        }

        this.hands = new window.Hands({
            locateFile: (file) =>
                `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });

        this.hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 0,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
        });

        this.hands.onResults(callback);

        this.camera = new window.Camera(video, {
            onFrame: async () => {
                if (this.hands) {
                    await this.hands.send({ image: video });
                }
            },
            width: 640,
            height: 480,
        });

        this.camera.start();
    }

    parar() {
        if (this.camera) {
            this.camera.stop();
            this.camera = null;
        }

        if (this.hands) {
            this.hands.close();
            this.hands = null;
        }
    }
}
