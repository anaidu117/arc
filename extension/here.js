/* Runs only on Arc's own website. It tells the page Arc is installed, and opens your dashboard when you ask */
document.documentElement.dataset.arc = '1';
addEventListener('message', (e) => {
  if (e.source === window && e.origin === location.origin && e.data?.arc === 'open')
    chrome.runtime.sendMessage({ hi: 1, name: e.data.name, email: e.data.email }).catch(() => {});
});
