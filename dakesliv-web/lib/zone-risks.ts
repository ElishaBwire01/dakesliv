// PDF §7.4 — Geographic risks per zone

export type ZoneRisk = {
  level: "info" | "warn" | "critical";
  message: string;
};

export function zoneRisks(zoneName: string | null | undefined, date?: Date): ZoneRisk[] {
  if (!zoneName) return [];
  const risks: ZoneRisk[] = [];

  if (zoneName === "Zone 2a") {
    risks.push({
      level: "warn",
      message: "Nyali Bridge congestion 7–9am and 5–9pm. Buffer 30min.",
    });
  }

  if (zoneName === "Zone 2b") {
    risks.push({
      level: "info",
      message: "Vipingo Ridge — gated community. Pre-register with security 24hrs ahead.",
    });
  }

  if (zoneName === "Zone 3") {
    risks.push({
      level: "critical",
      message: "Likoni Ferry can delay 30min–3hrs. Buffer 90min minimum. Consider Dongo Kundu bypass.",
    });
  }

  if (zoneName === "Zone 4") {
    risks.push({
      level: "warn",
      message: "Overnight trip — confirm fuel & accommodation costs before accepting.",
    });
    // Seasonality
    if (date) {
      const m = date.getMonth(); // 0 = Jan
      if (m >= 10 || m <= 2) {
        risks.push({
          level: "info",
          message: "European winter peak (Nov–Mar) — Watamu/Kilifi demand is high.",
        });
      }
    }
  }

  return risks;
}

export function riskColour(level: ZoneRisk["level"]): string {
  switch (level) {
    case "critical": return "border-red-500/40 bg-red-50 text-red-800";
    case "warn": return "border-yellow-500/40 bg-yellow-50 text-yellow-900";
    case "info": return "border-blue-500/40 bg-blue-50 text-blue-900";
  }
}