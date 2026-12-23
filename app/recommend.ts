export function preferences(
  input: string,
  cities: string[],
  defaults: {
    city: string;
    nights: number;
    guests: number;
    budget: number;
    perk: string;
  },
) {
  const query = input
    .toLowerCase()
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/\b(one|two|three|four|five|six|seven)\b/g, (w) =>
      String(
        ["", "one", "two", "three", "four", "five", "six", "seven"].indexOf(w),
      ),
    );
  const city =
    cities.find((c) => query.includes(c.toLowerCase())) || defaults.city;
  const duration = query.match(/(\d+)\s*(?:night|day|nuit|jour)/);
  const party = query.match(
    /(\d+)\s*(?:guest|people|travell?er|adult|person|voyageur)/,
  );
  const amount =
    query.match(
      /(?:\$|usd\s*|budget(?: of| is)?\s*|under\s*|below\s*)\s*(\d+)/,
    ) || query.match(/(\d+)\s*(?:usd|dollars)/);
  const perk = /any amenities|no preference|remove filter/.test(query)
    ? ""
    : ["Pool", "Spa", "Breakfast", "Beach", "Gym", "Terrace"].find((x) =>
        query.includes(x.toLowerCase()),
      ) || defaults.perk;
  return {
    city,
    nights: duration ? Number(duration[1]) : defaults.nights,
    guests: party ? Number(party[1]) : defaults.guests,
    budget: /no budget|any price/.test(query)
      ? 0
      : amount
        ? Number(amount[1])
        : defaults.budget,
    perk,
  };
}
