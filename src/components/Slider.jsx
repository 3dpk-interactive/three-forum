import { useEffect, useState } from "react";
import "../styles/sliderInput.css";

const Slider = ({ value = 90, min = 0, max = 100, step = 1, onChange, disabled = false }) => {
    const [current, setCurrent] = useState(Number(value));

    useEffect(() => setCurrent(Number(value)), [value]);

    const update = (next) => {
        const numeric = Math.min(Number(max), Math.max(Number(min), Number(next)));
        if (!Number.isFinite(numeric)) return;
        setCurrent(numeric);
        onChange?.(numeric);
    };

    return (
        <div className={`sliderContainer${disabled ? " is-disabled" : ""}`}>
            <input
                type="range"
                className="rangeInput"
                value={current}
                min={min}
                max={max}
                step={step}
                disabled={disabled}
                onChange={(event) => update(event.target.value)}
                aria-label="AI filter tolerance"
            />
            <div className="ai-tolerance-slider-value">
                <input
                    type="number"
                    className="sliderNumberValue"
                    value={current}
                    min={min}
                    max={max}
                    step={step}
                    disabled={disabled}
                    onChange={(event) => update(event.target.value)}
                />
                <span>%</span>
            </div>
        </div>
    );
};

export { Slider };
