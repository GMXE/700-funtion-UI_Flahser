import { ESPLoader, Transport } from 'esptool-js';
import './style.css';
import { resetAfterFlash } from './reset.js';
import { firmwareMD5 } from './checksum.js';

const $ = (id) => document.getElementById(id);
const supported = window.isSecureContext && !!navigator.serial;
let port = null;
let transport = null;
let loader = null;
let image = null;
let imageChip = null;
let busy = false;
let selecting = false;
const log = (message) => {
  $('log').textContent += String(message).replace(/\r/g, '\n');
  $('log').scrollTop = $('log').scrollHeight;
};
const line = (message) => log(`${message}\n`);
const status = (message) => { $('status').textContent = message; };
const progress = (value) => {
  $('progress').value = value;
  $('percent').textContent = `${Math.floor(value)}%`;
};
function update() {
  $('connect').disabled = busy || !supported;
  $('connect').textContent = loader ? 'Disconnect' : 'Connect';
  $('browse').disabled = busy;
  $('file').disabled = busy;
  $('erase').disabled = busy;
  $('flash').disabled = busy || !loader || !image || imageChip !== loader.chip.IMAGE_CHIP_ID;
}
async function release() {
  const oldTransport = transport;
  loader = null;
  transport = null;
  port = null;
  try { await oldTransport?.disconnect(); } catch (error) { line(`Disconnect: ${error.message}`); }
  $('port').textContent = 'Not connected';
  $('chip').textContent = 'Connect to detect';
}
$('connect').addEventListener('click', async () => {
  if (busy) return;
  busy = true;
  update();
  try {
    if (loader) {
      await release();
      status('Disconnected');
      return;
    }
    progress(0);
    status('Select a serial port…');
    port = await navigator.serial.requestPort();
    const info = port.getInfo();
    const hex = (n) => n?.toString(16).padStart(4, '0').toUpperCase() ?? 'unknown';
    const identity = info.usbVendorId === undefined ? 'Serial device' : `USB ${hex(info.usbVendorId)}:${hex(info.usbProductId)}`;
    $('port').textContent = `${identity} · Connecting…`;
    transport = new Transport(port);
    const candidate = new ESPLoader({ transport, baudrate: 460800, terminal: { clean: () => {}, write: log, writeLine: line }, enableTracing: false });
    status('Connecting and detecting chip…');
    await candidate.main();
    if (!port) throw new Error('Device disconnected.');
    loader = candidate;
    $('port').textContent = `${identity} · Connected`;
    $('chip').textContent = loader.chip.CHIP_NAME;
    status('Connected');
    line(`Detected ${loader.chip.CHIP_NAME}. Select a merged .bin file to install.`);
    if (image && imageChip !== loader.chip.IMAGE_CHIP_ID) {
      status('Firmware chip does not match device');
      line('Select firmware built for this chip.');
    }
  } catch (error) {
    const cancelled = error.name === 'NotFoundError';
    status(cancelled ? 'No port selected' : 'Connection failed');
    line(cancelled ? 'Port selection cancelled.' : `Connection failed: ${error.message}`);
    await release();
  } finally { busy = false; update(); }
});
$('browse').addEventListener('click', () => { if (!busy) $('file').click(); });
$('file').addEventListener('change', async () => {
  if (busy) return;
  const file = $('file').files[0];
  if (!file) return;
  busy = true;
  selecting = true;
  image = null;
  imageChip = null;
  update();
  try {
    if (!file.name.toLowerCase().endsWith('.bin')) throw new Error('Select a .bin file.');
    if (file.size < 24 || file.size > 32 * 1024 * 1024) throw new Error('Firmware must be between 24 bytes and 32 MiB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes[0] !== 0xe9) throw new Error('Invalid ESP firmware header.');
    // This installer writes merged images at 0x0, so require an embedded partition table.
    if (bytes.length <= 0x9000 || bytes[0x8000] !== 0xaa || bytes[0x8001] !== 0x50) {
      throw new Error('Select a merged image containing a partition table at 0x8000.');
    }
    imageChip = new DataView(bytes.buffer).getUint16(12, true);
    image = bytes;
    $('firmware').textContent = `${file.name} · ${(file.size / 1024).toFixed(1)} KiB`;
    progress(0);
    const mismatch = loader && imageChip !== loader.chip.IMAGE_CHIP_ID;
    status(mismatch ? 'Firmware chip does not match device' : 'Firmware selected');
    line(`Selected ${file.name} (${file.size.toLocaleString('en-US')} bytes). Write address: 0x0.`);
  } catch (error) {
    $('firmware').textContent = 'No valid .bin file selected';
    status('Invalid firmware');
    line(error.message);
  } finally { $('file').value = ''; selecting = false; busy = false; update(); }
});
$('flash').addEventListener('click', async () => {
  if (busy || !loader || !image || imageChip !== loader.chip.IMAGE_CHIP_ID) return;
  const erase = $('erase').checked;
  if (erase && !window.confirm('Erase the entire flash and install firmware? All device settings and presets will be deleted.')) return;
  busy = true;
  update();
  progress(0);
  try {
    line(`\nInstalling firmware on ${loader.chip.CHIP_NAME}. Full erase: ${erase ? 'yes' : 'no'}.`);
    if (erase) {
      status('Erasing flash…');
      $('progress').removeAttribute('value');
      $('percent').textContent = '…';
      await loader.eraseFlash();
      progress(0);
      line('Full-flash erase completed.');
    }
    status('Writing firmware…');
    await loader.writeFlash({
      fileArray: [{ data: image, address: 0 }],
      flashSize: 'keep', flashMode: 'keep', flashFreq: 'keep',
      eraseAll: false, compress: true,
      calculateMD5Hash: firmwareMD5,
      reportProgress: (_index, written, total) => {
        const value = total ? Math.min(100, written / total * 100) : 0;
        progress(value);
        status(value >= 100 ? 'Verifying flash contents…' : `Writing firmware… ${Math.floor(value)}%`);
      },
    });
    progress(100);
    line('Firmware write completed. Flash MD5 matches the written image.');
    status('Firmware installed. Resetting…');
    try {
      await resetAfterFlash(loader, transport);
      line('Hardware reset pulse sent. Device startup is not verified.');
      status('Firmware installed — reset sent');
    } catch (error) {
      line(`Firmware was written, but automatic reset failed: ${error.message}`);
      line('Press RESET or disconnect and reconnect USB to start the device.');
      status('Firmware installed — press RESET or reconnect USB');
    }
  } catch (error) {
    if (!$('progress').hasAttribute('value')) progress(0);
    status('Installation failed — reconnect and retry');
    line(`Installation failed: ${error.message}`);
  } finally {
    await release();
    busy = false;
    update();
  }
});
$('clear').addEventListener('click', () => { $('log').textContent = ''; });
navigator.serial?.addEventListener('disconnect', (event) => {
  if (event.target !== port) return;
  line('USB device disconnected.');
  if (!busy) { void release().then(() => { status('Device disconnected'); update(); }); }
  else if (!selecting) status('Device disconnected');
});
if (!supported) {
  status('Use desktop Chrome or Edge over HTTPS');
  line('Web Serial requires a supported browser and HTTPS (or localhost).');
} else line('Connect a serial port, then browse for a merged .bin firmware file.');
update();
