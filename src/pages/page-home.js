export const HomePage = async () => {
    return `
    <div class="container-fluid">
        <div class="video-container">
            <video class="video_defesa" controls controlsList="nodownload" muted>
                <source src="videos/tese-doutorado.mp4" type="video/mp4">
                Your browser does not support the video tag.
            </video>
        </div>
        <div class="botao-centro">
            <a class="btn btn-primary btn-lg" href="#obrigado" data-link role="button">Iniciar Defesa</a>
        </div>
    </div>
    `;
};
