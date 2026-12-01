import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ESPLoader } from 'esptool-js';
import { firmwareMD5 } from '../src/checksum.js';

const referenceHash = (bytes) => createHash('md5').update(bytes).digest('hex');
test('MD5 matches known vectors and binary data', () => {
  assert.equal(firmwareMD5(new Uint8Array()), 'd41d8cd98f00b204e9800998ecf8427e');
  assert.equal(firmwareMD5(new TextEncoder().encode('abc')), '900150983cd24fb0d6963f7d28e17f72');
  const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
  assert.equal(firmwareMD5(bytes), referenceHash(bytes));
});

function fixture(flashHash) {
  const calls = [];
  const loader = {
    IS_STUB: true, FLASH_WRITE_SIZE: 16384,
    debug() {}, info(message) { calls.push(message); },
    async _updateImageFlashParams(image) { return image; },
    async flashDeflBegin() { return 1; },
    async flashDeflBlock() {}, async flashDeflFinish() {},
    async flashMd5sum(address, size) { calls.push([address, size]); return flashHash; },
    timeoutPerMb() { return 3000; },
  };
  const options = {
    fileArray: [{ data: new Uint8Array([0xe9, 1, 2]), address: 0 }],
    flashSize: 'keep', flashMode: 'keep', flashFreq: 'keep',
    eraseAll: false, compress: true, calculateMD5Hash: firmwareMD5,
  };
  return { loader, options, calls };
}
test('real library verifies the padded image against device MD5', async () => {
  const { loader, options, calls } = fixture(referenceHash(new Uint8Array([0xe9, 1, 2, 0xff])));
  await ESPLoader.prototype.writeFlash.call(loader, options);
  assert.ok(calls.includes('Hash of data verified.'));
  assert.deepEqual(calls.find(Array.isArray), [0, 4]);
});
test('real library rejects device MD5 mismatch', async () => {
  const { loader, options } = fixture('00000000000000000000000000000000');
  await assert.rejects(ESPLoader.prototype.writeFlash.call(loader, options), /MD5.*does not match/);
});
test('device verification failure is not treated as success', async () => {
  const { loader, options } = fixture('');
  loader.flashMd5sum = async () => { throw new Error('verification timeout'); };
  await assert.rejects(ESPLoader.prototype.writeFlash.call(loader, options), /verification timeout/);
});
