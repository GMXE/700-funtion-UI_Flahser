# 700 Function UI Flasher

A USB firmware installer hosted on GitHub Pages. Open the page in desktop Chrome or Edge, connect the device, confirm the installation notice, and select its serial port. No Git or Python installation is required for users.

**[Open the installer](https://gmxe.github.io/700-funtion-UI_Flahser/)**

## Supported device and firmware

- ESP32-C6 with the corresponding 700 Function ST7789 320 × 170 board. Detecting the chip does not verify the board or screen wiring.
- The firmware is extracted from the tested **700 Function UI Flasher v1.2.1 macOS arm64 app**. v1.2.1 identifies the desktop flasher; the firmware version is not independently labeled.
- Size: 763,888 bytes.
- SHA-256: `66f5ab2720fba7d578e426703bc0f6be0064a43eeecb9b0192e1af8e175a78da`.
- The merged image is written at `0x0`. Its embedded partition table places the factory application at `0x10000`.
- **Installation erases the entire flash, including settings and presets.** Preserving device data is not supported.

Desktop testing does not validate browser flashing. Hardware acceptance testing is still required.

## Local development

Requires Node.js 22+ and Python 3.

```sh
npm ci
npm run dev
```

Open the localhost URL shown in the terminal. To build and preview the production site:

```sh
npm run build
npm run preview
```

The build verifies the firmware hash, size, chip IDs, embedded partition table, and flash mapping. The browser also checks the downloaded firmware size, chip ID, and SHA-256 before enabling installation.

The installer component is bundled with the site and does not depend on a runtime CDN. Page diagnostics show preparation checks; actual flash progress and results appear in the ESP Web Tools dialog.

## Deployment

In repository **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. Pushing to `main` runs `.github/workflows/deploy.yml` to validate, build, and deploy. The workflow can also be started manually from Actions.

Relative asset paths support deployment under the repository URL. Only `dist` is published.

## Hardware acceptance checklist

- [ ] macOS Chrome / Edge: connect, erase, write, and restart an ESP32-C6.
- [ ] Windows Chrome / Edge: repeat the installation and verify any required serial driver.
- [ ] Check the screen, buttons, encoder, and preset saving after installation.
- [ ] Verify recovery after cancelling port selection, a busy port, a failed connection, or a disconnected cable.
- [ ] Verify that an unsupported chip is rejected before writing.
- [ ] Verify that unsupported browsers and insecure HTTP pages cannot start installation.

## Updating firmware

Create a new immutable version directory containing the firmware, `manifest.json`, and `release.json`. Update the references in the page, application code, and validation script. Use the actual image's embedded partition table to determine addresses.

Keep firmware versions distinct from desktop flasher versions. Do not replace a published binary while retaining its previous hash. Complete build checks and hardware testing before release.

The site does not currently host the macOS app. A verified ZIP can be added to GitHub Releases if needed.

## License

See [LICENSE](LICENSE) for the project license. [ESP Web Tools](https://github.com/esphome/esp-web-tools) 10.5.2 is licensed under Apache-2.0; a copy is included in `public/licenses/esp-web-tools.txt`. Dependency versions are pinned in `package-lock.json`.
