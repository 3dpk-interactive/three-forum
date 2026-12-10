import "../styles/checkboxSwitch.css";

const CheckboxSwitch = ({ checked = true, onChange, disabled = false, label }) => (
    <label className={`checkbox-switch${disabled ? " is-disabled" : ""}`} title={label}>
        <input
            type="checkbox"
            checked={checked}
            disabled={disabled}
            onChange={(event) => onChange?.(event.target.checked)}
            aria-label={label}
        />
        <div className="checkbox-slider-container"></div>
        <span className="checkbox-slider"></span>
    </label>
);

export { CheckboxSwitch };
