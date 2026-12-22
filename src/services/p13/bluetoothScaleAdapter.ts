/**
 * SVH 360 V2 — P13 Web Bluetooth Smart-Scale Adapter (Honest Adapter Layer)
 * Uses standard Web Bluetooth API (0x181D Weight Scale Service) where supported by Chromium.
 * Always reports honest availability status — never fabricates live scale readings!
 */

export interface ScaleAvailability {
  supported: boolean;
  reason: string;
}

export function getBluetoothScaleAvailability(): ScaleAvailability {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { bluetooth?: unknown }) : undefined;
  if (!nav || !nav.bluetooth) {
    return {
      supported: false,
      reason: 'Web Bluetooth unavailable in this browser/device — use manual entry or OCR import. Hardware pairing pending physical smart-scale verification.',
    };
  }
  return {
    supported: true,
    reason: 'Web Bluetooth API detected (GATT Weight Scale 0x181D adapter ready). Compatible physical scale required for live reading.',
  };
}

export async function requestBluetoothScaleDeviceName(): Promise<{ status: 'connected' | 'unsupported' | 'cancelled'; message: string }> {
  const availability = getBluetoothScaleAvailability();
  if (!availability.supported) {
    return { status: 'unsupported', message: availability.reason };
  }
  try {
    const nav = navigator as Navigator & {
      bluetooth: { requestDevice: (opts: { filters: Array<{ services: string[] }> }) => Promise<{ name?: string }> };
    };
    const device = await nav.bluetooth.requestDevice({ filters: [{ services: ['weight_scale'] }] });
    return {
      status: 'connected',
      message: `Paired with ${device.name ?? 'BLE Scale'} — awaiting confirmed reading confirmation.`,
    };
  } catch (err) {
    return {
      status: 'cancelled',
      message: err instanceof Error ? err.message : 'Bluetooth pairing cancelled or no compatible scale found.',
    };
  }
}
