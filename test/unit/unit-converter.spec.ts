// test/unit/unit-converter.spec.ts
import { UnitConverter } from '../../src/common/units/unit-converter';

describe('UnitConverter', () => {
  describe('toKg', () => {
    it('returns same value for kg', () => {
      expect(UnitConverter.toKg(100, 'kg')).toBe(100);
    });

    it('converts lb to kg', () => {
      expect(UnitConverter.toKg(100, 'lb')).toBeCloseTo(45.3592, 4);
    });

    it('throws for unsupported unit', () => {
      expect(() => UnitConverter.toKg(100, 'stone')).toThrow(
        "Invalid unit 'stone'. Supported: kg, lb",
      );
    });

    it('handles zero weight', () => {
      expect(UnitConverter.toKg(0, 'lb')).toBe(0);
    });

    it('is case-insensitive', () => {
      expect(UnitConverter.toKg(100, 'LB')).toBeCloseTo(45.3592, 4);
    });
  });

  describe('fromKg', () => {
    it('returns same value for kg', () => {
      expect(UnitConverter.fromKg(100, 'kg')).toBe(100);
    });

    it('converts kg to lb', () => {
      expect(UnitConverter.fromKg(45.3592, 'lb')).toBeCloseTo(100, 0);
    });
  });

  describe('isValidUnit', () => {
    it('returns true for kg', () => {
      expect(UnitConverter.isValidUnit('kg')).toBe(true);
    });

    it('returns true for lb', () => {
      expect(UnitConverter.isValidUnit('lb')).toBe(true);
    });

    it('returns false for unknown', () => {
      expect(UnitConverter.isValidUnit('stone')).toBe(false);
    });

    it('is case-insensitive', () => {
      expect(UnitConverter.isValidUnit('KG')).toBe(true);
    });
  });

  describe('supportedUnits', () => {
    it('returns array of supported units', () => {
      expect(UnitConverter.supportedUnits()).toEqual(
        expect.arrayContaining(['kg', 'lb']),
      );
    });
  });
});
