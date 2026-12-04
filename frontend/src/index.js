import React from 'react';
import ReactDOM from 'react-dom/client';
import {Provider} from 'react-redux';
import store from './store';
import App from './App';
import './index.css';

// 使用捕获阶段拦截 ResizeObserver 的良性告警，避免 CRA 错误浮层误报
window.addEventListener('error', (event) => {
    const message = event.message || '';
    if (message.includes('ResizeObserver loop')) {
        event.stopImmediatePropagation();
        event.preventDefault();
    }
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <Provider store={store}>
        <App/>
    </Provider>
);
