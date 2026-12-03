import { describe, expect, it } from 'vitest';
import {
  calculateLoan,
  calculateMonthlyPayment,
  validateLoanInput
} from '../../src/tools/calc/loan-calculator/logic';

describe('calculateMonthlyPayment', () => {
  it('calculates a standard fixed monthly payment', () => {
    expect(calculateMonthlyPayment(100_000, 12, 12)).toBe(8884.88);
  });

  it('splits a zero-interest loan evenly', () => {
    expect(calculateMonthlyPayment(12_000, 0, 12)).toBe(1000);
  });

  it('supports a one-month term', () => {
    expect(calculateMonthlyPayment(1000, 12, 1)).toBe(1010);
  });
});

describe('calculateLoan', () => {
  it('returns a complete schedule that pays off the balance', () => {
    const plan = calculateLoan({ principal: 100_000, annualRate: 12, termMonths: 12 });
    expect(plan.regularPayment).toBe(8884.88);
    expect(plan.schedule).toHaveLength(12);
    expect(plan.schedule.at(-1)?.closingBalance).toBe(0);
    expect(plan.payoffMonths).toBe(12);
    expect(plan.totalPaid).toBeCloseTo(100_000 + plan.totalInterest, 2);
  });

  it('reduces interest and payoff time with recurring extra principal payments', () => {
    const standard = calculateLoan({ principal: 100_000, annualRate: 12, termMonths: 60 });
    const accelerated = calculateLoan({
      principal: 100_000,
      annualRate: 12,
      termMonths: 60,
      extraMonthlyPayment: 1000
    });
    expect(accelerated.payoffMonths).toBeLessThan(standard.payoffMonths);
    expect(accelerated.totalInterest).toBeLessThan(standard.totalInterest);
    expect(accelerated.interestSaved).toBeGreaterThan(0);
    expect(accelerated.monthsSaved).toBeGreaterThan(0);
    expect(accelerated.schedule.at(-1)?.closingBalance).toBe(0);
  });

  it('caps the final payment at the remaining amount due', () => {
    const plan = calculateLoan({
      principal: 1000,
      annualRate: 0,
      termMonths: 12,
      extraMonthlyPayment: 500
    });
    expect(plan.schedule).toHaveLength(2);
    expect(plan.schedule[1].payment).toBe(416.67);
    expect(plan.schedule[1].closingBalance).toBe(0);
  });
});

describe('validateLoanInput', () => {
  it('rejects a zero principal', () => {
    expect(() => validateLoanInput({ principal: 0, annualRate: 5, termMonths: 12 })).toThrow(RangeError);
  });

  it('rejects negative and excessive interest rates', () => {
    expect(() => validateLoanInput({ principal: 1000, annualRate: -1, termMonths: 12 })).toThrow(RangeError);
    expect(() => validateLoanInput({ principal: 1000, annualRate: 1001, termMonths: 12 })).toThrow(RangeError);
  });

  it('requires a whole-number term within supported bounds', () => {
    expect(() => validateLoanInput({ principal: 1000, annualRate: 5, termMonths: 0 })).toThrow(RangeError);
    expect(() => validateLoanInput({ principal: 1000, annualRate: 5, termMonths: 12.5 })).toThrow(RangeError);
    expect(() => validateLoanInput({ principal: 1000, annualRate: 5, termMonths: 1201 })).toThrow(RangeError);
  });

  it('rejects a negative extra payment', () => {
    expect(() => validateLoanInput({
      principal: 1000,
      annualRate: 5,
      termMonths: 12,
      extraMonthlyPayment: -1
    })).toThrow(RangeError);
  });
});
