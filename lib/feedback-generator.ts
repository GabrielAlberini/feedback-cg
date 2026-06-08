import type { TrainerRecord } from "./types"

export interface RegionSummary {
  region: "ES" | "MX"
  regionName: string
  groups: number | null
  students: number | null
  churnCount: number | null
  churnRate: number | null
  trend: number | null
  substitutions: number | null
  screenStudents: number | null
  monthLabel: string
}

const MONTH_NEXT: Record<string, string> = {
  Dec: "enero",
  Diciembre: "enero",
  Enero: "febrero",
  Ene: "febrero",
  Feb: "marzo",
  March: "abril",
  Marzo: "abril",
  April: "mayo",
  Abril: "mayo",
  May: "junio",
  Mayo: "junio",
  June: "julio",
  Junio: "julio",
}

const MONTH_ES: Record<string, string> = {
  Dec: "diciembre",
  Enero: "enero",
  Ene: "enero",
  Feb: "febrero",
  March: "marzo",
  Marzo: "marzo",
  April: "abril",
  Abril: "abril",
  May: "mayo",
  Mayo: "mayo",
  June: "junio",
  Junio: "junio",
}

const META = 6.5

function firstName(full: string): string {
  return full.trim().split(/\s+/)[0] ?? full
}

function fmtPct(n: number | null): string {
  if (n === null) return "0%"
  return `${(Math.round(n * 100) / 100).toString()}%`
}

function fmtNum(n: number | null): string {
  if (n === null) return "0"
  return n.toString()
}

export function summarizeRegion(
  record: TrainerRecord,
  region: "ES" | "MX",
  monthIndex: number,
): RegionSummary {
  const m = record.months[monthIndex]
  return {
    region,
    regionName: region === "ES" ? "España" : "México",
    groups: m?.groupCount ?? null,
    students: m?.studentCount ?? null,
    churnCount: m?.totalChurn ?? null,
    churnRate: m?.churnRate ?? null,
    trend: record.trend,
    substitutions: m?.substitutions ?? null,
    screenStudents: record.screenStudents,
    monthLabel: m?.month ?? "",
  }
}

interface GenerateInput {
  trainerName: string
  es: RegionSummary | null
  mx: RegionSummary | null
  monthLabel: string
}

