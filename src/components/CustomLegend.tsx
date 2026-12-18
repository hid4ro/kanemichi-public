import React from 'react';

const CustomLegend = (props: any) => {
  const { payload } = props;
  if (!payload) return null;

  // Group by row
  // Row 1: Debt, No-interest, Installment
  const row1Keys = ['debtLoan', 'debtNoInterest', 'debtInstallment'];
  const row2Keys = ['balance'];

  const row1 = row1Keys.map(key => payload.find((p: any) => p.dataKey === key)).filter(Boolean);
  const row2 = row2Keys.map(key => payload.find((p: any) => p.dataKey === key)).filter(Boolean);

  return (
    <div className="flex flex-col items-center gap-1.5 mt-4 text-[11px] font-bold">
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        {row1.map((entry: any, index: number) => (
          <div key={`row1-${index}`} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: entry.color }} />
            <span className="text-primary">{entry.value}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        {row2.map((entry: any, index: number) => (
          <div key={`row2-${index}`} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: entry.color }} />
            <span className="text-primary">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CustomLegend;
