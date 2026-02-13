import { CameraService } from '../services/camera.service.js';
import { MediapipeService } from '../services/mediapipe.service.js';
import { ClassifierService } from '../services/classifier.service.js';
import { XaiExplanationService } from '../services/xai-explanation.service.js';
import { PredictStateService } from '../services/prediction-state.service.js';

export const ReconhecerSinalPage = async () => {
    const camera = new CameraService();
    const mediapipe = new MediapipeService();
    const classifier = new ClassifierService();
    const xaiExplanation = new XaiExplanationService();
    const state = new PredictStateService();

    let cameraAtiva = true;
    let prediction = null;
    let xaiResult = null;
    let frameBuffer = [];
    let importancias = [];
    let selectedModelPath = '';
    let metodoReconhecimento = 'similarity';
    let autoSwitchEnabled = true;

    const availableModels = [
        { label: 'Casa', path: './assets/model/libras_casa_1769375107387.json', type: 'similarity' },
        { label: 'Letra A', path: './assets/model/libras_letra_a_1769374565917.json', type: 'similarity' },
        { label: 'Letra B', path: './assets/model/libras_letra_b_1769374849682.json', type: 'similarity' },
        { label: 'Obrigado', path: './assets/model/libras_obrigado.json', type: 'similarity' },
        { label: 'Avião', path: './assets/model/libras_aviao_1770777361626.json', type: 'similarity' },
        { label: 'Letra C', path: './assets/model/libras_letra_c_1770778382357.json', type: 'similarity' },
        { label: 'Rede Neural (TF)', path: './assets/model/model.json', type: 'nn' },
        { label: 'Teachable Machine (Img)', path: './assets/model/tm-image/', type: 'tm-image' }
    ];

    selectedModelPath = availableModels[2].path;

    const container = document.createElement('div');
    container.className = 'container mt-4 mb-5';
    container.innerHTML = `
        <div class="row">
            <div class="col-md-8">
                <div class="capture-container position-relative bg-dark rounded overflow-hidden" style="min-height: 480px;">
                    <video id="video" autoplay playsinline style="width: 100%; height: auto; display: block;"></video>
                    <canvas id="canvas" width="640" height="480" class="position-absolute top-0 start-0 w-100 h-100"></canvas>
                </div>
            </div>
            
            <div class="col-md-4">
                <div class="controls p-3 border border-secondary rounded bg-dark-custom mb-3">
                    <button id="btn-toggle" class="btn btn-primary w-100 mb-3">
                        Desligar Câmera
                    </button>

                    <div class="status mb-3">
                        Status: <span id="status-badge" class="badge bg-success">Ativa</span>
                    </div>

                    <div class="model-selection">
                        <label for="model-select" class="form-label">Modelo:</label>
                        <select id="model-select" class="form-select mb-2">
                            ${availableModels.map(m => `<option value="${m.path}" ${m.path === selectedModelPath ? 'selected' : ''}>${m.label}</option>`).join('')}
                        </select>
                        <div class="d-flex align-items-center gap-2 mb-3">
                            <span id="mode-badge" class="badge bg-info text-dark">Similaridade</span>
                            <div class="form-check form-switch ms-auto">
                                <input class="form-check-input" type="checkbox" id="auto-switch" checked>
                                <label class="form-check-label" for="auto-switch">Troca Auto.</label>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="feedback-area">
                    <div class="alert alert-warning" id="model-alert" style="display: none;">
                        ⚠️ Modelo ainda não treinado
                    </div>

                    <div id="prediction-feedback" class="p-3 border border-secondary rounded bg-dark-custom" style="display: none;">
                        <div class="d-flex align-items-center gap-2 mb-2">
                            <div id="feedback-dot" class="rounded-circle" style="width: 12px; height: 12px; background: #ccc;"></div>
                            <strong id="feedback-text">Sinal incorreto</strong>
                        </div>
                        
                        <div class="details small text-muted">
                            <div id="pred-label">Sinal: -</div>
                            <div id="pred-acc">Acurácia: 0%</div>
                            <div id="xai-conf" style="display: none;">Confiança: 0%</div>
                            <ul id="xai-explanations" class="mt-2 mb-0 list-unstyled"></ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // DOM Elements
    const video = container.querySelector('#video');
    const canvas = container.querySelector('#canvas');
    const btnToggle = container.querySelector('#btn-toggle');
    const statusBadge = container.querySelector('#status-badge');
    const modelSelect = container.querySelector('#model-select');
    const modeBadge = container.querySelector('#mode-badge');
    const autoSwitch = container.querySelector('#auto-switch');
    const modelAlert = container.querySelector('#model-alert');
    const predictionFeedback = container.querySelector('#prediction-feedback');
    const feedbackDot = container.querySelector('#feedback-dot');
    const feedbackText = container.querySelector('#feedback-text');
    const predLabel = container.querySelector('#pred-label');
    const predAcc = container.querySelector('#pred-acc');
    const xaiConf = container.querySelector('#xai-conf');
    const xaiExplanations = container.querySelector('#xai-explanations');

    const ctx = canvas.getContext('2d');

    // Init logic
    const init = async () => {
        await classifier.carregar(selectedModelPath);
        classifier.precarregarModelos(availableModels);

        await camera.iniciar(video);
        mediapipe.iniciar(video, onResults);
    };

    const onResults = async (results) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (metodoReconhecimento === 'tm-image') {
            const pred = await classifier.classificar(canvas);
            if (pred) {
                updateUI(pred);
            }
        }

        if (!results.multiHandLandmarks?.length) {
            predictionFeedback.style.display = 'none';
            return;
        }

        const hand = results.multiHandLandmarks[0];
        if (!hand || hand.length !== 21) return;

        const normHand = normalizarHand(hand);
        const features = extrairFeatures(normHand);

        if (features.length === 63) {
            frameBuffer.push(features);
        }

        // Auto switch logic
        if (autoSwitchEnabled && metodoReconhecimento === 'similarity') {
            const area = calcularAreaMao(hand);
            if (area > 0.15 && frameBuffer.length >= 5) {
                const match = classifier.buscarMelhorMatch(frameBuffer);
                if (match && match.path !== selectedModelPath) {
                    console.log('🔄 Auto-switching to:', match.path);
                    selectedModelPath = match.path;
                    modelSelect.value = selectedModelPath;
                    updateModelType();
                    await classifier.carregar(selectedModelPath);
                }
            }
        }

        if (frameBuffer.length === 15) {
            const pred = classifier.classificar(frameBuffer);
            if (pred) {
                const media = frameBuffer.reduce(
                    (acc, cur) => acc.map((v, i) => v + cur[i]),
                    new Array(63).fill(0)
                );
                const avgFeatures = media.map(v => v / frameBuffer.length);
                importancias = xaiExplanation.calcularImportancia(avgFeatures);

                const xaiRes = xaiExplanation.analisar(hand, pred.label);
                const confiancaFinal = pred.frames * 0.7 + xaiRes.confianca * 0.3;

                xaiResult = {
                    ...xaiRes,
                    sinalDetectado: pred.label,
                    confianca: confiancaFinal,
                    correto: confiancaFinal > 0.8 && xaiRes.explicacoes.length === 0,
                };

                updateUI(pred, xaiResult);
            }
            frameBuffer = [];
        }

        // Drawing code
        drawHand(results);
    };

    const updateUI = (pred, xaiRes) => {
        prediction = pred;
        predictionFeedback.style.display = 'block';

        // feedback dot and text
        if (pred.frames >= 0.8) {
            feedbackDot.style.backgroundColor = '#198754';
            feedbackText.textContent = 'Sinal correto';
        } else if (pred.frames >= 0.6) {
            feedbackDot.style.backgroundColor = '#ffc107';
            feedbackText.textContent = 'Baixa confiança';
        } else {
            feedbackDot.style.backgroundColor = '#dc3545';
            feedbackText.textContent = 'Sinal incorreto';
        }

        predLabel.textContent = `Sinal: ${pred.label}`;
        predAcc.textContent = `Acurácia: ${(pred.frames * 100).toFixed(1)}%`;

        if (xaiRes) {
            xaiConf.style.display = 'block';
            xaiConf.textContent = `Confiança: ${(xaiRes.confianca * 100).toFixed(1)}%`;

            xaiExplanations.innerHTML = xaiRes.explicacoes.map(e =>
                `<li class="mb-1 text-danger">👉 ${e.parte}: ${e.comoCorrigir}</li>`
            ).join('');
        } else {
            xaiConf.style.display = 'none';
            xaiExplanations.innerHTML = '';
        }
    };

    const drawHand = (results) => {
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4],
            [0, 5], [5, 6], [6, 7], [7, 8],
            [0, 9], [9, 10], [10, 11], [11, 12],
            [0, 13], [13, 14], [14, 15], [15, 16],
            [0, 17], [17, 18], [18, 19], [19, 20]
        ];

        results.multiHandLandmarks.forEach((hand, i) => {
            const handedness = results.multiHandedness?.[i]?.label || 'Unknown';
            const isRight = handedness === 'Left'; // Camera mirrored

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

            hand.forEach((p, idx) => {
                ctx.beginPath();
                ctx.arc(p.x * canvas.width, p.y * canvas.height, 5, 0, Math.PI * 2);
                ctx.fillStyle = isRight ? '#00ff00' : '#00ffff';
                ctx.fill();

                // Draw XAI points
                if (importancias[idx * 3] > 0.02) {
                    const imp = importancias[idx * 3];
                    ctx.beginPath();
                    ctx.arc(p.x * canvas.width, p.y * canvas.height, 6 + imp * 20, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(255,0,0,${imp})`;
                    ctx.fill();
                }
            });
        });
    };

    const updateModelType = () => {
        const selectedModel = availableModels.find(m => m.path === selectedModelPath);
        if (selectedModel) {
            metodoReconhecimento = selectedModel.type;
            classifier.setMode(metodoReconhecimento);

            modeBadge.textContent = metodoReconhecimento === 'nn' ? 'Rede Neural' :
                metodoReconhecimento === 'tm-image' ? 'Teachable Machine' : 'Similaridade';
        }
    };

    // Events
    btnToggle.onclick = async () => {
        if (cameraAtiva) {
            mediapipe.parar();
            camera.parar(video);
            cameraAtiva = false;
            btnToggle.textContent = 'Ligar Câmera';
            btnToggle.className = 'btn btn-success w-100 mb-3';
            statusBadge.textContent = 'Desligada';
            statusBadge.className = 'badge bg-danger';
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        } else {
            cameraAtiva = true;
            await camera.iniciar(video);
            mediapipe.iniciar(video, onResults);
            btnToggle.textContent = 'Desligar Câmera';
            btnToggle.className = 'btn btn-primary w-100 mb-3';
            statusBadge.textContent = 'Ativa';
            statusBadge.className = 'badge bg-success';
        }
    };

    modelSelect.onchange = async (e) => {
        selectedModelPath = e.target.value;
        updateModelType();
        await classifier.carregar(selectedModelPath);
    };

    autoSwitch.onchange = (e) => {
        autoSwitchEnabled = e.target.checked;
    };

    // Helper functions
    const normalizarHand = (hand) => {
        const base = hand[0];
        const scale = Math.hypot(hand[9].x - base.x, hand[9].y - base.y) || 1;
        return hand.map(p => ({
            x: (p.x - base.x) / scale,
            y: (p.y - base.y) / scale,
            z: ((p.z || 0) - (base.z || 0)) / scale,
        }));
    };

    const extrairFeatures = (hand) => {
        return hand.flatMap(p => [Number(p.x) || 0, Number(p.y) || 0, Number(p.z) || 0]);
    };

    const calcularAreaMao = (hand) => {
        let minX = 1, maxX = 0, minY = 1, maxY = 0;
        hand.forEach(p => {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
        });
        return (maxX - minX) * (maxY - minY);
    };

    // Return the element and the init function
    return {
        template: container,
        init: init,
        onDestroy: () => {
            mediapipe.parar();
            camera.parar(video);
        }
    };
};
