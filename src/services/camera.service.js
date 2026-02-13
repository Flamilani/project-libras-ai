export class CameraService {
    async iniciar(video) {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480 },
        });

        video.srcObject = stream;
        await video.play();
    }

    parar(video) {
        const stream = video.srcObject;
        if (stream) {
            stream.getTracks().forEach((track) => track.stop());
        }
        video.srcObject = null;
    }
}
