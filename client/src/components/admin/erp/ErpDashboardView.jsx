import React, { useMemo } from 'react';
import { formatErpMoney, formatIST, getCombinedSalesRecords, getISTParts } from '../../../utils/erpHelpers';
import { ChannelDonutChart, SlimBarsChart, SmoothWaveChart } from './ErpSvgCharts';

export function ErpDashboardView({
  skus = [],
  invoices = [],
  websiteOrders = [],
  metaAdsData = null,
  razorpayReport = null,
  razorpayLoading = false,
  onRefreshRazorpay,
  currency = '₹',
  onNavigate,
  onOpenRestock
}) {
  const totalBottles = useMemo(
    () => skus.reduce((s, p) => s + Number(p.stock || 0), 0),
    [skus]
  );
  const inStockSkuCount = useMemo(
    () => skus.filter((p) => Number(p.stock || 0) > 0).length,
    [skus]
  );
  const retailVal = useMemo(
    () => skus.reduce((s, p) => s + Number(p.stock || 0) * Number(p.price || 0), 0),
    [skus]
  );
  const lowOrOut = useMemo(
    () => skus.filter((p) => Number(p.stock || 0) <= Number(p.lowThreshold ?? 10)),
    [skus]
  );

  const allSales = useMemo(
    () => getCombinedSalesRecords(invoices, websiteOrders),
    [invoices, websiteOrders]
  );
  const totalSales = useMemo(
    () => allSales.reduce((s, rec) => s + Number(rec.grandTotal || 0), 0),
    [allSales]
  );

  const waveEntries = useMemo(() => {
    const waveBuckets = {};
    allSales.forEach((rec) => {
      const k = getISTParts(rec.date).shortDate;
      waveBuckets[k] = (waveBuckets[k] || 0) + Number(rec.grandTotal || 0);
    });
    return Object.entries(waveBuckets).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allSales]);

  const topCategories = useMemo(() => {
    const map = {};
    skus.forEach((p) => {
      const lbl = p.category === 'solid_perfume'
        ? 'Solid'
        : p.category === 'car_freshener'
        ? 'Car'
        : p.category === 'attar'
        ? 'Attar'
        : 'Perfume';
      map[lbl] = (map[lbl] || 0) + Number(p.stock || 0);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [skus]);

  const inStockSorted = useMemo(
    () => [...skus].filter((p) => p.stock > 0).sort((a, b) => b.stock - a.stock).slice(0, 12),
    [skus]
  );
  const sortedAlerts = useMemo(
    () => [...lowOrOut].sort((a, b) => a.stock - b.stock).slice(0, 12),
    [lowOrOut]
  );

  const paymentSummary = useMemo(() => {
    const todayKey = getISTParts(new Date()).dateKey;
    const todaySalesRecs = allSales.filter((rec) => getISTParts(rec.date).dateKey === todayKey);
    const todaySalesTotal = todaySalesRecs.reduce((s, r) => s + Number(r.grandTotal || 0), 0);

    const activeWebOrders = (websiteOrders || []).filter(
      (o) => String(o.orderStatus || '').toLowerCase() !== 'cancelled'
    );
    const todayWebOrders = activeWebOrders.filter(
      (o) => getISTParts(o.date).dateKey === todayKey
    );
    const todayDiscounts = todayWebOrders.reduce((s, o) => s + Number(o.discount || 0), 0);
    const allDiscounts = activeWebOrders.reduce((s, o) => s + Number(o.discount || 0), 0);

    const webRzpOrders = activeWebOrders.filter(
      (o) =>
        String(o.paymentMode || '').toUpperCase() !== 'COD' &&
        String(o.paymentStatus || '').toLowerCase() === 'paid'
    );
    const todayWebRzp = todayWebOrders.filter(
      (o) =>
        String(o.paymentMode || '').toUpperCase() !== 'COD' &&
        String(o.paymentStatus || '').toLowerCase() === 'paid'
    );

    return {
      todayKey,
      todaySalesTotal,
      todaySalesCount: todaySalesRecs.length,
      todayDiscounts,
      allDiscounts,
      webRzpTotal: webRzpOrders.reduce((s, o) => s + Number(o.grandTotal || 0), 0),
      webRzpCount: webRzpOrders.length,
      todayWebRzpTotal: todayWebRzp.reduce((s, o) => s + Number(o.grandTotal || 0), 0),
      todayWebRzpCount: todayWebRzp.length
    };
  }, [allSales, websiteOrders]);

  const paymentLedgerRows = useMemo(() => {
    if (Array.isArray(razorpayReport?.payments) && razorpayReport.payments.length > 0) {
      return razorpayReport.payments.slice(0, 12);
    }
    return (websiteOrders || [])
      .filter(
        (o) =>
          String(o.paymentMode || '').toUpperCase() !== 'COD' &&
          String(o.orderStatus || '').toLowerCase() !== 'cancelled'
      )
      .slice(0, 12)
      .map((o) => ({
        id: o.paymentId || o.orderNumber,
        created_at: o.date,
        order_number: o.orderNumber,
        customer_name: o.customerName,
        method: o.paymentMode || 'Razorpay',
        status: o.paymentStatus === 'paid' ? 'captured' : o.paymentStatus,
        subtotal: Number(o.subtotal || 0),
        promo_code: o.promoCode || '',
        discount: Number(o.discount || 0),
        shipping: Number(o.shipping || 0),
        amount: Number(o.grandTotal || 0),
        upi_transaction_id: o.upiTransactionId || ''
      }));
  }, [razorpayReport, websiteOrders]);

  return (
    <div className="erp-view">
      {/* Reference Hero Row */}
      <div className="erp-ref-hero-grid">
        <div className="erp-card">
          <div className="erp-ref-card-top">
            <div>
              <div className="erp-ref-big-metric">{formatErpMoney(totalSales, currency)}</div>
              <div className="erp-hint">Total Synced Revenue (Website Orders + Invoices + Pack &amp; Scan)</div>
            </div>
            <div className="erp-ref-legend-row">
              <span className="erp-ref-legend-item">
                <i className="erp-dot-violet" /> Current
              </span>
              <span className="erp-ref-legend-item">
                <i className="erp-dot-mint" /> Trend
              </span>
              <button type="button" className="erp-ref-pill-btn" onClick={() => onNavigate('sales')}>
                Analytics ▾
              </button>
            </div>
          </div>
          <div className="erp-svg-chart-wrap">
            <SmoothWaveChart entries={waveEntries} />
          </div>
        </div>

        <div className="erp-ref-kpi-stack">
          <div
            className="erp-card erp-ref-icon-kpi"
            role="button"
            tabIndex={0}
            onClick={() => onNavigate('stocks', { level: 'in' })}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('stocks', { level: 'in' })}
          >
            <div className="erp-ref-icon-circle violet">❖</div>
            <div>
              <div className="erp-kpi-value">{totalBottles.toLocaleString('en-IN')}</div>
              <div className="erp-hint">
                Remaining Units ({inStockSkuCount}/{skus.length} SKUs)
              </div>
              <span className="erp-ref-pill-tag" style={{ display: 'inline-block', marginTop: 6 }}>
                Remaining Stocks ▾
              </span>
            </div>
          </div>

          <div
            className="erp-card erp-ref-icon-kpi"
            role="button"
            tabIndex={0}
            onClick={() => onNavigate('stocks', { level: 'low' })}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('stocks', { level: 'low' })}
          >
            <div className="erp-ref-icon-circle mint">{currency}</div>
            <div>
              <div className="erp-kpi-value">{formatErpMoney(retailVal, currency)}</div>
              <div className="erp-hint">
                Retail Stock Value • {lowOrOut.length} Low Alerts
              </div>
              <span className="erp-ref-pill-tag" style={{ display: 'inline-block', marginTop: 6 }}>
                {lowOrOut.length} Alerts ▾
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Reference Bottom Row */}
      <div className="erp-ref-bottom-grid">
        <div className="erp-card">
          <div className="erp-card-header">
            <h3>Stock &amp; Channel Mix</h3>
            <span className="erp-ref-pill-tag">Live</span>
          </div>
          <div className="erp-svg-chart-wrap">
            <ChannelDonutChart records={allSales} currency={currency} />
          </div>
        </div>

        <div className="erp-card">
          <div className="erp-card-header">
            <h3>Category Stock Balance</h3>
            <span className="erp-ref-pill-tag">Website Catalog</span>
          </div>
          <div className="erp-svg-chart-wrap">
            <SlimBarsChart entries={topCategories} />
          </div>
        </div>

        <div className="erp-card erp-ref-cta-card">
          <div className="erp-ref-cta-badge">⌖</div>
          <div className="erp-hint" style={{ fontWeight: 600 }}>Ready to Dispatch</div>
          <div className="erp-ref-cta-date">{getISTParts(new Date()).dateKey}</div>
          <div className="erp-hint">
            {allSales.length} synced orders • {lowOrOut.length} low stock SKUs
          </div>
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            style={{ width: '100%', marginTop: 4 }}
            onClick={() => onNavigate('scanner')}
          >
            Open Pack &amp; Scan
          </button>
        </div>
      </div>

      {/* Today's Collections, Live Razorpay & Offer/Discount Breakdown */}
      <div className="erp-card" style={{ marginTop: 16 }}>
        <div className="erp-card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3>Today&apos;s Collections &amp; Live Razorpay Ledger ({paymentSummary.todayKey})</h3>
            {razorpayReport?.connected && !razorpayReport?.error ? (
              <span className="erp-badge erp-badge-success">
                ● Razorpay {String(razorpayReport.mode || 'live').toUpperCase()} Connected
              </span>
            ) : (
              <span className="erp-badge erp-badge-warning">
                {razorpayReport?.error ? 'Razorpay Sync Retry' : 'Order Synced'}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {onRefreshRazorpay && (
              <button
                type="button"
                className="erp-btn erp-btn-secondary erp-btn-sm"
                disabled={razorpayLoading}
                onClick={() => onRefreshRazorpay({ silent: false })}
              >
                {razorpayLoading ? 'Syncing Razorpay…' : 'Sync Razorpay Live ↻'}
              </button>
            )}
            <button
              type="button"
              className="erp-btn erp-btn-ghost erp-btn-sm"
              onClick={() => onNavigate('orders')}
            >
              Website Orders →
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
            gap: 12,
            marginBottom: 14
          }}
        >
          <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <div className="erp-hint" style={{ fontWeight: 600 }}>Today Razorpay Received</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#047857', marginTop: 4 }}>
              {formatErpMoney(
                razorpayReport?.connected && !razorpayReport?.error
                  ? razorpayReport.todayCapturedAmount
                  : paymentSummary.todayWebRzpTotal,
                currency
              )}
            </div>
            <div className="erp-hint">
              {razorpayReport?.connected && !razorpayReport?.error
                ? `${razorpayReport.todayCapturedCount || 0} captured in Razorpay today`
                : `${paymentSummary.todayWebRzpCount} online order(s) today`}
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <div className="erp-hint" style={{ fontWeight: 600 }}>Today All Revenue (Web + ERP)</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
              {formatErpMoney(paymentSummary.todaySalesTotal, currency)}
            </div>
            <div className="erp-hint">
              {paymentSummary.todaySalesCount} order/invoice(s) today
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <div className="erp-hint" style={{ fontWeight: 600 }}>All-Time Razorpay Collected</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
              {formatErpMoney(
                razorpayReport?.connected && !razorpayReport?.error
                  ? razorpayReport.totalCapturedAmount
                  : paymentSummary.webRzpTotal,
                currency
              )}
            </div>
            <div className="erp-hint">
              {razorpayReport?.connected && !razorpayReport?.error
                ? `${razorpayReport.totalCapturedCount || 0} Razorpay txns • Web Orders: ${formatErpMoney(paymentSummary.webRzpTotal, currency)}`
                : `${paymentSummary.webRzpCount} paid website order(s)`}
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <div className="erp-hint" style={{ fontWeight: 600 }}>Offers &amp; Discounts Given</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent)', marginTop: 4 }}>
              {formatErpMoney(paymentSummary.allDiscounts, currency)}
            </div>
            <div className="erp-hint">
              Today&apos;s discounts: {formatErpMoney(paymentSummary.todayDiscounts, currency)}
            </div>
          </div>
        </div>

        <div className="erp-table-responsive">
          <table className="erp-data-table">
            <thead>
              <tr>
                <th>Time (IST)</th>
                <th>Razorpay ID / Method</th>
                <th>Order / Customer</th>
                <th>Before Offer (Price)</th>
                <th>Offer / Discount</th>
                <th>Actual Razorpay Paid</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {paymentLedgerRows.length ? (
                paymentLedgerRows.map((p) => {
                  const hasOffer = Number(p.discount || 0) > 0;
                  return (
                    <tr key={p.id}>
                      <td className="erp-hint">{formatIST(p.created_at)}</td>
                      <td>
                        <div className="erp-mono" style={{ fontWeight: 700, fontSize: 12 }}>{p.id}</div>
                        <div className="erp-hint" style={{ textTransform: 'uppercase' }}>
                          {p.method || 'Razorpay'}
                          {p.vpa ? ` • ${p.vpa}` : ''}
                          {p.upi_transaction_id ? ` • UTR ${p.upi_transaction_id}` : ''}
                        </div>
                      </td>
                      <td>
                        <strong>{p.order_number || 'Direct Razorpay'}</strong>
                        <div className="erp-hint">{p.customer_name || p.email || p.contact || '—'}</div>
                      </td>
                      <td>{formatErpMoney(p.subtotal || p.amount, currency)}</td>
                      <td>
                        {hasOffer ? (
                          <span className="erp-badge erp-badge-success">
                            {p.promo_code ? `${p.promo_code} ` : ''}-{formatErpMoney(p.discount, currency)}
                          </span>
                        ) : (
                          <span className="erp-hint">No Offer</span>
                        )}
                        {Number(p.shipping || 0) > 0 && (
                          <div className="erp-hint">+Ship {formatErpMoney(p.shipping, currency)}</div>
                        )}
                      </td>
                      <td>
                        <strong style={{ fontSize: 14, color: '#047857' }}>
                          {formatErpMoney(p.amount, currency)}
                        </strong>
                      </td>
                      <td>
                        <span
                          className={`erp-badge ${
                            p.status === 'captured'
                              ? 'erp-badge-success'
                              : p.status === 'failed'
                              ? 'erp-badge-danger'
                              : 'erp-badge-warning'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7}>
                    <div className="erp-empty-state">
                      No online Razorpay transactions recorded yet. Click &quot;Sync Razorpay Live&quot; above to pull live payments from Razorpay.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Meta Ads Marketing Pulse on Main Dashboard */}
      <div className="erp-card" style={{ marginTop: 16 }}>
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3>Meta Ads Marketing (Spend, Views &amp; Clicks)</h3>
            {metaAdsData?.connected && !metaAdsData?.error ? (
              <span className="erp-badge erp-badge-success">
                ● Live · {metaAdsData?.account?.name || metaAdsData.ad_account_id}
              </span>
            ) : (
              <span className="erp-badge erp-badge-warning">Setup Meta Ads</span>
            )}
          </div>
          <button
            type="button"
            className="erp-btn erp-btn-secondary erp-btn-sm"
            onClick={() => onNavigate('meta_ads')}
          >
            {metaAdsData?.connected ? 'Open Meta Ads Manager →' : 'Connect Meta Ads →'}
          </button>
        </div>

        {metaAdsData?.connected ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12
            }}
          >
            <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <div className="erp-hint" style={{ fontWeight: 600 }}>Today&apos;s Ad Spend</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent)', marginTop: 4 }}>
                {formatErpMoney(metaAdsData.today?.spend || 0, currency)}
              </div>
              <div className="erp-hint">
                {(metaAdsData.today?.impressions || 0).toLocaleString('en-IN')} views •{' '}
                {(metaAdsData.today?.clicks || 0).toLocaleString('en-IN')} clicks
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <div className="erp-hint" style={{ fontWeight: 600 }}>7-Day Ad Spend</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                {formatErpMoney(metaAdsData.range?.spend || 0, currency)}
              </div>
              <div className="erp-hint">
                CPC: {formatErpMoney(metaAdsData.range?.cpc || 0, currency)} • CTR: {metaAdsData.range?.ctr || 0}%
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <div className="erp-hint" style={{ fontWeight: 600 }}>7-Day Views (Impr.)</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                {(metaAdsData.range?.impressions || 0).toLocaleString('en-IN')}
              </div>
              <div className="erp-hint">
                Reach: {(metaAdsData.range?.reach || 0).toLocaleString('en-IN')}
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <div className="erp-hint" style={{ fontWeight: 600 }}>7-Day Ad Clicks</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                {(metaAdsData.range?.clicks || 0).toLocaleString('en-IN')}
              </div>
              <div className="erp-hint">
                Purchases: {metaAdsData.range?.purchases || 0} • ROAS: {metaAdsData.range?.roas || 0}x
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 4px' }}>
            <p className="erp-hint" style={{ fontSize: 13, maxWidth: 680 }}>
              Apna <strong>Meta Ad Account ID</strong> aur <strong>Marketing API Access Token</strong> connect karke yahin Dashboard par <strong>Today&apos;s Spend, Total Spend, Views (Impressions), Clicks, CPC, CTR &amp; Campaign ROAS</strong> live dekhein.
            </p>
            <button
              type="button"
              className="erp-btn erp-btn-primary erp-btn-sm"
              onClick={() => onNavigate('meta_ads')}
            >
              Setup Meta Ads Account →
            </button>
          </div>
        )}
      </div>

      {/* Secondary Row: Available Stock & Low Stock Lists */}
      <div className="erp-dashboard-grid" style={{ marginTop: 16 }}>
        <div className="erp-card">
          <div className="erp-card-header">
            <h3>Available Stock (Top In-Stock SKUs)</h3>
            <button type="button" className="erp-btn erp-btn-ghost erp-btn-sm" onClick={() => onNavigate('stocks')}>
              View All →
            </button>
          </div>
          <div className="erp-alert-list">
            {inStockSorted.length ? (
              inStockSorted.map((p) => (
                <div key={p.variantId} className="erp-alert-row">
                  <div>
                    <strong>{p.name}</strong>{' '}
                    <span className="erp-mono erp-hint">({p.sku})</span>
                    <div className="erp-hint">
                      {p.size} • {formatErpMoney(p.price, currency)}
                    </div>
                  </div>
                  <span className="erp-badge erp-badge-success">{p.stock} avail</span>
                </div>
              ))
            ) : (
              <div className="erp-empty-state">No stock available.</div>
            )}
          </div>
        </div>

        <div className="erp-card">
          <div className="erp-card-header">
            <h3>Low &amp; Out-of-Stock Alerts</h3>
            <button type="button" className="erp-btn erp-btn-ghost erp-btn-sm" onClick={() => onNavigate('stocks')}>
              Manage Stock →
            </button>
          </div>
          <div className="erp-alert-list">
            {sortedAlerts.length ? (
              sortedAlerts.map((p) => (
                <div key={p.variantId} className="erp-alert-row">
                  <div>
                    <strong>{p.name}</strong>{' '}
                    <span className="erp-mono erp-hint">({p.sku})</span>
                    <div className="erp-hint">
                      {p.size} • Alert ≤ {p.lowThreshold}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`erp-badge ${p.stock === 0 ? 'erp-badge-danger' : 'erp-badge-warning'}`}>
                      {p.stock} left
                    </span>
                    <button
                      type="button"
                      className="erp-btn erp-btn-secondary erp-btn-sm"
                      onClick={() => onOpenRestock(p)}
                    >
                      + Restock
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="erp-empty-state">All fragrances are healthy and above threshold.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
