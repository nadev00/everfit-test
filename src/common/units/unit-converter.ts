import { AppErrors } from '../exceptions/app.exception';
import { WeightUnit } from '../constants';

interface UnitDefinition {
  toKg: number;
  label: string;
}

const WEIGHT_UNITS: Record<string, UnitDefinition> = {
  [WeightUnit.KG]: { toKg: 1, label: 'Kilograms' },
  [WeightUnit.LB]: { toKg: 0.453592, label: 'Pounds' },
};

export class UnitConverter {
  static toKg(value: number, unit: string): number {
    const def = WEIGHT_UNITS[unit.toLowerCase()];
    if (!def) {
      throw AppErrors.invalidUnit(unit, UnitConverter.supportedUnits());
    }
    return value * def.toKg;
  }

  static fromKg(valueKg: number, targetUnit: string): number {
    const def = WEIGHT_UNITS[targetUnit.toLowerCase()];
    if (!def) {
      throw AppErrors.invalidUnit(targetUnit, UnitConverter.supportedUnits());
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
