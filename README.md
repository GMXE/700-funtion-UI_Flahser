# 700 Function UI Flasher

[Open the flasher](https://gmxe.github.io/700-funtion-UI_Flahser/)

A browser-based USB flasher following the desktop app's workflow:

1. Click **Connect**, choose a serial port, and wait for the detected chip model.
2. Click **Browse…** and select a merged `.bin` firmware file from your computer.
3. Check or uncheck **Erase entire flash before installing**.
4. Click **Install firmware** and follow the progress bar and installation log.

Use desktop Chrome or Edge over HTTPS. No Git or Python installation is needed by users. Close other serial tools before connecting. If necessary, hold BOOT and briefly press RESET to enter download mode.

The browser exposes USB vendor/product IDs rather than operating-system port paths such as `/dev/cu.*` or `COM3`. The page displays those IDs and connection status. Chip detection runs on connection; installation is disabled if the firmware chip ID does not match the detected chip.

## Firmware

Select a **merged image** containing the bootloader, partition table, and application. The page writes at `0x0` with a transfer speed of 460800 baud and requires an embedded partition table at `0x8000`. It does not accept standalone application images. Confirm that the firmware matches your board, screen, and wiring; chip detection cannot verify these.

**Erase checked:** the entire flash is erased before writing. Settings and presets are deleted.

**Erase unchecked:** full-flash erase is skipped. Sectors covered by the firmware are still erased and written; settings in that range may be lost. This is not a guarantee of preserving settings.

The existing [bundled firmware](public/firmware/desktop-v1.2.1/merged_firmware.bin) is extracted from the tested **700 Function UI Flasher v1.2.1 macOS arm64 app**, for the corresponding ESP32-C6 / ST7789 320 × 170 board. Download it to your computer and select it with Browse if needed. v1.2.1 is the desktop flasher version, not an independently labeled firmware version.

- Size: 763,888 bytes.
- SHA-256: `66f5ab2720fba7d578e426703bc0f6be0064a43eeecb9b0192e1af8e175a78da`.
- Merged image address: `0x0`; embedded factory application address: `0x10000`.

## Development

Requires Node.js 22+ and Python 3.

```sh
npm ci
npm run dev
```

Open the localhost URL printed in the terminal. Production build:

```sh
npm test
npm run build
npm run preview
```

The build validates the included reference firmware's hash, size, chip IDs, and partition mapping. User-selected files are checked for file size, ESP image header, partition table marker, and chip compatibility. These checks cannot prove that arbitrary firmware is safe or suitable for a board.

The UI uses Espressif's `esptool-js` directly. Chip detection, optional full erase, firmware writing, device-side MD5 verification, progress callbacks, and reset all run in the same page. Progress during writing is reported by the library; full-flash erase uses an indeterminate progress bar.

## Deployment

Select **GitHub Actions** under repository **Settings → Pages → Build and deployment → Source**. Pushes to `main` validate, build, and deploy `.github/workflows/deploy.yml`. Only `dist` is published, with relative asset paths for the repository URL.

## Hardware acceptance

Browser flashing requires physical-device testing, including:

- Connection and chip detection on macOS and Windows Chrome / Edge.
- Installation with full erase checked and unchecked.
- Progress, successful restart, screen, controls, and preset saving.
- Port cancellation, busy ports, unplugging during writing, and retry after reconnecting.
- Rejection of firmware for a different chip.

Desktop app testing does not substitute for browser hardware testing.

## License

See [LICENSE](LICENSE). [esptool-js](https://github.com/espressif/esptool-js) 0.7.1 is licensed under Apache-2.0; its license is included in `public/licenses/esptool-js.txt`. Dependencies are pinned in `package-lock.json`.

## Reset after writing

The page clears DTR, asserts RTS, and calls the library hard-reset release sequence before closing the port. This creates the reset pulse used by the desktop flasher. A successful reset request does not verify that firmware has booted. If resetting fails, the page reports that writing succeeded and asks the user to press RESET or reconnect USB. If the screen remains blank after a manual reset or power cycle, check the selected image, board configuration, and boot log.

## Write verification

After writing, esptool-js calculates MD5 on the device and compares it with the exact padded image sent by the browser. A mismatch or verification error stops the success path before reset. This verifies transfer integrity, not firmware authenticity or board compatibility. Full erase waits for the device command response before writing; it does not read back every erased byte.

MD5 is provided by `@noble/hashes` 2.0.1 (MIT); its license is included in `public/licenses/noble-hashes.txt`.
