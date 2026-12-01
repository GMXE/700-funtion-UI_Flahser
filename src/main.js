import './style.css';

const $ = (id) => document.getElementById(id);
const install = $('install');
const button = $('flash-button');
let verified = false;
let componentReady = false;
let supported = false;
const log = (message) => {
  const time = new Date().toLocaleTimeString('en-GB', { hour12: false });
  $('log').textContent += `[${time}] ${message}\n`;
  $('log').scrollTop = $('log').scrollHeight;
};
const update = () => {
  button.disabled = !(verified && componentReady && supported && $('consent').checked);
  $('ready').textContent = !verified ? 'Verifying firmware…' : !supported ? 'Browser not supported' : !componentReady ? 'Loading installer…' : !$('consent').checked ? 'Confirmation required' : 'Ready';
};
$('consent').addEventListener('change', update);
$('clear-log').addEventListener('click', () => { $('log').textContent = ''; });
// Capture before the component's connection handler, including synthetic clicks.
install.addEventListener('click', (event) => {
  if (button.disabled) { event.preventDefault(); event.stopImmediatePropagation(); return; }
  log('Device selection opened. Check the installer dialog for progress and results.');
}, true);

async function prepare() {
  log('Checking secure connection and browser support.');
  supported = window.isSecureContext && 'serial' in navigator;
  if (!supported) {
    $('support').classList.add('error');
    $('support').textContent = !window.isSecureContext
      ? 'Open this page over HTTPS or localhost.'
      : 'Native Web Serial is not available. Use desktop Chrome or Edge.';
    log($('support').textContent);
  } else {
    $('support').textContent = 'Browser supports USB serial. Select your device when prompted.';
    log('Secure connection and Web Serial checks passed.');
  }
  update();
  try {
    const [metaResponse, firmwareResponse] = await Promise.all([
      fetch('./firmware/desktop-v1.2.1/release.json'),
      fetch('./firmware/desktop-v1.2.1/merged_firmware.bin'),
    ]);
    if (!metaResponse.ok || !firmwareResponse.ok) throw new Error('Firmware download failed. Check your connection and reload.');
    const metadata = await metaResponse.json();
    const firmware = await firmwareResponse.arrayBuffer();
    const bytes = new Uint8Array(firmware);
    if (bytes.length !== metadata.size || bytes[0] !== 0xe9 || new DataView(firmware).getUint16(12, true) !== 13) {
      throw new Error('Firmware size or ESP32-C6 image header does not match.');
    }
    const digest = await crypto.subtle.digest('SHA-256', firmware);
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    if (hash !== metadata.sha256) throw new Error('Firmware SHA-256 mismatch. Reload and try again.');
    $('sha').textContent = hash;
    $('file-size').textContent = `${(metadata.size / 1024).toFixed(1)} KiB`;
    verified = true;
    log(`Firmware verified: ${metadata.size.toLocaleString("en-US")} bytes / ESP32-C6 / SHA-256 matched.`);
    log('Source: desktop flasher v1.2.1 bundle. Installation erases all settings.');
  } catch (error) {
    $('support').classList.add('error');
    $('support').textContent = `Cannot prepare installation: ${error.message}`;
    $('file-size').textContent = 'Verification failed';
    log($('support').textContent);
  }
  update();
}

async function loadComponent() {
  try {
    await import('esp-web-tools/dist/web/install-button.js');
    await customElements.whenDefined('esp-web-install-button');
    componentReady = true;
    log('Installer loaded.');
  } catch (error) {
    $('support').classList.add('error');
    $('support').textContent = 'Installer failed to load. Check your connection and reload.';
    log(`${$('support').textContent} ${error.message}`);
  }
  update();
}
void Promise.all([prepare(), loadComponent()]);
