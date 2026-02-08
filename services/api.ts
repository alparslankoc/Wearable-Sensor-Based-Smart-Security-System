export type SensorData = {
  hr: number;
  fall: boolean;
  inactivity: boolean;
  sos: boolean; // bileklikten gelecek
};

export async function veriGetir(url: string): Promise<SensorData> {
  const res = await fetch(`${url}/data`);
  return await res.json();
}

// Sensörler gelene kadar demo için
export function mockVeri(): SensorData {
  const hr = 55 + Math.floor(Math.random() * 80); // 55-135
  const fall = Math.random() < 0.04;              // %4
  const inactivity = Math.random() < 0.03;        // %3
  const sos = Math.random() < 0.01;               // %1 (demo)
  return { hr, fall, inactivity, sos };
}
