// helper funcitons

// helper func to format amount in number (store) to frontpages
export function formatINR(amountRupees: number) {
  const formatedAmount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amountRupees);

  return formatedAmount;
}

// generate slugs
export function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-") // [^a-z0-9]+ collapses any spaces/symbols into a single -.
    .replace(/^-+|-+$/g, ""); // ^-+|-+$ strips extra leading or trailing -.

  return slug;
}
