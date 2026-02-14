import { MediapipeService } from '../services/mediapipe.service.js';
import { ClassifierService } from '../services/classifier.service.js';

export const TmCapturePage = async () => {
    const mediapipe = new MediapipeService();
    const classifier = new ClassifierService();

    let loading = true;
    let maoDetectada = false;
    let prediction = null;
    const modelPath = './assets/tm-models/';

    const container = document.createElement('div');
    container.className = 'capture-container';
    container.innerHTML = `
        <div class="header">
            <h1>Reconhecimento de Libras ( <a target="_blank" href="https://teachablemachine.withgoogle.com/">Teachable Machine</a> )</h1>
            <p>Teste de diferenciação: <strong>CASA</strong> vs <strong>PRÉDIO</strong></p>
        </div>

        <div class="video-wrapper">
            <video id="video-tm" autoplay playsinline muted></video>
            <canvas id="canvas-tm" width="640" height="480" style="display: none;"></canvas>

            <div id="loading-overlay" class="overlay loading-overlay">
                <div class="spinner"></div>
                <span>Carregando Modelo...</span>
            </div>

            <div id="prediction-badge" class="prediction-badge" style="display: none;">
                <span id="pred-label" class="label">-</span>
                <span id="pred-confidence" class="confidence">0%</span>
            </div>
        </div>

        <div class="controls-card">
            <div id="status-indicator" class="status-indicator">
                <div class="indicator-dot"></div>
                <span id="feedback-text">Iniciando câmera...</span>
            </div>

            <div id="instructions" class="instructions">
                <p>✋ Posicione sua mão em frente à câmera para iniciar o reconhecimento.</p>
            </div>
        </div>

        <a href="#home" class="back-link">Voltar ao Início</a>
    `;

    const video = container.querySelector('#video-tm');
    const canvas = container.querySelector('#canvas-tm');
    const loadingOverlay = container.querySelector('#loading-overlay');
    const predictionBadge = container.querySelector('#prediction-badge');
    const predLabel = container.querySelector('#pred-label');
    const predConfidence = container.querySelector('#pred-confidence');
    const statusIndicator = container.querySelector('#status-indicator');
    const feedbackText = container.querySelector('#feedback-text');
    const instructions = container.querySelector('#instructions');

    const ctx = canvas.getContext('2d');

    const updateUI = () => {
        if (loading) {
            loadingOverlay.style.display = 'flex';
        } else {
            loadingOverlay.style.display = 'none';
        }

        if (maoDetectada && prediction && prediction.frames > 0.85) {
            predictionBadge.style.display = 'flex';
            predictionBadge.classList.add('high-confidence');
            predLabel.textContent = prediction.label;
            predConfidence.textContent = `${Math.round(prediction.frames * 100)}%`;
            statusIndicator.classList.add('active');
            feedbackText.textContent = `Sinal detectado: ${prediction.label}`;
            instructions.innerHTML = '<p>✅ Ótimo! Mantenha a posição para confirmar.</p>';
        } else {
            predictionBadge.style.display = 'none';
            predictionBadge.classList.remove('high-confidence');
            statusIndicator.classList.remove('active');

            if (!maoDetectada) {
                feedbackText.textContent = 'Posicione sua mão na câmera...';
                instructions.innerHTML = '<p>✋ Posicione sua mão em frente à câmera para iniciar o reconhecimento.</p>';
            } else if (!prediction) {
                feedbackText.textContent = 'Analisando...';
                instructions.innerHTML = '<p>⚠️ Tente enquadrar bem as mãos e o tronco para melhor precisão.</p>';
            } else {
                feedbackText.textContent = 'Gesto incompleto ou baixa confiança';
                instructions.innerHTML = '<p>⚠️ Tente enquadrar bem as mãos e o tronco para melhor precisão.</p>';
            }
        }
    };

    const onResults = async (results) => {
        maoDetectada = !!(results.multiHandLandmarks && results.multiHandLandmarks.length > 0);

        if (maoDetectada) {
            // TM classification requires a canvas or video element
            // We use the canvas to capture the current frame
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const result = await classifier.classificar(canvas);
            if (result) {
                prediction = result;
            }
        } else {
            prediction = null;
        }

        updateUI();
    };

    const init = async () => {
        try {
            await classifier.carregar(modelPath);
            await navigator.mediaDevices.getUserMedia({ video: true })
                .then(stream => {
                    video.srcObject = stream;
                    return video.play();
                });

            mediapipe.iniciar(video, onResults);
            loading = false;
            updateUI();
        } catch (error) {
            console.error('Erro na inicialização:', error);
            loading = false;
            feedbackText.textContent = 'Erro ao carregar modelo ou câmera';
            updateUI();
        }
    };

    return {
        template: container,
        init: init,
        onDestroy: () => {
            mediapipe.parar();
            const stream = video.srcObject;
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        }
    };
};
