import React from "react";

const StatCard = ({ title, value, icon: Icon, color = "purple", description, trend }) => {
  const colorMap = {
    purple: "from-purple-500/10 via-indigo-500/5 to-white border-purple-200 text-purple-700",
    emerald: "from-emerald-500/10 via-teal-500/5 to-white border-emerald-200 text-emerald-700",
    blue: "from-blue-500/10 via-cyan-500/5 to-white border-blue-200 text-blue-700",
    amber: "from-amber-500/10 via-orange-500/5 to-white border-amber-200 text-amber-700",
    rose: "from-rose-500/10 via-pink-500/5 to-white border-rose-200 text-rose-700",
  };

  const currentTheme = colorMap[color] || colorMap.purple;

  return (
    <div className={`p-5 rounded-3xl bg-gradient-to-br ${currentTheme} border shadow-md shadow-indigo-100/30 backdrop-blur-md relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-lg`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-black text-slate-900 mt-1 tracking-tight">{value}</h3>
        </div>
        {Icon && (
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center">
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
      {description && (
        <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5 font-medium">
          {trend && <span className="font-bold text-emerald-600">{trend}</span>}
          {description}
        </p>
      )}
    </div>
  );
};

export default StatCard;
