export class AppFooter extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    this.innerHTML = `
       <footer class="footer footer-center bg-base-300 text-base-content p-4">
  <aside>
    <p>Copyright © 2026 - desenvolvido por Flavio Milani</p>
  </aside>
</footer>
        `;
  }
}

customElements.define('app-footer', AppFooter);
