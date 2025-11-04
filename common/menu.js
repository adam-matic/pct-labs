// Detect base path based on protocol and hostname
var basePath;
if (window.location.protocol === 'file:') {
  // For file:// protocol, calculate relative path based on current script location
  var scripts = document.getElementsByTagName('script');
  var currentScript = scripts[scripts.length - 1];
  var scriptPath = currentScript.src;

  // Extract the directory containing menu.js (should be /common/)
  basePath = scriptPath.substring(0, scriptPath.lastIndexOf('/') + 1);
} else if (window.location.hostname === 'localhost' ||
           window.location.hostname === '127.0.0.1') {
  // Local server
  basePath = '/common/';
} else {
  // GitHub Pages
  basePath = '/pct-labs/common/';
}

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

