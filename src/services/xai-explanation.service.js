export class XaiExplanationService {
    analisar(landmarks, sinal) {
        const explicacoes = [];

        if (!landmarks || landmarks.length !== 21) {
            return {
                sinalDetectado: sinal,
                correto: false,
                confianca: 0,
                explicacoes: [],
            };
        }

        const indicador = landmarks[8];
        const medio = landmarks[12];
        const polegar = landmarks[4];

        // Regra XAI baseada no sinal detectado
        switch (sinal?.toLowerCase()) {
            case 'letra b':
            case 'b':
                if (indicador.y > medio.y) {
                    explicacoes.push({
                        parte: 'Dedo Indicador',
                        problema: 'Está curvado',
                        comoCorrigir: 'Estique o dedo indicador',
                    });
                }
                break;

            case 'obrigado':
                if (polegar.x < indicador.x) {
                    explicacoes.push({
                        parte: 'Polegar',
                        problema: 'Posição incorreta',
                        comoCorrigir: 'Mover a mão em um arco para frente e para baixo, virando a palma para cima',
                    });
                }
                break;
        }

        const correto = explicacoes.length === 0;

        return {
            sinalDetectado: sinal,
            correto,
            confianca: correto ? 0.75 : 0.45,
            explicacoes,
        };
    }

    calcularImportancia(landmarks) {
        if (!landmarks || landmarks.length === 0) return [];
        const abs = landmarks.map((v) => Math.abs(v));
        const sum = abs.reduce((a, b) => a + b, 0);

        if (!sum || !Number.isFinite(sum)) {
            return new Array(landmarks.length).fill(0);
        }

        return abs.map((v) => v / sum);
    }
}
