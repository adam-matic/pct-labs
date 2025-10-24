// Detect base path: use /pct-labs/ for GitHub Pages, / for localhost
var basePath = (window.location.hostname === 'localhost' ||
                window.location.hostname === '127.0.0.1' ||
                window.location.hostname === '')
  ? '/common/'
  : '/pct-labs/common/';

// Load dark mode script first
var darkModeScript = document.createElement('script');
darkModeScript.src = basePath + 'dark-mode.js';
document.head.appendChild(darkModeScript);

// Then load menu
var xhr = new XMLHttpRequest();
xhr.open('GET', basePath + 'menu.html', true);
xhr.onreadystatechange = function () {
  if (this.readyState !== 4) return;
  if (this.status !== 200) return;
  document.getElementById('menulink').innerHTML = this.responseText;
};
xhr.send();

