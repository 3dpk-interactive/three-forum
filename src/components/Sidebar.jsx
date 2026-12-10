import { NavLink } from "react-router-dom";
import { CheckboxSwitch } from "./CheckboxSwitch.jsx";
import { Slider } from "./Slider.jsx";

export default function Sidebar({
    categories = [],
    enabledCategoryIds,
    onToggleCategory,
    showAiPosts = true,
    onShowAiPostsChange,
    aiTolerance = 90,
    onAiToleranceChange,
    showMixedAiPosts = true,
    onShowMixedAiPostsChange,
    mixedAiTolerance = 90,
    onMixedAiToleranceChange
}) {
    const visible = categories.filter((item) => !item.parent_category_id);
    const filterCategories = categories;

    return (
        <aside className="sidebar">
            <div className="side-heading">COMMUNITY</div>
            <NavLink to="/" end>Latest</NavLink>
            <NavLink to="/top">Top</NavLink>
            <NavLink to="/tags">Tags</NavLink>

            <div className="side-heading category-heading">CATEGORY FILTERS</div>
            <div className="sidebar-filters-container">
                {filterCategories.map((category) => (
                    <div key={category.id} className="sidebar-filter">
                        <div className="sidebar-category-name">
                            <i style={{ background: `#${category.color || "888888"}` }} />
                            {category.name}
                        </div>
                        <CheckboxSwitch
                            label={`Show ${category.name}`}
                            checked={enabledCategoryIds?.has(category.id) ?? true}
                            onChange={() => onToggleCategory?.(category.id)}
                        />
                    </div>
                ))}
            </div>

            <div className="side-heading category-heading">AI FILTERS</div>
            <div className="sidebar-filters-container">
                <div className="sidebar-filter">
                    <div>AI Posts</div>
                    <CheckboxSwitch checked={showAiPosts} onChange={onShowAiPostsChange} label="AI Posts filter" />
                </div>
                <div className="sidebar-slider">
                    <div>AI Filter Tolerance</div>
                    <Slider value={aiTolerance} onChange={onAiToleranceChange} disabled={showAiPosts} />
                </div>
            </div>

            <div className="sidebar-filters-container">
                <div className="sidebar-filter">
                    <div>Mixed AI Posts</div>
                    <CheckboxSwitch checked={showMixedAiPosts} onChange={onShowMixedAiPostsChange} label="Mixed AI Posts filter" />
                </div>
                <div className="sidebar-slider">
                    <div>Mixed AI Filter Tolerance</div>
                    <Slider value={mixedAiTolerance} onChange={onMixedAiToleranceChange} disabled={showMixedAiPosts} />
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
