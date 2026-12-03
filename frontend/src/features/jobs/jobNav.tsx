import { NavLink, useParams } from "react-router-dom";
import { cn } from "../../shared/lib/cn";

export function JobNav() {
  const { jobId } = useParams();
  const items = [
    { to: `/vagas/${jobId}`, label: "Visão geral", end: true },
    { to: `/vagas/${jobId}/curriculos`, label: "Currículos" },
    { to: `/vagas/${jobId}/analises`, label: "Análises" },
    { to: `/vagas/${jobId}/ranking`, label: "Ranking" },
    { to: `/vagas/${jobId}/dashboard`, label: "Dashboard" },
    { to: `/vagas/${jobId}/comparacao`, label: "Comparação" },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              "rounded-full px-3 py-1.5 text-sm font-medium",
              isActive ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </div>
  );
}
