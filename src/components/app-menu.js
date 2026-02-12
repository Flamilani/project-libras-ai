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

    highlightActiveLink() {
        let path = window.location.hash.slice(1) || 'home';
        // Normalize
        if (path === '' || path === '/') path = 'home';

        const links = this.querySelectorAll('a');

        links.forEach(link => {
            const href = link.getAttribute('href').replace('#', '');

            if (href === path) {
                link.parentElement.classList.add('active');
            } else {
                link.parentElement.classList.remove('active');
            }
        });
    }

    render() {
        this.innerHTML = `
        <div class="navbar bg-base-100">
  <div class="flex-1">
    <a class="btn btn-ghost text-xl" routerLink="/">Sistema educacional de correção de Libras baseado em IA explicável
      (XAI)</a>
  </div>
  <div class="flex-none">
    <ul class="menu menu-horizontal px-1">
      <li><a href="#teste-tm" data-link>Teste TM</a></li>
      <li><a href="#reconhecer-sinal" data-link>Capturar Sinal</a></li>
      <li><a href="#gravar-sinal" data-link>Gravar Sinal</a></li>
    </ul>
  </div>
</div>
        `;
    }
}

customElements.define('app-menu', AppMenu);
