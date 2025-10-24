/**
 * Dark Mode Implementation for PCT Labs
 *
 * Features:
 * - Auto-detects system preference for dark mode
 * - Provides manual toggle button override
 * - Session-based (resets on page reload)
 */

(function() {
  'use strict';

  // Check if system prefers dark mode
  function getSystemPreference() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  // Apply theme to the page
  function applyTheme(theme) {
    if (theme === 'dark') {
      document.body.classList.add('dark-mode');
      updateToggleIcon('dark');
    } else {
      document.body.classList.remove('dark-mode');
      updateToggleIcon('light');
    }
  }

  // Update the toggle button icon
  function updateToggleIcon(theme) {
    var toggle = document.getElementById('dark-mode-toggle');
    if (toggle) {
      // Use moon icon (☾) for light mode (click to go dark)
      // Use sun icon (☼) for dark mode (click to go light)
      toggle.innerHTML = theme === 'dark' ? '☼' : '☾';
      toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }

  // Toggle between dark and light mode
  function toggleTheme() {
    var isDark = document.body.classList.contains('dark-mode');
    applyTheme(isDark ? 'light' : 'dark');
  }

  // Set up toggle button when it becomes available
  function setupToggleButton() {
    var toggle = document.getElementById('dark-mode-toggle');
    if (toggle && !toggle.hasAttribute('data-initialized')) {
      toggle.setAttribute('data-initialized', 'true');
      toggle.addEventListener('click', toggleTheme);
      // Update icon based on current state
      var isDark = document.body.classList.contains('dark-mode');
      updateToggleIcon(isDark ? 'dark' : 'light');
    }
  }

  // Initialize dark mode on page load
  function initDarkMode() {
    // Apply system preference immediately
    var systemPref = getSystemPreference();
    applyTheme(systemPref);

    // Try to set up toggle button
    setupToggleButton();

    // Watch for the toggle button to be added to DOM (in case menu loads later)
    var observer = new MutationObserver(function(mutations) {
      setupToggleButton();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // Listen for system preference changes
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
        applyTheme(e.matches ? 'dark' : 'light');
      });
    }
  }

  // Apply theme immediately (even before DOM ready) to prevent flash
  var systemPref = getSystemPreference();
  applyTheme(systemPref);

  // Wait for DOM to be ready before setting up interactive elements
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDarkMode);
  } else {
    // DOM is already loaded
    initDarkMode();
  }

})();
