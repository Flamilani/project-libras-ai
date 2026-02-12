export class Router {
    constructor(routes) {
        this.routes = routes;
        this.contentContainer = document.querySelector('#app-content');
        this.init();
    }

    init() {
        // Listen to hash changes
        window.addEventListener('hashchange', () => this.handleLocation());
        // Handle initial load
        this.handleLocation();
    }

    navigateTo(url) {
        // If url doesn't start with # and isn't empty, prepend #
        if (url && !url.startsWith('#')) {
            url = '#' + url;
        }
        window.location.hash = url;
    }

    async handleLocation() {
        // Get hash, remove leading #
        let path = window.location.hash.slice(1) || 'home';

        // Normalize path
        if (path === '' || path === '/') path = 'home';

        const routeHandler = this.routes[path] || this.routes[404];

        if (routeHandler) {
            const content = await routeHandler();
            if (typeof content === 'string') {
                this.contentContainer.innerHTML = content;
            } else if (typeof content === 'object') {
                this.contentContainer.innerHTML = content.template;
                if (content.init) {
                    content.init();
                }
            }
            // Update active link in menu potentially if it doesn't listen to hashchange itself
            // But app-menu will listen to hashchange/popstate.
        }
    }
}
