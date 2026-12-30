// Adapted from QuinntyneBrown/ride-one · MIT License · Copyright (c) 2026 Quinntyne Brown
// Full notice in public-sites/spin/index.tsx. Independent of Echelon Fitness and GCN.
export const title = "Intervals to the Beat";
const segments = [
  ["warm-up", 150, 14, 80],
  ["work", 45, 19, 70],
  ["recover", 30, 14, 90],
  ["work", 75, 21, 80],
  ["recover", 60, 13, 90],
  ["work", 30, 21, 74],
  ["recover", 30, 13, 90],
  ["work", 30, 21, 74],
  ["recover", 30, 13, 90],
  ["work", 30, 21, 74],
  ["recover", 30, 13, 90],
  ["work", 30, 22, 65],
  ["recover", 30, 11, 90],
  ["work", 30, 22, 65],
  ["recover", 30, 11, 90],
  ["work", 30, 22, 65],
  ["recover", 30, 11, 90],
  ["work", 15, 24, 70],
  ["work", 30, 21, 90],
  ["recover", 30, 11, 90],
  ["work", 15, 24, 70],
  ["work", 30, 21, 90],
  ["recover", 30, 11, 90],
  ["work", 20, 22, 110],
  ["recover", 20, 11, 90],
  ["work", 20, 22, 110],
  ["recover", 20, 11, 90],
  ["work", 20, 22, 110],
  ["recover", 20, 11, 90],
  ["work", 20, 22, 110],
  ["recover", 20, 11, 90],
  ["work", 20, 22, 110],
  ["cool-down", 150, 11, 81],
] as const;
let end = 0;
export const plan = segments.map(([kind, duration, level, rpm]) => ({
  kind,
  duration,
  level,
  rpm,
  end: (end += duration),
}));
export const duration = plan[plan.length - 1].end;
export const scale = (level: number, intensity: number) =>
  Math.min(32, Math.max(1, Math.round(level * (1 + (intensity - 5) / 10))));
export const estimate = (rpm: number, level: number) =>
  Math.max(0, Math.round(rpm * (0.55 + level * 0.155)));
export const mapLevel = (
  level: number,
  min: number,
  max: number,
  step: number,
) =>
  Math.min(
    max,
    min + Math.round(((level - 1) * (max - min)) / 31 / step) * step,
  );

export type Sample = { speed?: number; cadence?: number; power?: number };
export function decode(view: DataView) {
  if (view.byteLength < 2) return null;
  const flags = view.getUint16(0, true) ^ 1;
  let offset = 2;
  const sample: Sample = {};
  for (const [bit, size] of [2, 2, 2, 2, 3, 2, 2, 2, 5, 1, 1, 2, 2].entries()) {
    if (!(flags & (1 << bit))) continue;
    if (offset + size > view.byteLength) return null;
    if (bit === 0) sample.speed = view.getUint16(offset, true) / 100;
    if (bit === 2) sample.cadence = view.getUint16(offset, true) / 2;
    if (bit === 6) sample.power = view.getInt16(offset, true);
    offset += size;
  }
  return sample;
}
const service = "00001826-0000-1000-8000-00805f9b34fb";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export async function pair(
  receive: (s: Sample) => void,
  lost: () => void,
  previous?: any,
) {
  const bluetooth = (navigator as Navigator & { bluetooth?: any }).bluetooth;
  if (!window.isSecureContext || !bluetooth)
    throw Error(
      "Web Bluetooth unavailable. Use a supported secure browser or the simulator.",
    );
  const device =
    previous ??
    (await bluetooth.requestDevice({ filters: [{ services: [service] }] }));
  let active = true,
    point: any,
    data: any,
    last = 0,
    revision = 0;
  let pending: ((v?: DataView) => void) | undefined;
  const response = () => pending?.(point.value);
  const notify = () => {
    const sample = decode(data.value);
    if (sample) receive(sample);
  };
  function close() {
    active = false;
    device.removeEventListener("gattserverdisconnected", disconnect);
    data?.removeEventListener("characteristicvaluechanged", notify);
    point?.removeEventListener("characteristicvaluechanged", response);
    pending?.();
    if (device.gatt.connected) device.gatt.disconnect();
  }
  function disconnect() {
    if (active) {
      close();
      lost();
    }
  }
  function command(...bytes: number[]) {
    return new Promise<void>((resolve, reject) => {
      if (!active) return reject(Error("Disconnected"));
      const timer = setTimeout(() => pending?.(), 3500);
      pending = (v) => {
        if (
          v &&
          (v.byteLength < 3 ||
            v.getUint8(0) !== 128 ||
            v.getUint8(1) !== bytes[0])
        )
          return;
        pending = undefined;
        clearTimeout(timer);
        if (v?.getUint8(2) === 1) resolve();
        else
          reject(
            Error("Bike did not confirm control. Check resistance manually."),
          );
      };
      const fail = pending;
      Promise.resolve()
        .then(() => {
          if (active)
            return point.writeValueWithResponse(Uint8Array.from(bytes));
        })
        .catch(() => fail === pending && fail());
    });
  }
  try {
    const server = await device.gatt.connect();
    device.addEventListener("gattserverdisconnected", disconnect);
    const ftms = await server.getPrimaryService(service);
    data = await ftms.getCharacteristic(0x2ad2);
    data.addEventListener("characteristicvaluechanged", notify);
    await data.startNotifications();
    let range: number[] | undefined;
    try {
      const characteristic = await ftms.getCharacteristic(0x2ad6);
      const v = await characteristic.readValue();
      const min = v.getInt16(0, true),
        max = v.getInt16(2, true),
        step = v.getUint16(4, true) || 1;
      if (max <= min) throw Error();
      point = await ftms.getCharacteristic(0x2ad9);
      point.addEventListener("characteristicvaluechanged", response);
      await point.startNotifications();
      await command(0);
      range = [min, max, step];
    } catch {
      /* Telemetry-only bikes can be ridden with manual resistance. */
    }
    if (!active) throw Error("Bike disconnected");
    let queue = Promise.resolve();
    async function send(level: number) {
      if (!range || !active) return;
      const raw = mapLevel(level, range[0], range[1], range[2]);
      last = level;
      await command(4, raw & 255, raw >> 8);
    }
    return {
      device,
      manual: !range,
      cancel() {
        revision++;
      },
      target(level: number) {
        const id = ++revision;
        queue = queue
          .then(() => (id === revision ? send(level) : undefined))
          .catch(disconnect);
      },
      async release() {
        revision++;
        try {
          await queue;
          for (let n = last - 1; active && n >= 4; n--) {
            await wait(110);
            await send(n);
          }
          return active;
        } catch {
          return false;
        } finally {
          close();
        }
      },
    };
  } catch (e) {
    close();
    throw e;
  }
}

const key = "spin.record";
export function records() {
  const raw = localStorage.getItem(key);
  if (raw === null) return { rides: 0, best: 0, last: 0 };
  const { rides, best, last } = JSON.parse(raw);
  if (
    !Number.isSafeInteger(rides) ||
    rides < 0 ||
    ![best, last].every((n) => Number.isFinite(n) && n >= 0) ||
    last > best
  )
    throw Error();
  return { rides, best, last };
}
export function save(kj: number) {
  const { rides, best } = records();
  const result = {
    rides: Math.min(Number.MAX_SAFE_INTEGER, rides + 1),
    best: Math.max(best, kj),
    last: kj,
  };
  localStorage.setItem(key, JSON.stringify(result));
  return result;
}
