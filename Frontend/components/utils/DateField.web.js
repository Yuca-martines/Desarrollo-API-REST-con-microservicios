import React from 'react';

function getToday() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

export default function DateField({ value, onChange }) {
  return (
    <input
      type="date"
      value={value}
      max={getToday()}
      onChange={(event) => onChange(event.target.value)}
      aria-label="Fecha de nacimiento"
      style={{
        boxSizing: 'border-box',
        width: '100%',
        height: 48,
        border: '1px solid #DDE0E4',
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        color: '#202124',
        paddingLeft: 14,
        paddingRight: 14,
        fontSize: 15,
      }}
    />
  );
}
