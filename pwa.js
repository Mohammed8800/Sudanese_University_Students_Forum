/* PWA: register service worker, install prompt, public share base */
(function(){
  var app=location.hostname==='appassets.androidplatform.net';
  if('serviceWorker' in navigator&&!app&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(function(){});
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window._ip=e});
  window.addEventListener('appinstalled',function(){window._ip=null});
  window.installApp=function(){if(window._ip){window._ip.prompt();return true}return false};
  window.isInstalled=function(){return window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true||!!window.IS_APP};
})();
