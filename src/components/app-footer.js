export class AppFooter extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    this.innerHTML = `
    <footer class="bg-dark text-white text-center p-3 mt-auto">
      <div class="container">
        <p class="mb-0">Copyright &copy; 2026 - desenvolvido por Flavio Milani</p>
      </div>
    </footer>
    `;
  }
}

customElements.define('app-footer', AppFooter);
