// endereço do CRM (implantação aberta). No computador e na rede de casa, o servidor de teste responde em /exec.
window.CRM = /^(localhost|127\.|\[::1\]|10\.|192\.168\.)/.test(location.hostname)
  ? location.origin + '/exec'
  : 'https://script.google.com/macros/s/AKfycbyDuzIiGUuQTaus-EC985zukpLh9ibY1iWt0HQfXnnCMPNQ4v7DfJrfhH8xrwa2GhLSAQ/exec';
