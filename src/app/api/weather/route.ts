export async function GET() {
  const response = await fetch(
    "https://api.open-meteo.com/v1/forecast?latitude=6.5244&longitude=3.3792&current=temperature_2m",
    { next: { revalidate: 900 } },
  );
  if (!response.ok) return Response.json({ temperature: null }, { status: 503 });
  const data = await response.json();
  return Response.json({ temperature: data.current?.temperature_2m ?? null, unit: "C" });
}
