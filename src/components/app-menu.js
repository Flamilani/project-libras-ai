export class AppMenu extends HTMLElement {
    constructor() {
        super();
    }

    connectedCallback() {
        this.render();
        this.highlightActiveLink();

        // Listen for navigation events to update active state
        window.addEventListener('hashchange', () => this.highlightActiveLink());
        // Initial check
        // this.highlightActiveLink(); // connectedCallback calls it already
    }

    render() {
        this.innerHTML = `
        <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
            <div class="container-fluid">
                <a class="navbar-brand text-wrap" href="#home">
                    Sistema educacional de correção de Libras baseado em IA explicável (XAI)
                </a>
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
                    <span class="navbar-toggler-icon"></span>
                </button>
                <div class="collapse navbar-collapse" id="navbarNav">
                    <ul class="navbar-nav ms-auto">
                        <li class="nav-item">
                            <a class="nav-link" href="#home">Início</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="#reconhecer-sinal">Capturar Sinal</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="#gravar-sinal">Gravar</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="#reconhecer-tm">Reconhecer</a>
                        </li>
                    </ul>
                </div>
            </div>
        </nav>
        `;
    }

    highlightActiveLink() {
        let path = window.location.hash.slice(1) || 'home';
        if (path === '' || path === '/') path = 'home';

        const links = this.querySelectorAll('.nav-link');

        links.forEach(link => {
            const href = link.getAttribute('href').replace('#', '');

            if (href === path) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }
}

customElements.define('app-menu', AppMenu);
