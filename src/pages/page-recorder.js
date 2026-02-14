import { CameraService } from '../services/camera.service.js';
import { MediapipeService } from '../services/mediapipe.service.js';
import { RecorderService } from '../services/recorder.service.js';

export const RecorderPage = async () => {
    const camera = new CameraService();
    const mediapipe = new MediapipeService();
    const recorder = new RecorderService();

    let contagemRegressiva = null;
    let label = '';
    let cameraAtiva = true;

    const container = document.createElement('div');
    container.className = 'recorder-page-container';
    container.innerHTML = `
        <div class="recorder-wrapper">
            <div class="capture-container">
                <video id="video-recorder" autoplay playsinline></video>
                <canvas id="canvas-recorder" width="640" height="480"></canvas>

                <!-- Overlay de Contagem -->
                <div id="countdown-overlay" class="countdown-overlay" style="display: none;"></div>

                <!-- Overlay de Gravando -->
                <div id="recording-overlay" class="recording-overlay" style="display: none;">
                    <span class="rec-dot"></span> GRAVANDO
                </div>
            </div>

            <div class="recorder-controls">
                <div class="input-group">
                    <input type="text" id="signal-label" placeholder="Nome do sinal (ex: CASA)" class="signal-input" />
                    <button id="btn-record" class="btn-record">
                        🎥 Gravar Sinal
                    </button>
                    <button id="btn-toggle-camera" class="btn btn-secondary ms-2">
                        Desligar Câmera
                    </button>
                </div>

                <!-- Barra de Progresso -->
                <div id="progress-container" class="progress-container" style="display: none;">
                    <div id="progress-bar" class="progress-bar" style="width: 0%;"></div>
                    <span id="progress-text" class="progress-text">0 / 45 frames</span>
                </div>

                <div id="status-info" class="status-info">
                    Pronto para gravar
                </div>
            </div>           
           
        </div>
    `;

    const video = container.querySelector('#video-recorder');
    const canvas = container.querySelector('#canvas-recorder');
    const countdownOverlay = container.querySelector('#countdown-overlay');
    const recordingOverlay = container.querySelector('#recording-overlay');
    const signalInput = container.querySelector('#signal-label');
    const btnRecord = container.querySelector('#btn-record');
    const btnToggleCamera = container.querySelector('#btn-toggle-camera');
    const progressContainer = container.querySelector('#progress-container');
    const progressBar = container.querySelector('#progress-bar');
    const progressText = container.querySelector('#progress-text');
    const statusInfo = container.querySelector('#status-info');

    const ctx = canvas.getContext('2d');

    const updateUI = () => {
        // Countdown
        if (contagemRegressiva !== null) {
            countdownOverlay.style.display = 'flex';
            countdownOverlay.textContent = contagemRegressiva;
        } else {
            countdownOverlay.style.display = 'none';
        }

        // Recording Overlay
        if (recorder.isRecording) {
            recordingOverlay.style.display = 'flex';
            progressContainer.style.display = 'block';
            statusInfo.style.display = 'none';
            btnRecord.disabled = true;
            signalInput.disabled = true;
        } else {
            recordingOverlay.style.display = 'none';
            progressContainer.style.display = 'none';
            statusInfo.style.display = 'block';
            btnRecord.disabled = (contagemRegressiva !== null);
            signalInput.disabled = false;
        }

        // Progress
        if (recorder.isRecording) {
            progressBar.style.width = `${recorder.progresso}%`;
            progressText.textContent = `${recorder.quantidadeFrames} / ${recorder.targetFrames} frames`;
        }
    };

    const onResults = (results) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (!results.multiHandLandmarks?.length) {
            drawCameraFrame(results);
            return;
        }

        const hand = results.multiHandLandmarks[0];

        // Save frames if recording
        if (recorder.isRecording) {
            const normHand = normalizarHand(hand);
            recorder.adicionarFrame(normHand);

            if (recorder.quantidadeFrames >= recorder.targetFrames) {
                pararGravacao();
            }
        }

        drawCameraFrame(results);
        updateUI();
    };

    const drawCameraFrame = (results) => {
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4],
            [0, 5], [5, 6], [6, 7], [7, 8],
            [0, 9], [9, 10], [10, 11], [11, 12],
            [0, 13], [13, 14], [14, 15], [15, 16],
            [0, 17], [17, 18], [18, 19], [19, 20]
        ];

        if (results.multiHandLandmarks) {
            results.multiHandLandmarks.forEach((hand, i) => {
                const handedness = results.multiHandedness?.[i]?.label || 'Unknown';
                const isRight = handedness === 'Left'; // Mirrored

                ctx.strokeStyle = isRight ? '#ff0000' : '#0000ff';
                ctx.lineWidth = 2;

                connections.forEach(([s, e]) => {
                    const p1 = hand[s];
                    const p2 = hand[e];
                    ctx.beginPath();
                    ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height);
                    ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height);
                    ctx.stroke();
                });

                hand.forEach((p) => {
                    ctx.beginPath();
                    ctx.arc(p.x * canvas.width, p.y * canvas.height, 4, 0, Math.PI * 2);
                    ctx.fillStyle = isRight ? '#00ff00' : '#00ffff';
                    ctx.fill();
                });
            });
        }
    };

    const normalizarHand = (hand) => {
        const base = hand[0];
        const scale = Math.hypot(hand[9].x - base.x, hand[9].y - base.y) || 1;
        return hand.map(p => ({
            x: (p.x - base.x) / scale,
            y: (p.y - base.y) / scale,
            z: ((p.z || 0) - (base.z || 0)) / scale,
        }));
    };

    const iniciarGravacao = () => {
        label = signalInput.value.trim();
        if (!label) {
            alert('Por favor, informe o nome do sinal antes de gravar.');
            return;
        }

        contagemRegressiva = 3;
        updateUI();

        const interval = setInterval(() => {
            contagemRegressiva--;
            if (contagemRegressiva === 0) {
                clearInterval(interval);
                contagemRegressiva = null;
                recorder.iniciarGravacao(label, 45);
                updateUI();
            } else {
                updateUI();
            }
        }, 1000);
    };

    const pararGravacao = () => {
        const sample = recorder.pararGravacao();
        if (sample) {
            recorder.exportarJSON(sample);
            statusInfo.textContent = `Último registro: ${sample.frames.length} frames (${sample.label})`;
        }
        updateUI();
    };

    const init = async () => {
        await camera.iniciar(video);
        mediapipe.iniciar(video, onResults);
        updateUI();
    };

    btnRecord.onclick = iniciarGravacao;

    btnToggleCamera.onclick = async () => {
        if (cameraAtiva) {
            mediapipe.parar();
            camera.parar(video);
            cameraAtiva = false;
            btnToggleCamera.textContent = 'Ligar Câmera';
            btnToggleCamera.className = 'btn btn-success ms-2';
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        } else {
            cameraAtiva = true;
            await camera.iniciar(video);
            mediapipe.iniciar(video, onResults);
            btnToggleCamera.textContent = 'Desligar Câmera';
            btnToggleCamera.className = 'btn btn-secondary ms-2';
        }
    };

    return {
        template: container,
        init: init,
        onDestroy: () => {
            mediapipe.parar();
            camera.parar(video);
        }
    };
};
