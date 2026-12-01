import test from 'node:test';
import assert from 'node:assert/strict';
import { ESPLoader } from 'esptool-js';
import { HardReset } from 'esptool-js/lib/reset.js';
import { resetAfterFlash } from '../src/reset.js';

// Exercise the installed library's real after() and HardReset implementation.
function fixture(usb) {
  const calls = [];
  const transport = {
    async setDTR(value) { calls.push(['DTR', value]); },
    async setRTS(value) { calls.push(['RTS', value]); },
  };
  const loader = {
    transport,
    async usesUsbOtg() { calls.push(['detectUSB']); return usb; },
    after: ESPLoader.prototype.after,
    info() {},
    resetConstructors: { hardReset: (t, otg) => new HardReset(t, otg) },
  };
  return { calls, transport, loader };
}
for (const usb of [false, true]) {
  test(`reset asserts and releases RTS with DTR cleared (USB-OTG=${usb})`, async () => {
    const { calls, transport, loader } = fixture(usb);
    await resetAfterFlash(loader, transport);
    assert.deepEqual(calls, [['detectUSB'], ['DTR', false], ['RTS', true], ['RTS', false]]);
  });
}
test('failed reset is reported and RTS release is attempted', async () => {
  const { calls, transport, loader } = fixture(false);
  loader.after = async () => { throw new Error('port lost'); };
  await assert.rejects(resetAfterFlash(loader, transport), /port lost/);
  assert.deepEqual(calls.at(-1), ['RTS', false]);
});
test('USB detection failure occurs before asserting reset', async () => {
  const { calls, transport, loader } = fixture(false);
  loader.usesUsbOtg = async () => { throw new Error('detection failed'); };
  await assert.rejects(resetAfterFlash(loader, transport), /detection failed/);
  assert.deepEqual(calls, []);
});
