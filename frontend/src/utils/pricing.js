// Returns the discount percentage when the product has an MRP above its selling price, otherwise 0.
export const getDiscount = (product) => {
  const price = Number(product.price);
  const mrp = Number(product.mrp);
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};
