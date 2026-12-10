/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */

import { useRef } from "react";
import "../styles/sliderInput.css";

const Slider = (value, min, max, step) => {

    const sliderRef = useRef()
    const valueRef = useRef()

    const handleOnInput = (e) => {
        valueRef.current.innerText = `${e.target.value}%`

    }

    return (
        <div className="sliderContainer">
            <input ref={sliderRef} onInput={handleOnInput} type="range" className="rangeInput" defaultValue={value} min={min} max={max} step={step} />
            <div className="ai-tolerance-slider-value">
                <span ref={valueRef} className="">{"100"}%</span>
            </div>
        </div>
    )
}

export { Slider }