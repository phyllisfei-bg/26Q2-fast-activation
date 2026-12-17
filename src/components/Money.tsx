import React from 'react';

/** Large amount with superscript cents — "$1,056" + ".53". */
export const Money: React.FC<{ value: number }> = ({ value }) => {
  const [whole, cents] = value.toFixed(2).split('.');
  return (
    <div className="portfolio-amount">
      ${Number(whole).toLocaleString('en-US')}<sup>.{cents}</sup>
    </div>
  );
};
