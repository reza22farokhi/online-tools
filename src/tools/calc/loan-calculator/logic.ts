export interface LoanInput {
  principal: number;
  annualRate: number;
  termMonths: number;
  extraMonthlyPayment?: number;
}

export interface AmortizationRow {
  month: number;
  openingBalance: number;
  payment: number;
  principalPaid: number;
  interestPaid: number;
  closingBalance: number;
}

export interface LoanPlan {
  regularPayment: number;
  firstPayment: number;
  payoffMonths: number;
  totalInterest: number;
  totalPaid: number;
  interestSaved: number;
  monthsSaved: number;
  schedule: AmortizationRow[];
}

const roundMoney = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

export function calculateMonthlyPayment(principal: number, annualRate: number, termMonths: number): number {
  validateLoanInput({ principal, annualRate, termMonths });
  const monthlyRate = annualRate / 1200;
  if (monthlyRate === 0) return Math.max(0.01, roundMoney(principal / termMonths));
  const factor = Math.pow(1 + monthlyRate, -termMonths);
  return Math.max(0.01, roundMoney((principal * monthlyRate) / (1 - factor)));
}

function buildSchedule(principal: number, annualRate: number, termMonths: number, regularPayment: number, extraMonthlyPayment: number): AmortizationRow[] {
  const monthlyRate = annualRate / 1200;
  const rows: AmortizationRow[] = [];
  let balance = roundMoney(principal);

  for (let month = 1; month <= termMonths && balance > 0; month += 1) {
    const openingBalance = balance;
    const interestPaid = roundMoney(openingBalance * monthlyRate);
    const amountDue = roundMoney(openingBalance + interestPaid);
    const plannedPayment = roundMoney(regularPayment + extraMonthlyPayment);
    const payment = month === termMonths ? amountDue : Math.min(amountDue, plannedPayment);
    const principalPaid = roundMoney(Math.max(0, payment - interestPaid));
    if (principalPaid <= 0) throw new RangeError('The payment must exceed monthly interest at the selected precision.');
    balance = roundMoney(Math.max(0, openingBalance - principalPaid));

    rows.push({
      month,
      openingBalance,
      payment: roundMoney(payment),
      principalPaid,
      interestPaid,
      closingBalance: balance
    });
  }

  if (balance > 0.01) {
    throw new RangeError('The selected payment does not amortize the loan within the term.');
  }

  return rows;
}

function summarize(schedule: AmortizationRow[]): Pick<LoanPlan, 'firstPayment' | 'payoffMonths' | 'totalInterest' | 'totalPaid'> {
  return {
    firstPayment: schedule[0]?.payment ?? 0,
    payoffMonths: schedule.length,
    totalInterest: roundMoney(schedule.reduce((sum, row) => sum + row.interestPaid, 0)),
    totalPaid: roundMoney(schedule.reduce((sum, row) => sum + row.payment, 0))
  };
}

export function validateLoanInput(input: LoanInput): void {
  const { principal, annualRate, termMonths, extraMonthlyPayment = 0 } = input;
  if (!Number.isFinite(principal) || principal < 0.01 || principal > 1_000_000_000_000) {
    throw new RangeError('Principal must be greater than zero and within the supported limit.');
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 1000) {
    throw new RangeError('Annual interest rate must be between 0 and 1000 percent.');
  }
  if (!Number.isInteger(termMonths) || termMonths < 1 || termMonths > 1200) {
    throw new RangeError('Loan term must be a whole number between 1 and 1200 months.');
  }
  if (!Number.isFinite(extraMonthlyPayment) || extraMonthlyPayment < 0 || extraMonthlyPayment > 1_000_000_000_000) {
    throw new RangeError('Extra monthly payment must be zero or greater and within the supported limit.');
  }
}

export function calculateLoan(input: LoanInput): LoanPlan {
  validateLoanInput(input);
  const extra = input.extraMonthlyPayment ?? 0;
  const regularPayment = calculateMonthlyPayment(input.principal, input.annualRate, input.termMonths);
  const baselineSchedule = buildSchedule(input.principal, input.annualRate, input.termMonths, regularPayment, 0);
  const schedule = extra > 0
    ? buildSchedule(input.principal, input.annualRate, input.termMonths, regularPayment, extra)
    : baselineSchedule;
  const baseline = summarize(baselineSchedule);
  const actual = summarize(schedule);

  return {
    regularPayment,
    ...actual,
    interestSaved: roundMoney(Math.max(0, baseline.totalInterest - actual.totalInterest)),
    monthsSaved: Math.max(0, baseline.payoffMonths - actual.payoffMonths),
    schedule
  };
}
