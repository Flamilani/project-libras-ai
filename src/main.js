import { Router } from './router.js';
import './components/app-menu.js';
import './components/app-footer.js';
import { HomePage } from './pages/page-home.js';
import { ReconhecerSinalPage } from './pages/page-capture.js';
import { TmCapturePage } from './pages/page-tm-capture.js';
import { RecorderPage } from './pages/page-recorder.js';

const routes = {
    'home': HomePage,
    '': HomePage,
    'reconhecer-sinal': ReconhecerSinalPage,
    'reconhecer-tm': TmCapturePage,
    'gravar-sinal': RecorderPage,
    // Add 404
    404: async () => '<h1>404 - Page Not Found</h1>'
};

document.addEventListener('DOMContentLoaded', () => {
    window.router = new Router(routes);

    // Keyboard Navigation
    document.addEventListener('keyup', (e) => {
        const pageOrder = [
            'home',
            'reconhecer-sinal',
            'reconhecer-tm'
        ];

        let currentPath = window.location.hash.slice(1) || 'home';

        // Handle root path or empty string (often index.html)
        if (currentPath === '' || currentPath === '/') currentPath = 'home';

        let currentIndex = pageOrder.indexOf(currentPath);

        if (currentIndex !== -1) {
            if (e.key === 'ArrowRight') {
                // Go to next page
                const nextIndex = currentIndex + 1;
                if (nextIndex < pageOrder.length) {
                    window.router.navigateTo(pageOrder[nextIndex]);
                }
            } else if (e.key === 'ArrowLeft') {
                // Go to previous page
                const prevIndex = currentIndex - 1;
                if (prevIndex >= 0) {
                    window.router.navigateTo(pageOrder[prevIndex]);
                }
            }
        }
    });
});

