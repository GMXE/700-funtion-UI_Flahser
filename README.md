# 700 Function UI Flasher

Install firmware on your 700 Function device over USB using desktop Chrome or Edge.

**[Open the flasher](https://gmxe.github.io/700-funtion-UI_Flahser/)**

Firmware is distributed separately. Download your firmware from the provided cloud-drive link, then select it in the flasher. This repository does not include firmware.

## How to flash

1. Connect your device with a USB data cable.
2. Click **Connect**, select the serial port, and wait for **Chip model** to appear.
3. Click **Browse…** and select the merged `.bin` firmware for your board.
4. Leave **Erase** unchecked, or check it if you want to erase the entire flash before installing.
5. Click **Install firmware**. Keep USB connected and follow the progress bar and log until writing and verification finish. The tool then requests a device restart.

Use a merged firmware image, not a standalone application `.bin`.

## Erase option

**Erase is unchecked by default.** Checking it deletes all device settings and presets before writing. Leaving it unchecked skips full-flash erase, but data in the written area may still be overwritten.

## Troubleshooting

- **No serial port:** try another USB data cable or USB port.
- **Port busy:** close other flashers and serial monitors.
- **Cannot connect:** hold **BOOT**, briefly press **RESET**, release **BOOT**, then reconnect.
- **No restart after flashing:** press **RESET** or reconnect USB.

## License

[MIT](LICENSE). Third-party license copies are included in [public/licenses](public/licenses).
