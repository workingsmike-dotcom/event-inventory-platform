export const CATEGORIES = [
  { value: "plates", label: "Plates & Dinnerware" },
  { value: "chargers", label: "Chargers" },
  { value: "chafing", label: "Chafing Dishes" },
  { value: "glassware", label: "Glassware" },
  { value: "flatware", label: "Flatware" },
  { value: "linens", label: "Linens & Napkins" },
  { value: "serving", label: "Serving Pieces" },
  { value: "decor", label: "Decor & Centerpieces" },
  { value: "furniture", label: "Tables & Seating" },
  { value: "other", label: "Other" },
] as const;

export type CategoryValue = (typeof CATEGORIES)[number]["value"];

export function categoryLabel(value: string): string {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA",
  "HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","DC",
] as const;
