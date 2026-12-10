export function signed(v: number, digits = 2) {
  const rounded = Number(v.toFixed(digits));
  return (rounded > 0 ? "+" : rounded < 0 ? "−" : "") + Math.abs(rounded).toFixed(digits);
}

export const formatP = (p: number) => (p < 0.001 ? "< 0.001" : p.toFixed(3));

export const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);