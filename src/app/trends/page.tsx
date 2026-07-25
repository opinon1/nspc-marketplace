import Link from 'next/link';
import Avatar from '@/components/Avatar';
import { compactAuec, formatAuec, timeAgo } from '@/lib/format';
import { CATEGORY_LABELS } from '@/db/schema';
import {
  getCategoryStats,
  getMarketTotals,
  getMostFavorited,
  getOreIndex,
  getRecentSales,
  getTopTraders,
} from '@/lib/stats';
import { requireSession } from '@/lib/session';

export default async function TrendsPage() {
  await requireSession();
  const [totals, categories, sales, traders, hot, oreIndex] = await Promise.all([
    getMarketTotals(),
    getCategoryStats(),
    getRecentSales(),
    getTopTraders(),
    getMostFavorited(),
    getOreIndex(),
  ]);

  return (
    <div className="page trends-page">
      <h1>Market trends</h1>

      <div className="stat-row">
        <div className="card stat">
          <span className="stat-value num">{totals.openListings}</span>
          <span className="stat-label">open listings</span>
        </div>
        <div className="card stat">
          <span className="stat-value num">{totals.openWtb}</span>
          <span className="stat-label">buy requests</span>
        </div>
        <div className="card stat">
          <span className="stat-value num">{totals.soldLast30d}</span>
          <span className="stat-label">trades · 30d</span>
        </div>
        <div className="card stat">
          <span className="stat-value num">{compactAuec(totals.volumeLast30d)}</span>
          <span className="stat-label">aUEC volume · 30d</span>
        </div>
      </div>

      <div className="trends-grid">
        <section className="card">
          <h2>By category</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th className="num-col">Open</th>
                <th className="num-col">Sold</th>
                <th className="num-col">Avg sold price</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.category}>
                  <td>
                    <Link href={`/?category=${c.category}`} className={`badge cat-${c.category}`}>
                      {CATEGORY_LABELS[c.category]}
                    </Link>
                  </td>
                  <td className="num-col num">{c.open}</td>
                  <td className="num-col num">{c.sold}</td>
                  <td className="num-col num">
                    {c.avgSoldPrice != null ? compactAuec(c.avgSoldPrice) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Recent sales</h2>
          {sales.length === 0 ? (
            <p className="empty small">No completed trades yet.</p>
          ) : (
            <ul className="plain-list">
              {sales.map((s) => (
                <li key={s.id} className="sale-row">
                  <Link href={`/listings/${s.id}`}>{s.title}</Link>
                  <span className="dim">
                    {s.soldPriceAuec != null ? (
                      <span className="num">{formatAuec(s.soldPriceAuec)}</span>
                    ) : (
                      'barter'
                    )}
                    {s.soldAt && ` · ${timeAgo(s.soldAt)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Top traders</h2>
          {traders.length === 0 ? (
            <p className="empty small">No completed trades yet.</p>
          ) : (
            <ul className="plain-list">
              {traders.map((t) => (
                <li key={t.id} className="trader-row">
                  <Avatar id={t.id} name={t.username} />
                  <Link href={`/users/${t.id}`}>{t.username}</Link>
                  <span className="dim num">
                    {t.trades} trade{t.trades === 1 ? '' : 's'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Ore index — realized aUEC/SCU</h2>
          {oreIndex.length === 0 ? (
            <p className="empty small">No ore sales with SCU amounts yet.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ore</th>
                  <th>State</th>
                  <th className="num-col">Lots</th>
                  <th className="num-col">Avg /SCU</th>
                </tr>
              </thead>
              <tbody>
                {oreIndex.map((r) => (
                  <tr key={`${r.oreType}-${r.refined}`}>
                    <td>
                      <Link href={`/?category=ore&ore=${r.oreType}`} className="badge cat-ore">
                        {r.oreType}
                      </Link>
                    </td>
                    <td className="dim">{r.refined ? 'refined' : 'raw'}</td>
                    <td className="num-col num">{r.lots}</td>
                    <td className="num-col num">{r.avgUnitPrice.toLocaleString('en-US')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <h2>Most watched</h2>
          {hot.length === 0 ? (
            <p className="empty small">No watched listings yet.</p>
          ) : (
            <ul className="plain-list">
              {hot.map((h) => (
                <li key={h.id} className="sale-row">
                  <Link href={`/listings/${h.id}`}>{h.title}</Link>
                  <span className="dim">
                    {h.priceAuec != null && <span className="num">{compactAuec(h.priceAuec)} · </span>}
                    ♥ {h.favoriteCount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
