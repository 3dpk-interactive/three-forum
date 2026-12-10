/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */

import { useRef } from "react";
import "../styles/sliderInput.css";

const Slider = ({value = "100", min = "0", max = "100", step = "1"}) => {

    const numberValueRef = useRef()
    const sliderValueRef = useRef()

    const handleRangeOnInput = (e) => {
        numberValueRef.current.value = e.target.value
    }
    const handleNumberOnInput = (e) => {
        if(e.target.value > max){
            e.target.value = max
        }
        if(e.target.value < min){
            e.target.value = min
        }
        if(!e.target.value){
            sliderValueRef.current.value = 0
        }
        else{

            sliderValueRef.current.value = e.target.value
        }
    }

    return (
        <div className="sliderContainer">
            <input ref={sliderValueRef} onInput={handleRangeOnInput} type="range" className="rangeInput" defaultValue={value} min={min} max={max} step={step} />
            <div className="ai-tolerance-slider-value">
                {/* <span ref={valueRef} className="">{"100"}%</span> */}
                <input ref={numberValueRef} onInput={handleNumberOnInput} type="number" className="sliderNumberValue" defaultValue={value}/>
                <span className="">%</span>
            </div>
        </div>
    )
}

export { Slider }