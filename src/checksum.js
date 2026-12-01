import { md5 } from '@noble/hashes/legacy.js';
import { bytesToHex } from '@noble/hashes/utils.js';

// esptool-js invokes this on the exact padded image it writes to flash.
export const firmwareMD5 = (image) => bytesToHex(md5(image));
