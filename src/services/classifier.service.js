// classifier.service.js
export class ClassifierService {
    constructor() {
        this.model = null; // tf.LayersModel
        this.tmModel = null;
        this.modelCache = new Map();
        this.labels = [];
        this.gestureModel = null;
        this.pronto = false;
        this.mode = 'similarity';
        this.nnModel = null;
        this.nnLabels = [];
        this.modelUrl = '';
    }

    setMode(mode) {
        this.mode = mode;
    }

    async precarregarModelos(models) {
        for (const m of models) {
            if (m.type === 'similarity' && !this.modelCache.has(m.path)) {
                try {
                    const response = await fetch(m.path);
                    const sample = await response.json();

                    sample._normalizedFrames = sample.frames.map(frame =>
                        this.flatten(this.normalizarHand(this.arrayToLandmarks(frame)))
                    );

                    this.modelCache.set(m.path, sample);
                    console.log(`📦 Cache preenchido: ${m.label}`);
                } catch (e) {
                    console.error(`Falha ao pre-carregar ${m.label}:`, e);
                }
            }
        }
    }

    // Helper to convert flat array back to {x,y,z} if needed for normalization
    arrayToLandmarks(arr) {
        if (typeof arr[0] === 'object') return arr; // Already objects
        const landmarks = [];
        for (let i = 0; i < arr.length; i += 3) {
            landmarks.push({ x: arr[i], y: arr[i + 1], z: arr[i + 2] || 0 });
        }
        return landmarks;
    }

    buscarMelhorMatch(frames) {
        let best = { path: '', score: 0 };

        this.modelCache.forEach((sample, path) => {
            const normalized = sample._normalizedFrames;
            const score = this.calcularSimilaridade(frames, normalized);
            if (score > best.score) {
                best = { path, score };
            }
        });

        return best.score > 0.8 ? best : null;
    }

    async carregar(url) {
        if (this.pronto && url === this.modelUrl) return;

        this.modelUrl = url;
        this.pronto = false;

        try {
            if (url.includes('tm-image') || url.includes('tm-models')) {
                const modelURL = url.endsWith('/') ? url + 'model.json' : url + '/model.json';
                const metadataURL = url.endsWith('/') ? url + 'metadata.json' : url + '/metadata.json';
                this.tmModel = await window.tmImage.load(modelURL, metadataURL);
                this.mode = 'tm-image';
                this.pronto = true;
                console.log('✅ Modelo TM-Image carregado');
            } else if (url.endsWith('model.json')) {
                this.nnModel = await window.tf.loadLayersModel(url);
                this.mode = 'nn';
                this.nnLabels = ['Gesto Detectado'];
                this.pronto = true;
                console.log('✅ Modelo Neural (TF.js) carregado');
            } else {
                const response = await fetch(url);
                this.gestureModel = await response.json();
                this.mode = 'similarity';
                this.pronto = true;
                console.log('✅ Modelo carregado:', this.gestureModel.label);
            }
        } catch (error) {
            console.error('❌ Erro ao carregar modelo:', error);
            this.pronto = false;
        }
    }

    classificar(framesOrCanvas) {
        if (!this.pronto) return null;

        if (this.mode === 'tm-image' && framesOrCanvas instanceof HTMLCanvasElement) {
            return this.preverTM(framesOrCanvas);
        }

        if (Array.isArray(framesOrCanvas)) {
            if (!framesOrCanvas.length) return null;

            if (this.mode === 'similarity' && this.gestureModel) {
                const modeloFrames = this.gestureModel.frames;
                if (!modeloFrames?.length) return null;

                if (!this.gestureModel._normalizedFrames) {
                    this.gestureModel._normalizedFrames = modeloFrames.map(frame =>
                        this.flatten(this.normalizarHand(this.arrayToLandmarks(frame)))
                    );
                }

                const score = this.calcularSimilaridade(framesOrCanvas, this.gestureModel._normalizedFrames);

                return {
                    label: this.gestureModel.label,
                    frames: score,
                };
            }

            if (this.mode === 'nn' && this.nnModel) {
                return this.preverNN(framesOrCanvas);
            }
        }

        return null;
    }

    async preverTM(canvas) {
        const predictions = await this.tmModel.predict(canvas);
        if (!predictions || !predictions.length) return null;

        let best = predictions[0];
        for (const p of predictions) {
            if (p.probability > best.probability) best = p;
        }
        return {
            label: best.className,
            frames: best.probability
        };
    }

    preverNN(frames) {
        try {
            const tf = window.tf;
            const input = tf.tensor3d([frames], [1, 15, 63]);
            const output = this.nnModel.predict(input);
            const data = output.dataSync();

            input.dispose();
            output.dispose();

            const index = data.indexOf(Math.max(...data));
            return {
                label: this.nnLabels[index] || 'Desconhecido',
                frames: data[index],
            };
        } catch (e) {
            console.error('Erro na predição NN:', e);
            return null;
        }
    }

    calcularSimilaridade(a, b) {
        const totalFrames = Math.min(a.length, b.length);
        if (totalFrames === 0) return 0;

        let somaDistanciaTotal = 0;
        let framesValidos = 0;

        for (let i = 0; i < totalFrames; i++) {
            const fa = a[i];
            const fb = b[i];

            if (!fa || !fb) continue;

            let frameDistSq = 0;
            for (let j = 0; j < 63; j++) {
                const diff = (fa[j] || 0) - (fb[j] || 0);
                frameDistSq += diff * diff;
            }

            somaDistanciaTotal += Math.sqrt(frameDistSq);
            framesValidos++;
        }

        if (framesValidos === 0) return 0;

        const mediaDistancia = somaDistanciaTotal / (framesValidos * 63);
        const score = 1 / (1 + mediaDistancia * 40);

        return Math.max(0, Math.min(1, score));
    }

    normalizarHand(hand) {
        const base = hand[0];
        const scale = Math.hypot(hand[9].x - base.x, hand[9].y - base.y) || 1;

        return hand.map((p) => ({
            x: (p.x - base.x) / scale,
            y: (p.y - base.y) / scale,
            z: ((p.z ?? 0) - (base.z ?? 0)) / scale,
        }));
    }

    flatten(hand) {
        return hand.flatMap((p) => [p.x, p.y, p.z ?? 0]);
    }
}
