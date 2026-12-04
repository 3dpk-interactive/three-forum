/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */

import "../styles/checkboxSwitch.css";

const CheckboxSwitch = () => {

    return (
        <label className="checkbox-switch">
            <input type="checkbox" defaultChecked />
            <div className="checkbox-slider-container"></div>
            <span className="checkbox-slider"></span>
        </label>
    )
}

export { CheckboxSwitch }