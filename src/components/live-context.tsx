"use client";

import { useEffect, useState } from "react";

export function LiveContext() {
  const [date, setDate] = useState("");
  const [weather, setWeather] = useState("Lagos");
  useEffect(() => {
    fetch("/api/weather").then((response) => response.json()).then((data) => {
      setDate(new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone: "Africa/Lagos" }).format(new Date()));
      if (data.temperature != null) setWeather(`Lagos · ${Math.round(data.temperature)}°C`);
    }).catch(() => {
      setDate(new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone: "Africa/Lagos" }).format(new Date()));
    });
  }, []);
  return <><p>{date || "West Africa Time"}</p><p className="mt-1">{weather}</p></>;
}
