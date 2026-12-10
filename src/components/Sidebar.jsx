import { NavLink } from "react-router-dom";
import { CheckboxSwitch } from "./CheckboxSwitch";
import { Slider } from "./Slider";

export default function Sidebar({ categories = [] }) {
	const visible = categories.filter((item) => !item.parent_category_id).slice(0, 18);
	return (
		<aside className="sidebar">
			<div className="side-heading">COMMUNITY</div>
			<NavLink to="/" end>
				Latest
			</NavLink>
			<NavLink to="/top">Top</NavLink>
			<NavLink to="/tags">Tags</NavLink>
			
			<div className="side-heading category-heading">FILTERS</div>
			<div className="sidebar-filters-container">
				{visible.map((category) => (

				<div key={category.id + "Filter"} className="sidebar-filter">
					<div className="">{category.name}</div>
					{/* <input type="checkbox" defaultChecked className="toggle-checkbox-container"></input> */}
					<CheckboxSwitch />
				</div>

				))}
			</div>

			{/* <div className="side-heading category-heading">AI FILTER</div> */}
			<div className="sidebar-filters-container">
				<div key={"AiPostsFilter"} className="sidebar-filter">
					<div className="">AI Posts</div>
					{/* <input type="checkbox" defaultChecked className="toggle-checkbox-container"></input> */}
					<CheckboxSwitch />
				</div>
				<div key={"AiPostsTolerance"} className="sidebar-slider">
					<div className="">AI Filter Tolerance</div>
					{/* <input type="checkbox" defaultChecked className="toggle-checkbox-container"></input> */}
					{/* <CheckboxSwitch /> */}
					<Slider value={"90"} min={"0"} max={"100"} step={"1"} />
				</div>
			</div>
			<div className="sidebar-filters-container">
				<div key={"AiPostsFilter"} className="sidebar-filter">
					<div className="">Mixed AI Posts</div>
					{/* <input type="checkbox" defaultChecked className="toggle-checkbox-container"></input> */}
					<CheckboxSwitch />
				</div>
				<div key={"AiPostsTolerance"} className="sidebar-slider">
					<div className="">Mixed AI Filter Tolerance</div>
					{/* <input type="checkbox" defaultChecked className="toggle-checkbox-container"></input> */}
					{/* <CheckboxSwitch /> */}
					<Slider value={"90"} min={"0"} max={"100"} step={"1"} />
				</div>
			</div>


			<div className="side-heading category-heading">CATEGORIES</div>
			{visible.map((category) => (
				<NavLink key={category.id} to={`/c/${category.slug}/${category.id}`}>
					<i style={{ background: `#${category.color || "888888"}` }} />
					{category.name}
				</NavLink>
			))}
			<a href="https://discourse.threejs.org/" target="_blank" rel="noreferrer" className="source-link">
				Original Three.js forum ↗
			</a>
		</aside>
	);
}
