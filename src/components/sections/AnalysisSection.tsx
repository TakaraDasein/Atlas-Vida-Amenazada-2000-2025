import { memo } from "react"
import { INCOME_LABEL, nameEs } from "@/lib/forest"
import { indicatorById, textColor, fmtNum } from "@/lib/indicators"
import { INCOME_COLS, PRESSURE, byIncome, incomeGap, pressure } from "@/lib/analysis"

/** Dos lecturas cruzadas de todos los indicadores: brecha por ingreso y países con presión simultánea. */
function AnalysisSection({ onSelect, selected }: { onSelect: (iso3: string) => void; selected: string | null }) {
  const top = pressure.slice(0, 15)
  return (
    <section className="grid lg:grid-cols-2 gap-6">
      <div className="panel p-5">
        <h2 className="h2">Quien emite no es quien sufre</h2>
        <p className="sub">
          Mediana de cada grupo de ingreso del Banco Mundial. Un habitante de un país de ingreso alto emite
          <b className="text-cream"> {fmtNum(incomeGap.co2, 0)} veces más CO₂</b> que uno de ingreso bajo
          ({fmtNum(incomeGap.cons, 0)} veces más si se cuenta lo que importa). En los países de ingreso bajo el aire contaminado mata
          <b className="text-cream"> {fmtNum(incomeGap.air, 1)} veces más</b> y el agua insegura <b className="text-cream">{fmtNum(incomeGap.water, 0)} veces más</b>.
        </p>
        <div className="overflow-x-auto mt-3">
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-moss-300">
                <th className="text-left font-normal py-1">Grupo</th>
                {INCOME_COLS.map(id => <th key={id} className="text-right font-normal px-1" title={indicatorById[id].title}>{indicatorById[id].label}</th>)}
              </tr>
            </thead>
            <tbody>
              {byIncome.map(g => (
                <tr key={g.k} className="border-t border-white/5">
                  <td className="py-1.5">{INCOME_LABEL[g.k]} <span className="text-moss-400">· {g.n}</span></td>
                  {INCOME_COLS.map(id => {
                    const v = g.med[id], ind = indicatorById[id]
                    return <td key={id} className="text-right px-1" style={{ color: v == null ? undefined : textColor(ind.color(v)) }}>{ind.fmt(v)}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[10px] text-moss-400 mt-2">Columnas: CO₂ por habitante y por consumo (t), cambio de bosque (pp), PM2,5 (µg/m³), muertes por aire y por agua (por 100 000).</p>
      </div>

      <div className="panel p-5">
        <h2 className="h2">Donde se acumulan las presiones</h2>
        <p className="sub">
          Cuántos de los {PRESSURE.length} indicadores de daño ponen al país en el 20 % peor: pérdida de bosque, deforestación permanente,
          especies amenazadas, deterioro de la Lista Roja, poca tierra protegida, PM2,5 y muertes por aire y agua.
          No es un índice: se cuentan coincidencias, sin sumar valores.
        </p>
        <ul className="mt-3 space-y-1">
          {top.map(p => (
            <li key={p.r.iso3}>
              <button type="button" onClick={() => onSelect(p.r.iso3)}
                className={`w-full flex items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-white/5 ${selected === p.r.iso3 ? "bg-white/10" : ""}`}>
                <span className="text-sm w-36 truncate">{nameEs(p.r)}</span>
                <span className="flex gap-0.5 flex-1" aria-label={`${p.hits.length} de ${p.n} indicadores`}>
                  {PRESSURE.map(id => {
                    const ind = indicatorById[id], hit = p.hits.includes(id)
                    return <span key={id} title={ind.title} className="h-4 flex-1 rounded-sm grid place-items-center"
                      style={{ background: hit ? "#e0795b" : "rgba(255,255,255,0.06)" }}>
                      <ind.icon className="w-2.5 h-2.5" style={{ color: hit ? "#0b1f17" : "#6f8f7c" }} aria-hidden />
                    </span>
                  })}
                </span>
                <span className="text-xs tabular-nums text-moss-300 w-8 text-right">{p.hits.length}/{p.n}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default memo(AnalysisSection)
