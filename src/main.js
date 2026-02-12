import { Router } from './router.js';
import './components/app-menu.js';
import './components/app-footer.js';
import { HomePage } from './pages/page-home.js';
import { IntroducaoPage } from './pages/page-introducao.js';
import { EmbasamentoPage } from './pages/page-embasamento.js';
import { ResumoPage } from './pages/page-resumo.js';
import { ObrigadoPage } from './pages/page-obrigado.js';
import { JustificativaPage } from './pages/page-justificativa.js';
import { MetodologiaPage } from './pages/page-metodologia.js';
import { MetodologiaVisualPage } from './pages/page-metodologia-visual.js';
import { AnaliseAslPage } from './pages/page-analise-asl.js';
import { AnaliseLibrasPage } from './pages/page-analise-libras.js';
import { AnaliseAslLibrasPage } from './pages/page-analise-asl-libras.js';
import { SinoAslPage } from './pages/page-sino-asl.js';
import { SinoLibrasPage } from './pages/page-sino-libras.js';
import { ConclusaoPage } from './pages/page-conclusao.js';
import { ReferenciasPage } from './pages/page-referencias.js';
import { FinalPage } from './pages/page-final.js';
import { TeoriaCurvaPage } from './pages/page-teoria-curva.js';
import { AjudaPage } from './pages/page-ajuda.js';

const routes = {
    'home': HomePage,
    '': HomePage,
    'introducao': IntroducaoPage,
    'justificativa': JustificativaPage,
    'embasamento': EmbasamentoPage,
    'metodologia': MetodologiaPage,
    'metodologia_visual': MetodologiaVisualPage,
    'analise_asl': AnaliseAslPage,
    'analise_libras': AnaliseLibrasPage,
    'analise_asl_libras': AnaliseAslLibrasPage,
    'teoria_curva': TeoriaCurvaPage,
    'sino_asl': SinoAslPage,
    'sino_libras': SinoLibrasPage,
    'conclusao': ConclusaoPage,
    'referencias': ReferenciasPage,
    'final': FinalPage,
    'resumo': ResumoPage,
    'obrigado': ObrigadoPage,
    'ajuda': AjudaPage,
    // Add 404
    404: async () => '<h1>404 - Page Not Found</h1>'
};

document.addEventListener('DOMContentLoaded', () => {
    window.router = new Router(routes);

    // Sidebar Toggle Logic
    const sidebarCollapse = document.getElementById('sidebarCollapse');
    const sidebar = document.getElementById('sidebar'); // Note: This acts on the shadow DOM or standard DOM element inside app-menu if not shadow
    // Since app-menu renders directly to its innerHTML (light dom), we can query it.
    // However, app-menu querySelector might be safer.

    sidebarCollapse.addEventListener('click', () => {
        const appMenu = document.querySelector('app-menu');
        const internalSidebar = appMenu.querySelector('#sidebar');
        const icon = sidebarCollapse.querySelector('i');

        if (internalSidebar) {
            internalSidebar.classList.toggle('active');

            // Toggle Icon
            if (internalSidebar.classList.contains('active')) {
                // Sidebar hidden (active class moves it out)
                icon.classList.remove('fa-arrow-left');
                icon.classList.add('fa-arrow-right');
            } else {
                // Sidebar visible
                icon.classList.remove('fa-arrow-right');
                icon.classList.add('fa-arrow-left');
            }
        }
    });

    // Keyboard Shortcuts for Sidebar (A = hide, Z = show)
    document.addEventListener('keyup', (e) => {
        const appMenu = document.querySelector('app-menu');
        const internalSidebar = appMenu?.querySelector('#sidebar');
        const icon = sidebarCollapse?.querySelector('i');

        if (!internalSidebar || !icon) return;

        // A key - Hide sidebar
        if (e.key === 'a' || e.key === 'A') {
            if (!internalSidebar.classList.contains('active')) {
                internalSidebar.classList.add('active');
                icon.classList.remove('fa-arrow-left');
                icon.classList.add('fa-arrow-right');
            }
        }

        // Z key - Show sidebar
        if (e.key === 'z' || e.key === 'Z') {
            if (internalSidebar.classList.contains('active')) {
                internalSidebar.classList.remove('active');
                icon.classList.remove('fa-arrow-right');
                icon.classList.add('fa-arrow-left');
            }
        }

        // C key - Navigate to home
        if (e.key === 'c' || e.key === 'C') {
            window.location.hash = '#home';
        }
    });


    // Keyboard Navigation
    document.addEventListener('keyup', (e) => {
        const pageOrder = [
            'home',
            'obrigado',
            'resumo',
            'introducao',
            'justificativa',
            'embasamento',
            'metodologia',
            'metodologia_visual',
            'analise_asl',
            'analise_libras',
            'analise_asl_libras',
            'teoria_curva',
            'sino_asl',
            'sino_libras',
            'conclusao',
            'referencias',
            'final',
            'ajuda'
        ];

        let currentPath = window.location.hash.slice(1) || 'home';

        // Handle root path or empty string (often index.html)
        if (currentPath === '' || currentPath === '/') currentPath = 'index.html';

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
