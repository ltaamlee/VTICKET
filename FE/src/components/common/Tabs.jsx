import { useState } from "react";

function Tabs({ tabs, defaultTab, activeTab: controlledTab, onChange, className = "" }) {
    const [uncontrolledTab, setUncontrolledTab] = useState(
        defaultTab || tabs[0]?.id
    );
    const activeTab = controlledTab ?? uncontrolledTab;

    const handleChange = (id) => {
        if (controlledTab === undefined) {
            setUncontrolledTab(id);
        }
        onChange?.(id);
    };

    return (
        <div className={`w-full overflow-x-auto border-b border-gray-200 ${className}`}>
            <div className="flex min-w-max items-center gap-1">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => handleChange(tab.id)}
                            disabled={tab.disabled}
                            className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-sm transition-colors ${
                                tab.disabled
                                    ? "cursor-not-allowed border-transparent text-gray-300"
                                    : active
                                    ? "border-blue-500 text-blue-600"
                                    : "border-transparent text-gray-600 hover:text-gray-900"
                            }`}
                        >
                            {Icon && <Icon size={16} strokeWidth={1.8} />}
                            <span>{tab.label}</span>
                            {tab.badge != null && Number(tab.badge) > 0 && (
                                <span
                                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e11d48] text-[10px] font-bold leading-none text-white shadow-sm"
                                    title={`${tab.badge} hồ sơ chờ xử lý`}
                                >
                                    {Number(tab.badge) > 9 ? "9+" : tab.badge}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default Tabs;