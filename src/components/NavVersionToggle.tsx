import React from 'react';
import { setNavVersion, useNavVersion } from '../hooks/useNavVersion';

/** Prototype control — switches the side nav between the current and redesigned versions. */
export const NavVersionToggle: React.FC = () => {
  const v = useNavVersion();
  return (
    <div className="nav-version-toggle" role="group" aria-label="Side nav version">
      {(['classic', 'new'] as const).map(id => (
        <button key={id} className={v === id ? 'active' : ''} onClick={() => setNavVersion(id)}>
          <span className="nvt-full">{id === 'classic' ? 'Current' : 'New'}</span><span className="nvt-short">{id === 'classic' ? 'Old' : 'New'}</span>
        </button>
      ))}
    </div>
  );
};
