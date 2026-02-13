export class Router {
    constructor(routes) {
        this.routes = routes;
        this.contentContainer = document.querySelector('#app-content');
        this.currentPage = null;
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
        let path = window.location.hash.slice(1) || 'home';
        if (path === '' || path === '/') path = 'home';

        const routeHandler = this.routes[path] || this.routes[404];

        if (routeHandler) {
            // Call onDestroy of the current page if it exists
            if (this.currentPage && typeof this.currentPage.onDestroy === 'function') {
                this.currentPage.onDestroy();
            }

            let content;
            if (typeof routeHandler === 'function') {
                content = await routeHandler();
            } else {
                content = routeHandler;
            }

            // Clear container
            this.contentContainer.innerHTML = '';

            if (typeof content === 'string') {
                this.contentContainer.innerHTML = content;
                this.currentPage = null; // String templates don't have lifecycle
            } else if (content instanceof HTMLElement || content instanceof DocumentFragment) {
                this.contentContainer.appendChild(content);
                this.currentPage = null; // Raw elements don't have lifecycle
            } else if (typeof content === 'object' && content !== null) {
                this.currentPage = content;

                if (content.template) {
                    if (content.template instanceof HTMLElement || content.template instanceof DocumentFragment) {
                        this.contentContainer.appendChild(content.template);
                    } else {
                        this.contentContainer.innerHTML = content.template;
                    }
                }
                if (content.init) {
                    content.init();
                }
            }
        }
    }
}
