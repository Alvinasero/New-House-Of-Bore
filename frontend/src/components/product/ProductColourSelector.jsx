import React from 'react';

const swatchColours = { Black: '#24231f', White: '#fffefa', Beige: '#d9cbb4', Brown: '#79533e', Olive: '#686d53' };

export default function ProductColourSelector({ colours, selectedColour, onSelect, isColourAvailable }) {
  if (!colours.length) return null;
  return (
    <fieldset className="product-option-group">
      <legend>Colour <span>{selectedColour ? `- ${selectedColour}` : '- Choose a colour'}</span></legend>
      <div className="product-colour-options">
        {colours.map((colour) => {
          const available = isColourAvailable(colour);
          return <button key={colour} type="button" className={`product-colour-swatch ${selectedColour === colour ? 'is-selected' : ''} ${!available ? 'is-unavailable' : ''}`} style={{ '--swatch-color': swatchColours[colour] ?? '#a7a39a' }} onClick={() => onSelect(colour)} disabled={!available} aria-label={`${colour}${available ? '' : ', out of stock'}`} aria-pressed={selectedColour === colour} title={available ? colour : `${colour} - out of stock`}><span /></button>;
        })}
      </div>
    </fieldset>
  );
}
