import React from 'react';
import styles from './Switch.module.css';

interface SwitchProps {
  checked: boolean;
  onToggle: (checked: boolean) => void;
  id?: string;
  disabled?: boolean;
  className?: string;
  // Props de accesibilidad útiles cuando el label está separado
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

const Switch: React.FC<SwitchProps> = ({ 
  checked, 
  onToggle, 
  id,
  disabled = false,
  className = '',
  ...rest
}) => {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onToggle(!checked)}
      className={`${styles.switch} ${className}`}
      {...rest}
    >
      <span className={styles.switch__slider} />
    </button>
  );
};

export default Switch;
