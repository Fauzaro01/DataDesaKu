// DataDesaKu Toast Notification System
(function() {
  'use strict';

  // Auto-enhance flash messages into toasts
  function initToasts() {
    const flashElements = document.querySelectorAll('[data-flash]');
    flashElements.forEach(el => {
      const type = el.getAttribute('data-flash');
      // Success messages auto-dismiss after 3 seconds
      if (type === 'success') {
        setTimeout(() => {
          el.style.transition = 'opacity 0.4s, transform 0.4s';
          el.style.opacity = '0';
          el.style.transform = 'translateX(100%)';
          setTimeout(() => el.remove(), 400);
        }, 3000);
      }
    });
  }

  // Programmatic toast creation
  window.showToast = function(message, type = 'success', duration = 3000) {
    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type} animate-slide-up`;
    toast.innerHTML = `
      <div class="flex items-start gap-3">
        <i class="fas ${type === 'success' ? 'fa-circle-check text-emerald-500' : type === 'error' ? 'fa-circle-exclamation text-red-500' : 'fa-circle-info text-sky-500'} mt-0.5"></i>
        <div class="text-sm flex-1">${message}</div>
        <button type="button" class="text-slate-400 hover:text-slate-600" onclick="this.closest('.toast').remove()">
          <i class="fas fa-xmark text-sm"></i>
        </button>
      </div>
    `;
    container.appendChild(toast);

    if (type === 'success' && duration > 0) {
      setTimeout(() => {
        toast.style.transition = 'opacity 0.4s, transform 0.4s';
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 400);
      }, duration);
    }
  };

  function getToastContainer() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'fixed top-20 right-4 z-[100] space-y-3 max-w-sm';
      document.body.appendChild(container);
    }
    return container;
  }

  // Initialize on DOM load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initToasts);
  } else {
    initToasts();
  }

  // Form loading state helper
  window.setFormLoading = function(form, isLoading) {
    const submitBtn = form.querySelector('button[type="submit"]');
    if (!submitBtn) return;

    if (isLoading) {
      submitBtn.disabled = true;
      submitBtn.dataset.originalHtml = submitBtn.innerHTML;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Memproses...';
      submitBtn.classList.add('opacity-75', 'cursor-not-allowed');
    } else {
      submitBtn.disabled = false;
      if (submitBtn.dataset.originalHtml) {
        submitBtn.innerHTML = submitBtn.dataset.originalHtml;
        delete submitBtn.dataset.originalHtml;
      }
      submitBtn.classList.remove('opacity-75', 'cursor-not-allowed');
    }
  };

  // Auto-attach loading state to all forms with data-loading attribute
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('form[data-loading]').forEach(form => {
      form.addEventListener('submit', function(e) {
        // Don't show loading if form validation failed
        if (e.defaultPrevented) return;
        window.setFormLoading(this, true);
      });
    });
  });
})();
