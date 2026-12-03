// DataDesaKu PWA Registration
(function() {
  'use strict';

  // Check if service workers are supported
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      registerServiceWorker();
    });
  }

  // Register service worker
  async function registerServiceWorker() {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

      console.log('[PWA] Service Worker registered:', registration.scope);

      // Handle updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New version available
            showUpdateNotification();
          }
        });
      });

      // Handle controller change
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });

      // Check for updates periodically
      setInterval(() => {
        registration.update();
      }, 60 * 60 * 1000); // Every hour

    } catch (error) {
      console.error('[PWA] Service Worker registration failed:', error);
    }
  }

  // Show update notification
  function showUpdateNotification() {
    // Create or update toast
    const toast = document.getElementById('pwa-update-toast') || createUpdateToast();
    toast.classList.remove('hidden');
    toast.classList.add('flex');
  }

  function createUpdateToast() {
    const toast = document.createElement('div');
    toast.id = 'pwa-update-toast';
    toast.className = 'fixed bottom-4 right-4 z-50 flex items-center gap-3 bg-sky-600 text-white px-4 py-3 rounded-lg shadow-lg animate-slide-up';
    toast.innerHTML = `
      <span class="flex-1">Versi baru tersedia!</span>
      <button id="pwa-update-btn" class="bg-white text-sky-600 px-3 py-1 rounded font-medium text-sm hover:bg-sky-100">Muat Ulang</button>
      <button id="pwa-dismiss-btn" class="text-white hover:text-sky-200"><i class="fas fa-times"></i></button>
    `;
    document.body.appendChild(toast);

    document.getElementById('pwa-update-btn').addEventListener('click', () => {
      window.location.reload();
    });

    document.getElementById('pwa-dismiss-btn').addEventListener('click', () => {
      toast.classList.add('hidden');
    });

    return toast;
  }

  // Check if app is installed
  function checkInstallPrompt() {
    let deferredPrompt;
    
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      showInstallButton();
    });

    window.addEventListener('appinstalled', () => {
      console.log('[PWA] App installed');
      hideInstallButton();
    });

    function showInstallButton() {
      const btn = document.getElementById('pwa-install-btn') || createInstallButton();
      btn.classList.remove('hidden');
      btn.onclick = async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          if (outcome === 'accepted') {
            console.log('[PWA] User accepted install');
          }
          deferredPrompt = null;
          hideInstallButton();
        }
      };
    }

    function createInstallButton() {
      const btn = document.createElement('button');
      btn.id = 'pwa-install-btn';
      btn.className = 'fixed bottom-4 left-4 z-50 bg-sky-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 animate-slide-up hidden';
      btn.innerHTML = '<i class="fas fa-download"></i> Install App';
      document.body.appendChild(btn);
      return btn;
    }

    function hideInstallButton() {
      const btn = document.getElementById('pwa-install-btn');
      if (btn) btn.classList.add('hidden');
    }

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      console.log('[PWA] Running as installed app');
    }
  }

  // Request notification permission
  async function requestNotificationPermission() {
    if (!('Notification' in window)) {
      console.log('[PWA] Notifications not supported');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  // Subscribe to push notifications
  async function subscribeToPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.log('[PWA] Push not supported');
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          'YOUR_VAPID_PUBLIC_KEY' // Replace with actual VAPID key
        ),
      });

      // Send subscription to server
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription),
      });

      return subscription;
    } catch (error) {
      console.error('[PWA] Push subscription failed:', error);
      return null;
    }
  }

  // Helper: Convert VAPID key
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Initialize PWA features
  function initPWA() {
    checkInstallPrompt();
    
    // Add install button to nav if on mobile
    if ('serviceWorker' in navigator) {
      // Could add install button to navbar
    }
  }

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPWA);
  } else {
    initPWA();
  }

  // Expose PWA functions globally
  window.PWA = {
    register: registerServiceWorker,
    requestNotificationPermission,
    subscribeToPush,
    showUpdateNotification,
  };
})();