export function generateFeedback({ trainerName, es, mx, monthLabel }: GenerateInput): string {
  const name = firstName(trainerName)
  const monthName = MONTH_ES[monthLabel] ?? monthLabel.toLowerCase()
  const nextMonth = MONTH_NEXT[monthLabel] ?? "el próximo mes"
  const monthCap = monthName.charAt(0).toUpperCase() + monthName.slice(1)
  const nextCap = nextMonth.charAt(0).toUpperCase() + nextMonth.slice(1)

  const regions = [es, mx].filter((r): r is RegionSummary => r !== null)
  const parts: string[] = []

  // Greeting
  parts.push(`hola, ${name},`)
  parts.push("")
  parts.push(
    `¿Cómo estás? Te acerco el balance de ${monthName} y el diagnóstico de lo que proyectamos para ${nextMonth} para continuar fortaleciendo el camino de tus grupos.`,
  )
  parts.push("")

  // Vínculo y Participación — pick the region that has a screen % value (prefer ES like the example)
  const screenRegion =
    es && es.screenStudents !== null ? es : mx && mx.screenStudents !== null ? mx : null
  if (screenRegion) {
    parts.push("Vínculo y Participación")
    parts.push(
      `En el reporte de ${screenRegion.regionName}, registramos un ${fmtPct(screenRegion.screenStudents)} de alumnos compartiendo pantalla.`,
    )
    parts.push("")
    parts.push(
      "Más allá de ser un recurso técnico, el objetivo es que esta herramienta sea el puente para generar un vínculo real con los chicos. Cuando el alumno se siente visto y motivado en su proceso, el espacio de clase se vuelve fundamental para él. Esa conexión humana es tu mejor herramienta para que los alumnos elijan seguir adelante.",
    )
    parts.push("")
  }

  // Resumen del mes
  parts.push(`Resumen de ${monthCap}`)
  for (const r of regions) {
    const churnTxt =
      r.churnCount !== null && r.churnCount > 0
        ? `${r.churnCount === 1 ? "registramos solo 1 baja" : `tuvimos ${r.churnCount} bajas`} en el periodo (${fmtPct(r.churnRate)})`
        : "no registramos bajas en el periodo (0%)"
    parts.push(
      `${r.regionName} (${r.region}): Con ${fmtNum(r.groups)} grupos y ${fmtNum(r.students)} alumnos, ${churnTxt}.`,
    )
  }
  parts.push("")
  parts.push(
    "Es muy importante recordar que cada alumno que deja el curso es una pérdida importante para la estabilidad y la energía del grupo que venís construyendo.",
  )
  parts.push("")

  // Diagnóstico (Meta 6.5)
  parts.push(`Diagnóstico para ${nextCap} (Meta de estabilidad: ${META})`)

  const trended = regions.filter((r) => r.trend !== null)
  const allBelow = trended.length > 0 && trended.every((r) => (r.trend as number) <= META)
  const allAbove = trended.length > 0 && trended.every((r) => (r.trend as number) > META)

  if (allBelow) {
    parts.push("Al analizar tu evolución, vemos una situación muy sólida y positiva:")
  } else if (allAbove) {
    parts.push("Al analizar tu evolución, detectamos puntos de atención importantes para trabajar:")
  } else {
    parts.push("Al analizar tu evolución, vemos un panorama mixto que vale la pena repasar región por región:")
  }
  for (const r of trended) {
    parts.push(`En ${r.regionName}: Tu balance general de permanencia es de ${fmtNum(r.trend)}.`)
  }
  parts.push("")

  if (allBelow) {
    parts.push(
      `En ${trended.length > 1 ? "ambas regiones" : "esta región"} te encontrás muy por debajo de la meta de ${META}, lo que te sitúa en una situación de mucha comodidad y flexibilidad en tu desempeño. Has logrado mantener una estabilidad excelente y consistente, lo que nos da mucha tranquilidad para encarar ${nextMonth}. El objetivo es simplemente sostener este gran ritmo de cuidado de tus grupos.`,
    )
  } else if (allAbove) {
    parts.push(
      `En ${trended.length > 1 ? "ambas regiones" : "esta región"} te encontrás por encima de la meta de ${META}, lo que nos indica que la estabilidad de tus grupos necesita un foco especial. Te propongo trabajar de cerca la retención y el vínculo con los alumnos este mes para revertir la tendencia y acercarte a la meta en ${nextMonth}.`,
    )
  } else {
    const below = trended.filter((r) => (r.trend as number) <= META).map((r) => r.regionName)
    const above = trended.filter((r) => (r.trend as number) > META).map((r) => r.regionName)
    parts.push(
      `En ${below.join(" y ")} estás por debajo de la meta de ${META}, manteniendo una estabilidad muy buena. En cambio, en ${above.join(" y ")} estás por encima de la meta, así que ahí te propongo poner el foco para cuidar la permanencia de tus grupos durante ${nextMonth}.`,
    )
  }
  parts.push("")

  // Compromiso del mes (faltas cubiertas / substitutions)
  parts.push("Compromiso del mes")
  const subRegions = regions.filter((r) => r.substitutions !== null)
  const zeroSub = subRegions.filter((r) => (r.substitutions as number) === 0)
  const withSub = subRegions.filter((r) => (r.substitutions as number) > 0)

  if (zeroSub.length > 0) {
    const first = zeroSub[0]
    parts.push(
      `Sobre tu asistencia en ${monthName}, quiero felicitarte por tu constancia total en ${first.regionName} con 0 faltas cubiertas.`,
    )
    parts.push("")
  } else {
    parts.push(`Sobre tu asistencia en ${monthName}, repasemos las faltas que fueron cubiertas por un sustituto.`)
    parts.push("")
  }

  for (const r of withSub) {
    const n = r.substitutions as number
    parts.push(
      `En ${r.regionName} registramos ${n === 1 ? "solo 1 falta cubierta" : `${n} faltas cubiertas`} por un sustituto.`,
    )
  }
  // mention additional zero regions beyond the first
  for (const r of zeroSub.slice(1)) {
    parts.push(`En ${r.regionName} también mantuviste una constancia total con 0 faltas cubiertas.`)
  }
  parts.push("")
  parts.push(
    "Mantener esta presencia es la clave para que los chicos sientan tu compromiso y se mantengan motivados con vos al frente de cada clase.",
  )
  parts.push("")

  // Closing
  if (allBelow) {
    parts.push(`¡Excelente trabajo y a seguir así en ${nextMonth}!`)
  } else if (allAbove) {
    parts.push(`Confío en que con foco y dedicación vamos a ver una mejora importante en ${nextMonth}. ¡Acá estoy para acompañarte!`)
  } else {
    parts.push(`Vas por muy buen camino. ¡Sigamos puliendo los detalles para que ${nextCap} sea aún mejor!`)
  }

  return parts.join("\n")
}
