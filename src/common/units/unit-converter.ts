// src/common/units/unit-converter.ts
interface UnitDefinition {
  toKg: number;
  label: string;
}

const WEIGHT_UNITS: Record<string, UnitDefinition> = {
  kg: { toKg: 1, label: 'Kilograms' },
  lb: { toKg: 0.453592, label: 'Pounds' },
};

export class UnitConverter {
  static toKg(value: number, unit: string): number {
    const def = WEIGHT_UNITS[unit.toLowerCase()];
    if (!def) {
      throw new Error(
        `Invalid unit '${unit}'. Supported: ${UnitConverter.supportedUnits().join(', ')}`,
      );
    }
    return value * def.toKg;
  }

  static fromKg(valueKg: number, targetUnit: string): number {
    const def = WEIGHT_UNITS[targetUnit.toLowerCase()];
    if (!def) {
      throw new Error(
        `Invalid unit '${targetUnit}'. Supported: ${UnitConverter.supportedUnits().join(', ')}`,
      );
    }
    return valueKg / def.toKg;
  }

  static isValidUnit(unit: string): boolean {
    return unit.toLowerCase() in WEIGHT_UNITS;
  }

  static supportedUnits(): string[] {
    return Object.keys(WEIGHT_UNITS);
  }
}
