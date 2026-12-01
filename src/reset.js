/** Assert reset before esptool-js releases it; after() alone only deasserts RTS. */
export async function resetAfterFlash(loader, transport) {
  // Determine USB behavior before asserting reset: detection may access the chip.
  const usingUsbOtg = await loader.usesUsbOtg();
  await transport.setDTR(false);
  try {
    await transport.setRTS(true);
    await loader.after('hard_reset', usingUsbOtg);
  } catch (error) {
    // Avoid leaving a UART-connected board held in reset after a partial failure.
    try { await transport.setRTS(false); } catch { /* USB may have disconnected. */ }
    throw error;
  }
}
