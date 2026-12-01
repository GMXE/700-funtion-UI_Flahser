import './style.css';

const $ = (id) => document.getElementById(id);
const install = $('install');
const button = $('flash-button');
let verified = false;
let componentReady = false;
let supported = false;
const log = (message) => {
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  $('log').textContent += `[${time}] ${message}\n`;
  $('log').scrollTop = $('log').scrollHeight;
};
const update = () => {
  button.disabled = !(verified && componentReady && supported && $('consent').checked);
  $('ready').textContent = !verified ? '等待固件校验' : !supported ? '浏览器不可用' : !componentReady ? '组件加载中' : !$('consent').checked ? '请确认安装说明' : '已就绪';
};
$('consent').addEventListener('change', update);
$('clear-log').addEventListener('click', () => { $('log').textContent = ''; });
// Capture before the component's connection handler, including synthetic clicks.
install.addEventListener('click', (event) => {
  if (button.disabled) { event.preventDefault(); event.stopImmediatePropagation(); return; }
  log('已打开设备选择流程；请在安装窗口内查看连接、写入进度与结果。');
}, true);

async function prepare() {
  log('页面已就绪。正在检查安全连接与浏览器能力。');
  supported = window.isSecureContext && 'serial' in navigator;
  if (!supported) {
    $('support').classList.add('error');
    $('support').textContent = !window.isSecureContext
      ? '当前连接不安全，请通过 HTTPS 或 localhost 访问。'
      : '当前浏览器不支持原生 Web Serial。请使用桌面 Chrome 或 Edge 打开。';
    log($('support').textContent);
  } else {
    $('support').textContent = '浏览器支持 USB 串口连接。连接时将由你选择设备。';
    log('安全连接与 Web Serial 检查通过。');
  }
  update();
  try {
    const [metaResponse, firmwareResponse] = await Promise.all([
      fetch('./firmware/desktop-v1.2.1/release.json'),
      fetch('./firmware/desktop-v1.2.1/merged_firmware.bin'),
    ]);
    if (!metaResponse.ok || !firmwareResponse.ok) throw new Error('固件下载失败，请检查网络后刷新页面');
    const metadata = await metaResponse.json();
    const firmware = await firmwareResponse.arrayBuffer();
    const bytes = new Uint8Array(firmware);
    if (bytes.length !== metadata.size || bytes[0] !== 0xe9 || new DataView(firmware).getUint16(12, true) !== 13) {
      throw new Error('固件大小或 ESP32-C6 镜像头不匹配');
    }
    const digest = await crypto.subtle.digest('SHA-256', firmware);
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    if (hash !== metadata.sha256) throw new Error('固件 SHA-256 校验失败，请刷新页面后重试');
    $('sha').textContent = hash;
    $('file-size').textContent = `${(metadata.size / 1024).toFixed(1)} KiB`;
    verified = true;
    log(`固件校验通过：${metadata.size.toLocaleString()} 字节 / ESP32-C6 / SHA-256 一致。`);
    log('来源：v1.2.1 桌面应用内置固件。完整安装会清除设备设置。');
  } catch (error) {
    $('support').classList.add('error');
    $('support').textContent = `无法准备安装：${error.message}`;
    $('file-size').textContent = '校验失败';
    log($('support').textContent);
  }
  update();
}

async function loadComponent() {
  try {
    await import('esp-web-tools/dist/web/install-button.js');
    await customElements.whenDefined('esp-web-install-button');
    componentReady = true;
    log('烧入组件加载完成。');
  } catch (error) {
    $('support').classList.add('error');
    $('support').textContent = '烧入组件加载失败，请检查网络后刷新页面。';
    log(`${$('support').textContent} ${error.message}`);
  }
  update();
}
void Promise.all([prepare(), loadComponent()]);
