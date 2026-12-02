/**
 * Shared helper to build pagination, search, filtering and sorting clauses
 * for product-style list endpoints from Express query params.
 */
function buildListQueryOptions(query, { searchableColumns = [], sortableColumns = [], defaultSort = 'id' } = {}) {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;

  const whereClauses = [];
  const params = [];

  if (query.search && searchableColumns.length > 0) {
    const likeClauses = searchableColumns.map((col) => `${col} LIKE ?`);
    whereClauses.push(`(${likeClauses.join(' OR ')})`);
    searchableColumns.forEach(() => params.push(`%${query.search}%`));
  }

  if (query.category) {
    whereClauses.push('category_id = ?');
    params.push(query.category);
  }

  if (query.minPrice) {
    whereClauses.push('price >= ?');
    params.push(query.minPrice);
  }

  if (query.maxPrice) {
    whereClauses.push('price <= ?');
    params.push(query.maxPrice);
  }

  const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  let sortColumn = defaultSort;
  if (query.sortBy && sortableColumns.includes(query.sortBy)) {
    sortColumn = query.sortBy;
  }
  const sortOrder = query.sortOrder?.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  return {
    whereSQL,
    params,
    orderSQL: `ORDER BY ${sortColumn} ${sortOrder}`,
    limitSQL: `LIMIT ? OFFSET ?`,
    limit,
    offset,
    page,
  };
}

module.exports = { buildListQueryOptions };
