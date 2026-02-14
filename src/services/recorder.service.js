export class RecorderService {
    constructor() {
        this.recording = false;
        this.frames = [];
        this.label = '';
        this.targetFrames = 45; // Default: 1.5 seconds at 30fps
    }

    iniciarGravacao(label, targetFrames = 45) {
        this.frames = [];
        this.label = label;
        this.recording = true;
        this.targetFrames = targetFrames;
        console.log(`🔴 Gravação iniciada: ${label} (${targetFrames} frames)`);
    }

    pararGravacao() {
        if (!this.recording) return null;
        this.recording = false;

        if (this.frames.length === 0) {
            console.warn('⚠️ Nenhuma frame capturada.');
            return null;
        }

        const sample = {
            label: this.label,
            frames: this.frames,
            timestamp: Date.now(),
        };

        console.log(`✅ Gravação finalizada: ${this.label} (${this.frames.length} frames)`);
        return sample;
    }

    adicionarFrame(landmarks) {
        if (!this.recording) return;

        if (this.frames.length >= this.targetFrames) {
            return;
        }

        // Clone to avoid reference issues
        const clone = landmarks.map((p) => ({
            x: Number(p.x) || 0,
            y: Number(p.y) || 0,
            z: Number(p.z) || 0
        }));
        this.frames.push(clone);
    }

    get isRecording() {
        return this.recording;
    }

    get progresso() {
        return (this.frames.length / this.targetFrames) * 100;
    }

    get quantidadeFrames() {
        return this.frames.length;
    }

    exportarJSON(sample) {
        const blob = new Blob([JSON.stringify(sample, null, 2)], {
            type: 'application/json',
        });

        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `libras_${sample.label}_${sample.timestamp}.json`;
        a.click();

        URL.revokeObjectURL(url);
    }
}
