// Totals for a date range. Voided sales are left out.
import { q } from './db.js';

export async function summary(from, to) {
  const p = [from, to];
  const live = 's.sale_date BETWEEN $1 AND $2 AND NOT s.voided';
  const [tot, methods, staff, services, cats, days, voids, sources] = await Promise.all([
    q(`SELECT count(*)::int AS sales, COALESCE(sum(subtotal_pence),0)::int AS subtotal, COALESCE(sum(discount_pence),0)::int AS discounts,
              COALESCE(sum(tip_pence),0)::int AS tips, COALESCE(sum(total_pence),0)::int AS total
       FROM sales s WHERE ${live}`, p),
    q(`SELECT payment_method AS method, count(*)::int AS sales, sum(total_pence)::int AS total, sum(tip_pence)::int AS tips
       FROM sales s WHERE ${live} GROUP BY 1 ORDER BY 3 DESC`, p),
    q(`SELECT COALESCE(u.name, '—') AS name, count(*)::int AS sales, sum(s.total_pence - s.tip_pence)::int AS takings, sum(s.tip_pence)::int AS tips
       FROM sales s LEFT JOIN staff_users u ON u.id = s.staff_id WHERE ${live} GROUP BY 1 ORDER BY 3 DESC`, p),
    q(`SELECT i.name, i.category, sum(i.qty)::int AS qty, sum(i.qty * i.unit_price_pence)::int AS revenue
       FROM sale_items i JOIN sales s ON s.id = i.sale_id WHERE ${live} GROUP BY 1, 2 ORDER BY 4 DESC, 3 DESC`, p),
    q(`SELECT i.category, sum(i.qty)::int AS qty, sum(i.qty * i.unit_price_pence)::int AS revenue
       FROM sale_items i JOIN sales s ON s.id = i.sale_id WHERE ${live} GROUP BY 1 ORDER BY 3 DESC`, p),
    q(`SELECT s.sale_date AS date, count(*)::int AS sales, sum(total_pence)::int AS total
       FROM sales s WHERE ${live} GROUP BY 1 ORDER BY 1`, p),
    q(`SELECT count(*)::int AS n, COALESCE(sum(total_pence),0)::int AS total FROM sales s WHERE s.sale_date BETWEEN $1 AND $2 AND s.voided`, p),
    q(`SELECT source, count(*)::int AS sales, sum(total_pence - tip_pence)::int AS takings
       FROM sales s WHERE ${live} GROUP BY 1 ORDER BY 3 DESC`, p)
  ]);
  return {
    ...tot.rows[0],
    voided: voids.rows[0],
    byMethod: methods.rows, byStaff: staff.rows, byService: services.rows, byCategory: cats.rows, byDay: days.rows, bySource: sources.rows
  };
}
