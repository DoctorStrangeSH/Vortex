import { render } from 'preact';
import { App } from './components/App';
import './styles/global.css';
import './styles/themes.css';

render(<App />, document.getElementById('app'));

// Only the installed production-style build registers the offline fallback.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    const registerFallback = () => {
        navigator.serviceWorker.register(`${import.meta.env.BASE_URL}vortex-sw.js`, {
            scope: import.meta.env.BASE_URL,
            updateViaCache: 'none'
        }).catch(error => console.warn('Офлайн-экран Vortex недоступен', error));
    };
    if (document.readyState === 'complete') registerFallback();
    else window.addEventListener('load', registerFallback, { once: true });
}
